# Doc Alchemy Bridge (`dab`)

Doc Alchemy Bridge converts supported text into structured outputs for downstream knowledge and specification workflows. It runs locally with Node.js and no runtime dependencies. Transformations are deterministic structural parsing in memory; the project does not perform neural OCR, fetch remote services, or write output files automatically.

## Pipelines

- **Table to graph:** Parse Markdown tables, CSV, TSV, or pre-extracted OCR text into a KDE Canonical Graph v2.0 shape. Unknown values remain marked `[UNKNOWN]`.
- **Requirement extraction:** Extract requirement-like statements from Markdown, plain text, or logs while retaining `[INFERRED]` and `[UNKNOWN]` markers where source evidence is incomplete.
- **SpecForge normalization:** Normalize supported text into a `SpecEnvelope` v1.0.0, with optional project, intent, specification, and title metadata.

Binary PDF decoding, image processing, and OCR are outside the boundary. Extract text with an appropriate external tool before providing it to DAB; do not treat inferred or missing content as source facts.

## CLI

Requires Node.js 18 or newer. The CLI reads the named input file and prints JSON to standard output.

```sh
node bin/dab.mjs table-to-graph <file>
node bin/dab.mjs extract-req <file>
node bin/dab.mjs to-specforge <file>
npm test
```

The three commands invoke the same transformations exposed by MCP. `npm test` runs the native Node.js test runner over `tests/*.test.mjs`.

## MCP tools

The stdio server is configured in `mcp_config.json`:

| Tool                         | Required input | Output                                                              |
| ---------------------------- | -------------- | ------------------------------------------------------------------- |
| `dab_parse_table_to_graph`   | `text`         | KDE Canonical Graph v2.0-shaped data; optional `graph_title`.       |
| `dab_extract_requirements`   | `text`         | Structured requirements with uncertainty markers preserved.         |
| `dab_normalize_to_specforge` | `text`         | SpecForge `SpecEnvelope`; optional project and identifier metadata. |

All MCP tools are annotated read-only and non-destructive. They operate on supplied text in memory and do not write to the source workspace.

## Repository map

- `bin/dab.mjs` — CLI entry point.
- `lib/doc-alchemy-core.cjs` — transformation implementation shared by CLI and MCP.
- `mcp/server.cjs` — JSON-RPC stdio MCP server and tool schemas.
- `rules/AGENTS.md` — supported input types and epistemic-preservation rules.
- `tests/` — parser, contract, and MCP tests.
- `skills/`, `plugin.json`, and `.codex-plugin/` — agent workflow and host metadata.

DAB structures supplied material; it does not certify semantic truth, infer unavailable source data, or replace review by the downstream SpecForge/KDE consumer.

## Ecosystem audit reference

- [Repository reference and M2M executor guide](docs/REPOSITORY-REFERENCE.md) — static contract comparison; no generated output is certified.

