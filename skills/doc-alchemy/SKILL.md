---
name: doc-alchemy
description: "Puente estructural de 5 etapas que convierte Markdown, CSV/TSV, JSON, logs y texto OCR pre-extraído en SpecEnvelope (SpecForge) y Canonical Graph v2.0 (KDEv2). Use when normalizando documentos heterogéneos."
license: MIT
compatibility: all
metadata:
  category: "document-alchemy"
  opencode/slash: "false"
---

# Doc Alchemy Bridge (`doc-alchemy`)

1. **`dab_parse_table_to_graph`**: Convierte tablas Markdown/CSV/TSV en grafos canónicos v2.0 preservando celdas vacías como `[UNKNOWN]`.
2. **`dab_extract_requirements`**: Extrae requisitos desde listas/logs marcando inferencias como `[INFERRED]`.
3. **`dab_normalize_to_specforge`**: Emite un `SpecEnvelope 1.0.0` validable por `SpecForge`.
