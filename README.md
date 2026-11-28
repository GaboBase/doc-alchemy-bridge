# Doc Alchemy Bridge (`dab`)

Zero-dependency 5-stage structural bridge transforming Markdown, CSV/TSV, JSON, logs, and pre-extracted OCR text into `SpecForge` `SpecEnvelope` and `KDEv2` Canonical Graph v2.0 (100% read-only in-memory).

## Tools (`mcp_config.json`)
- `dab_parse_table_to_graph` (`readOnlyHint: true`)
- `dab_extract_requirements` (`readOnlyHint: true`)
- `dab_normalize_to_specforge` (`readOnlyHint: true`)

## Tests
`node --test tests/*.test.mjs`
