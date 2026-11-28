#!/usr/bin/env node
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { parseTableToGraph, extractRequirements, normalizeToSpecForge } = require('../lib/doc-alchemy-core.cjs');

const [cmd, filePath] = process.argv.slice(2);
if (!cmd || !filePath) {
  console.log('Usage: dab <table-to-graph|extract-req|to-specforge> <file>');
  process.exit(0);
}
const text = fs.readFileSync(filePath, 'utf8');
if (cmd === 'table-to-graph') console.log(JSON.stringify(parseTableToGraph(text), null, 2));
else if (cmd === 'extract-req') console.log(JSON.stringify(extractRequirements(text), null, 2));
else if (cmd === 'to-specforge') console.log(JSON.stringify(normalizeToSpecForge(text), null, 2));
else { console.error(`Unknown command: ${cmd}`); process.exit(2); }
