#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseTableToGraph, extractRequirements, normalizeToSpecForge } = require('../lib/doc-alchemy-core.cjs');

const PLUGIN_ROOT = path.resolve(__dirname, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'package.json'), 'utf8'));
const VERSION = PKG.version || '1.0.0';
const READ_ONLY_ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const TOOLS = [
  {
    name: 'dab_parse_table_to_graph',
    description: 'Parse Markdown tables, CSV, TSV, or pre-extracted OCR text in memory into a KDEv2 Canonical Graph v2.0 preserving [UNKNOWN] markers (read-only).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['text'],
      properties: { text: { type: 'string' }, graph_title: { type: 'string' } },
      additionalProperties: false
    }
  },
  {
    name: 'dab_extract_requirements',
    description: 'Extract structured requirements from Markdown, plain text, or logs preserving [INFERRED] and [UNKNOWN] markers (read-only).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['text'],
      properties: { text: { type: 'string' } },
      additionalProperties: false
    }
  },
  {
    name: 'dab_normalize_to_specforge',
    description: 'Normalize unstructured text/Markdown/CSV into a SpecForge SpecEnvelope v1.0.0 in memory (read-only).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['text'],
      properties: {
        text: { type: 'string' },
        project: { type: 'string' },
        intent_id: { type: 'string' },
        spec_id: { type: 'string' },
        title: { type: 'string' }
      },
      additionalProperties: false
    }
  }
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function handleRequest(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (id === undefined || id === null) return;

  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2025-03-26',
        serverInfo: { name: 'doc-alchemy-bridge', version: VERSION },
        capabilities: { tools: { listChanged: false } }
      }
    });
  }
  if (method === 'ping') return send({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    try {
      let data;
      if (name === 'dab_parse_table_to_graph') {
        data = parseTableToGraph(args.text, { graphTitle: args.graph_title });
      } else if (name === 'dab_extract_requirements') {
        data = extractRequirements(args.text);
      } else if (name === 'dab_normalize_to_specforge') {
        data = normalizeToSpecForge(args.text, {
          project: args.project,
          intentId: args.intent_id,
          specId: args.spec_id,
          title: args.title
        });
      } else {
        return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } });
      }
      return send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], isError: false } });
    } catch (err) {
      return send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }], isError: true } });
    }
  }
  return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    try { handleRequest(JSON.parse(line)); } catch (err) {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } });
    }
  }
});
process.stdin.on('end', () => {
  if (buf.trim()) {
    try { handleRequest(JSON.parse(buf.trim())); } catch {}
  }
  process.stdout.end(() => process.exit(0));
});
process.stdin.resume();
