import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseTableToGraph, extractRequirements, normalizeToSpecForge } = require('../lib/doc-alchemy-core.cjs');

test('dab_parse_table_to_graph preserves [UNKNOWN] on empty cells', () => {
  const md = '| ID | Componente | Estado |\n|---|---|---|\n| C1 | Auth | READY |\n| C2 | Billing | |\n';
  const res = parseTableToGraph(md, { graphTitle: 'Test Graph' });
  assert.equal(res.ok, true);
  assert.equal(res.detectedFormat, 'markdown_table');
  assert.equal(res.canonicalGraph.schema_version, '2.0');
  assert.equal(res.canonicalGraph.nodes.length, 2);
  assert.equal(res.canonicalGraph.unknowns.length, 1);
  assert.equal(res.canonicalGraph.nodes[1].properties.Estado, '[UNKNOWN]');
});

test('dab_normalize_to_specforge produces structured SpecEnvelope with provenance', () => {
  const txt = '- [REQ-F-001] Validar token de sesión\n- Implementar endpoint de salud?\n';
  const reqs = extractRequirements(txt);
  assert.equal(reqs.count, 2);
  assert.equal(reqs.unknowns.length, 1);

  const norm = normalizeToSpecForge(txt, { project: 'demo' });
  assert.equal(norm.ok, true);
  assert.equal(norm.specEnvelope.status, 'DRAFT');
  assert.equal(norm.specEnvelope.requirements.length, 2);
  assert.match(norm.specEnvelope.construction_contract.evidence[0], /^source_sha256:[a-f0-9]{64}$/);
});

test('dab stdio MCP server exposes 3 readOnly tools', () => {
  const reqs = [
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
  ].join('\n') + '\n';
  const res = spawnSync(process.execPath, ['mcp/server.cjs'], {
    cwd: path.resolve('.'),
    input: reqs,
    encoding: 'utf8'
  });
  assert.equal(res.status, 0);
  const list = res.stdout.trim().split('\n').map((l) => JSON.parse(l)).find((m) => m.id === 2);
  assert.equal(list.result.tools.length, 3);
  for (const t of list.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
  }
});
