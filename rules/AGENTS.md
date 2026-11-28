# Doc Alchemy Bridge (`dab`) — Governing Rules

- All `dab_*` MCP tools are **100% in-memory and read-only** (`readOnlyHint: true, destructiveHint: false`).
- Explicitly limited to **plain text, Markdown, CSV/TSV, JSON, logs, and pre-extracted OCR text**. Binary PDF stream decompression (`FlateDecode`) and neural image OCR are out of scope without external extractors.
- Preserve `[INFERRED]` and `[UNKNOWN]` markers for missing or ambiguous cells; never fabricate absent data.
