# Doc Alchemy Bridge (`dab`) — guía M2M del ejecutor

**Revisión:** estática parcial, 2026-12-03. **Fuente:** `D:\CODESPACES\doc-alchemy-bridge`. **GitHub:** `GaboBase/doc-alchemy-bridge`, `main`. **Modo M2M:** A, preparar conversión revisable; no editar fuente ni declarar que el resultado cumple un contrato sin validarlo contra ese contrato.

## 1. Propósito y límites

DAB (`doc-alchemy-bridge`) es un plugin con CLI y servidor MCP stdio, Node `>=18`, package `1.0.0` privado, sin dependencias runtime declaradas. Convierte texto suministrado en memoria desde tablas Markdown/CSV/TSV, requisitos enumerados y forma documental hacia objetos con estructura parecida a Canonical Graph KDE o SpecEnvelope SpecForge. La CLI lee el archivo que recibe e imprime JSON; los tres MCP tools operan sobre texto recibido y están anotados `readOnlyHint: true`, `destructiveHint: false`.

No descomprime PDF binario, hace OCR neuronal, consulta servicios externos, ejecuta el texto ni escribe el resultado por sí mismo. No trata celdas vacías o lenguaje ambiguo como hechos. Los marcadores `[UNKNOWN]` y `[INFERRED]` deben permanecer visibles y el humano debe verificar afirmaciones extraídas.

Leí README, package, rules, skill, implementación lexical y configuración del MCP, más los campos `required` de los esquemas actuales de KDEv2 y SpecForge. No ejecuté tests, CLI, MCP ni validador de contrato.

## 2. Estado local/remoto

| Observación | Evidencia y alcance |
|---|---|
| Package y manifests | `1.0.0`, privado; manifests root y `.codex-plugin` `1.0.0`; Node `>=18`, sin runtime dependencies. |
| Markdown | 3 rastreados: README, `rules/AGENTS.md`, `skills/doc-alchemy/SKILL.md`. |
| Local Git | branch `main`, HEAD `418b4142db3d9ddcdae8dc0c24bd4d9eff493692` (2026-12-02). |
| GitHub | La rama remota `main` de `GaboBase/doc-alchemy-bridge` tiene el mismo SHA consultado. |
| Working tree | `git status --short` falla porque esta ruta no es work tree funcional; limpio/dirty **NO DETERMINABLE**. |
| Paquetes instalados | `plugin.json`, `.codex-plugin/plugin.json`, `mcp_config.json` declaran la configuración; no prueban descubrimiento, conexión o aceptación. |

## 3. Capacidades y propiedad

| Tool | Función declarada | Límite |
|---|---|---|
| `dab_parse_table_to_graph` | Markdown/CSV/TSV a objeto graph-like, vacíos como `[UNKNOWN]`. | El parser usa separadores simples; CSV con comas entrecomilladas y pipes escapados en Markdown no tienen manejo de parser completo. |
| `dab_extract_requirements` | Extrae líneas que parecen ítems de requisito. | Regex sobre listas; `[REQ-*]` no valida la legitimidad/aceptación del requisito. |
| `dab_normalize_to_specforge` | Construye SpecEnvelope-like desde texto. | Crea criterios de aceptación, planes, diseño, estado y enlaces sintéticos; marcar algunos campos `[INFERRED]` no los vuelve aceptación confirmada. |

El código retorna una lista de cinco nombres de etapa que incluye `semantic_interpretation` y `validation`, pero en la lectura no apareció una fase real que aplique schema validator; el nombre de etapa no debe presentarse como procesamiento validado. Puede sugerirse para preprocesar una fuente pequeña antes de SpecForge/KDE, pero el resultado necesita validación externa y revisión semántica. SpecForge decide readiness conforme a su schema y KDE decide conformidad con su graph schema. DWA/IntentOrbit/M2M/FocusTrace no son dependencias de DAB.

## 4. Contratos incompatibles detectados

Los esquemas fueron leídos desde las fuentes actuales, sin ejecutar los validadores. KDE `canonical-graph.schema.json` requiere las claves raíz `version`, `nodes`, `edges`. DAB `parseTableToGraph()` genera `schema_version: "2.0"`, `nodes`, `edges` y no produce `version`. Por tanto, el objeto mostrado por DAB **no satisface la clave de versión obligatoria** del esquema consultado de KDE. No atribuyo el incumplimiento a cada propiedad anidada ni a todos los casos de graph, que no fueron validados.

SpecForge `spec-envelope.schema.json` requiere `schema_version`, `spec_id`, `source_intent_id`, `status`, `requirements`; la salida DAB incluye esas claves. Aun así, ello no demuestra que cada campo/enum/relación opcional sea aceptado por el schema completo o que pase el readiness actual. La prueba de paridad exacta sigue pendiente.

| Prioridad/clase | Hallazgo | Impacto | Responsable | Próximo cambio reversible |
|---|---|---|---|---|
| P1 / mayor | La salida graph DAB usa `schema_version`, mientras KDE exige raíz `version`. | Handoff documentado como KDE v2 no es compatible con su schema por esa clave requerida. | DAB + KDE | Acordar campo canónico y rango, añadir prueba de contrato futura con esquema de fuente, corregir docs y output coordinadamente; preservar versiones anteriores. No cambiar schema público por suposición. |
| P1 / mayor | `normalizeToSpecForge` inventa criteria/verification/designerelations y `authority` usando plantillas. Campos dicen `[INFERRED]` en partes, pero varias afirmaciones quedan con aspecto operacional (`verification: node:test`, `verified_by`, `implemented_by`). | Consumidor puede confundir plantilla inferida con evidencia, prueba o relación semántica observada. | DAB / SpecForge | Etiquetar cada artefacto sintético a nivel de estructura/procedencia; no marcar como verified; revisar contratos antes de promover. No ejecutado. |
| P2 / mayor | La salida de etapas incluye `validation` sin validación visible contra schemas en el core inspeccionado. | Se puede interpretar una etiqueta de etapa como validación de contrato. | DAB | Aclarar salida/docs o conectar un validador contractual en fase posterior; luego probar fixtures válidos e inválidos. |
| P2 / menor | Parser CSV/Markdown separa por comas/pipe simple, sin parser robusto quoted-field/escape. | Celdas pueden fragmentarse o alterar contenido sin advertencia según input. | DAB | Rechazar/advertir formatos no soportados o implementar compatibilidad con pruebas de parsing, sin dependencia no autorizada. |
| P3 / menor | Status del árbol y hosts desconocidos. | No se puede inferir clean state ni sync de plugin por igualdad de commits. | entorno/operador | Checkout funcional y comparación por hashes/manifest. |

## 5. Flujo M2M correcto

1. **M2M A:** especificar input textual, formato, contratos destino y advertir que DAB solo propone estructura en memoria. Excluir mutación y OCR si no hay herramienta autorizada.
2. Seleccionar una tool a la vez según necesidad: parse tabla, extraer requisitos o normalizar a SpecForge. No invocar toda la lista por rutina.
3. Revisar `[UNKNOWN]`, `[INFERRED]`, IDs generados, fuentes, relaciones y criterios autogenerados. Separar extraído, inferido y plantilla.
4. Validar output contra el schema vigente de destino; para KDE, antes debe resolverse `version` frente a `schema_version`. Para SpecForge, validar schema completo y readiness por separado.
5. Transferir la estructura con procedencia y fecha/versiones. No convertir `READY` de SpecForge en autorización ni una salida de DAB en grafo semánticamente verdadero.

## 6. GitHub y copias instaladas

### GitHub

1. Repetir `git status` en checkout válido antes de alterar nada; el SHA local/remoto coincide pero el working tree es desconocido.
2. Acordar el contrato con propietarios KDE/SpecForge antes de cambiar schema o datos. Revisar semver, consumers y formatos antiguos.
3. Corregir la superficie de menor riesgo: procedencia y documentación de campos sintéticos; después el output/schema bridge con aceptación contractual independiente.
4. Validar en carpeta temporal/fixtures nuevos; los tests no se ejecutaron aquí. No commit/push automático.

### Instalaciones

1. Identificar de dónde proviene cada `plugin.json`/skill/MCP y su commit/version, mantener hashes.
2. Comparar target con el repo por inventario y hashes; no instalar ni sobreescribir durante diagnóstico.
3. Confirmar tool names en host, probar únicamente datos no sensibles y validar outputs en schemas fuente compatibles.

## 7. Cobertura y cierre

**Fuentes:** `README.md`, `package.json`, `plugin.json`, `.codex-plugin/plugin.json`, `mcp_config.json`, `rules/AGENTS.md`, `skills/doc-alchemy/SKILL.md`, `lib/doc-alchemy-core.cjs`, `mcp/server.cjs`; comparación de las claves raíz de schemas de KDEv2 y SpecForge.

**No determinable:** worktree limpio; compatibilidad integral en todos los casos; salida real dinámica; conexión del MCP/host; distribución instalada; verdad de relaciones generadas. No se ejecutaron pruebas, builds, validadores, installs, commits ni pushes.

La evaluación es **PARCIAL**. La prioridad de corrección es alinear el campo raíz del graph con la autoridad KDE y reducir riesgo de que artefactos sintéticos parezcan evidencia. Hasta entonces, DAB se puede usar como transformador preliminar, pero sus outputs no deben aceptarse como KDE graph v2 validado o SpecForge readiness.
