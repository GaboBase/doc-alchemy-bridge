'use strict';

const crypto = require('node:crypto');

function detectFormat(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) return 'empty';
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try { JSON.parse(trimmed); return 'json'; } catch {}
  }
  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  if (lines.length >= 2 && lines[0].includes('|') && lines[1].includes('---')) return 'markdown_table';
  if (lines.length >= 2 && lines[0].includes('\t')) return 'tsv';
  if (lines.length >= 2 && lines[0].includes(',')) return 'csv';
  if (/^#{1,6}\s/m.test(trimmed)) return 'markdown';
  return 'text';
}

function splitDelimitedRow(line, sep) {
  return line.split(sep).map((c) => c.trim());
}

/**
 * 5-stage pipeline:
 * 1. Extraction -> 2. Normalization -> 3. Semantic Interpretation ->
 * 4. Validation -> 5. Target Contract Conversion
 */
function parseTableToGraph(rawText, { graphTitle = 'DocAlchemy Extracted Graph' } = {}) {
  const format = detectFormat(rawText);
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let headers = [];
  const rows = [];
  const unknowns = [];

  if (format === 'markdown_table') {
    headers = rawText.split(/\r?\n/)[0].split('|').map((c) => c.trim()).filter(Boolean);
    for (let i = 2; i < lines.length; i++) {
      if (!lines[i].includes('|')) continue;
      const cells = lines[i].replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      rows.push(cells);
    }
  } else if (format === 'csv' || format === 'tsv') {
    const sep = format === 'tsv' ? '\t' : ',';
    headers = splitDelimitedRow(lines[0], sep);
    for (let i = 1; i < lines.length; i++) {
      rows.push(splitDelimitedRow(lines[i], sep));
    }
  } else {
    unknowns.push({ reason: `Input format "${format}" is not tabular; extracted as single note node`, marker: '[UNKNOWN]' });
  }

  const nodes = [];
  const edges = [];

  rows.forEach((cells, idx) => {
    const id = `node_${idx + 1}`;
    const props = {};
    headers.forEach((h, colIdx) => {
      const val = cells[colIdx];
      if (val === undefined || val === '') {
        props[h || `col_${colIdx}`] = '[UNKNOWN]';
        unknowns.push({ nodeId: id, field: h || `col_${colIdx}`, marker: '[UNKNOWN]' });
      } else {
        props[h || `col_${colIdx}`] = val;
      }
    });
    const label = cells[0] || `Row ${idx + 1}`;
    nodes.push({
      id,
      label,
      type: 'extracted_entity',
      epistemic_status: unknowns.some((u) => u.nodeId === id) ? 'inferred' : 'observed',
      properties: props
    });
    if (idx > 0) {
      edges.push({
        id: `edge_${idx}`,
        source: `node_${idx}`,
        target: id,
        relation: 'follows_in_table',
        epistemic_status: 'inferred'
      });
    }
  });

  if (nodes.length === 0 && lines.length > 0) {
    nodes.push({
      id: 'node_1',
      label: lines[0].slice(0, 80),
      type: 'extracted_note',
      epistemic_status: 'observed',
      properties: { rawLineCount: lines.length }
    });
  }

  return {
    ok: true,
    stages: ['extraction', 'normalization', 'semantic_interpretation', 'validation', 'contract_conversion'],
    detectedFormat: format,
    canonicalGraph: {
      schema_version: '2.0',
      title: graphTitle,
      source_sha256: crypto.createHash('sha256').update(String(rawText || ''), 'utf8').digest('hex'),
      nodes,
      edges,
      unknowns
    }
  };
}

function extractRequirements(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const requirements = [];
  const unknowns = [];
  const reqPattern = /^\s*(?:[-*+]|\d+\.)\s+(?:\[(REQ-[A-Z0-9-]+)\]\s*)?(.+)$/i;

  let seq = 1;
  for (const line of lines) {
    const m = line.match(reqPattern);
    if (!m) continue;
    const id = m[1] ? m[1].toUpperCase() : `REQ-F-${String(seq).padStart(3, '0')}`;
    const statement = m[2].trim();
    const isAmbiguous = /\b(tbd|por definir|pendiente|quizas|tal vez)\b|\?/i.test(statement);
    if (isAmbiguous) {
      unknowns.push({ id, reason: 'Ambiguous or TBD phrasing detected', marker: '[UNKNOWN]' });
    }
    requirements.push({
      id,
      title: statement.slice(0, 80),
      description: statement,
      category: 'functional',
      epistemic_status: m[1] ? 'observed' : '[INFERRED]',
      acceptance_criteria: [`Observable verification for ${id} [INFERRED]`],
      verification: 'node:test assertion [INFERRED]'
    });
    seq++;
  }

  return {
    ok: true,
    count: requirements.length,
    requirements,
    unknowns
  };
}

function normalizeToSpecForge(rawText, {
  project = 'doc-alchemy-project',
  intentId = 'INTENT-DAB-001',
  specId = 'SPEC-DAB-001',
  title = 'Normalized SpecEnvelope from Doc Alchemy'
} = {}) {
  const extracted = extractRequirements(rawText);
  const sha = crypto.createHash('sha256').update(String(rawText || ''), 'utf8').digest('hex');

  const rawReqs = extracted.requirements.length > 0
    ? extracted.requirements
    : [{
        id: 'REQ-F-001',
        description: String(rawText || '').trim().slice(0, 240) || '[UNKNOWN]'
      }];

  const requirements = rawReqs.map((r) => ({
    id: r.id,
    type: 'functional',
    statement: r.description,
    priority: 'medium',
    rationale: `Extracted from source document SHA-256 ${sha.slice(0, 12)} [INFERRED]`,
    source: intentId
  }));

  const acceptance_criteria = requirements.map((r, idx) => ({
    id: `AC-${String(idx + 1).padStart(3, '0')}`,
    requirement_id: r.id,
    given: `Input specification for ${project} (${r.id})`,
    when: 'Automated verification executes',
    then: `Observable behavior satisfies ${r.id} [INFERRED]`
  }));

  const verification_plan = requirements.map((r, idx) => ({
    id: `VER-${String(idx + 1).padStart(3, '0')}`,
    requirement_id: r.id,
    method: 'test',
    target: 'node --test tests/*.test.mjs'
  }));

  const trace_links = [
    ...requirements.map((r) => ({ from: intentId, to: r.id, relation: 'derives' })),
    ...requirements.map((r) => ({ from: r.id, to: 'DES-001', relation: 'implemented_by' })),
    ...acceptance_criteria.map((ac) => ({ from: ac.requirement_id, to: ac.id, relation: 'verified_by' }))
  ];

  const specEnvelope = {
    schema_version: '1.0.0',
    spec_id: specId,
    source_intent_id: intentId,
    status: extracted.unknowns.length > 0 ? 'DRAFT' : 'UNDER_REVIEW',
    requirements,
    design_elements: [
      {
        id: 'DES-001',
        name: title,
        description: `Normalized design element for ${project} (source SHA-256: ${sha})`,
        requirement_ids: requirements.map((r) => r.id)
      }
    ],
    trace_links,
    decisions: [],
    acceptance_criteria,
    verification_plan,
    dependencies: [],
    risks: [],
    open_questions: extracted.unknowns.map((u) => `${u.id}: ${u.reason} (${u.marker})`),
    construction_contract: {
      scope: `Implement and verify ${title} in ${project}`,
      exclusions: ['Do not mutate external repositories or historical backup vaults.'],
      authority: {
        mode: 'read_only',
        permitted_actions: ['validate', 'report_readiness']
      },
      invariants: [
        'Preserve source SHA-256 provenance and [INFERRED]/[UNKNOWN] markers.',
        'Never fabricate test results or credentials.'
      ],
      actions: ['Review normalized SpecEnvelope and run node --test'],
      evidence: [`source_sha256:${sha}`],
      blockers: extracted.unknowns.length > 0 ? ['Unresolved [UNKNOWN] ambiguities in source text'] : [],
      acceptance: ['SpecForge validateSpecEnvelope and readiness gate pass cleanly.']
    }
  };

  return {
    ok: true,
    stages: ['extraction', 'normalization', 'semantic_interpretation', 'validation', 'contract_conversion'],
    specEnvelope,
    unknowns: extracted.unknowns
  };
}

module.exports = {
  detectFormat,
  parseTableToGraph,
  extractRequirements,
  normalizeToSpecForge
};
