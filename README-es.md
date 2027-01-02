# dsh-library

[![npm](https://img.shields.io/npm/v/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-library/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-library/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-library?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-library?ref=badge)

**Convierte documentos locales Markdown, de texto plano, PDF y Word en una biblioteca de recuperación citable y verificable.**
*把本地 Markdown、纯文本、PDF 与 Word 文档变成带引用编号、可逐条核验的检索库。*

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verificado `v0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Plugin comunitario, sin afiliación con DeepSeek · [简体中文](README.md) | [English](README-en.md) | Español | [Português](README-pt.md) | [हिन्दी](README-hi.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **24,391** (2026-08-16 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-16:2026-12-21/dsh-library); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-library
```

![Real tool-result card of dsh-library in DSH Web GUI showing library_search inputs and 3 [n]-marked result snippets](docs/assets/dsh-library-tool-card-2026-12-13.png)

## Descripción general

`dsh-library` ofrece una base de conocimiento de documentos locales sin conexión para DeepSeek Harness: ingiere archivos `.md`, `.txt`, `.pdf` y `.docx` por ruta, los fragmenta e indexa en el dominio de almacenamiento `dsh_library` del host, consulta con fusión BM25 + semántica, reordenación por diversidad MMR y mitigación de *lost-in-the-middle*, y verifica tanto las citas `[n]` (`library_cite_check`) como la integridad del borrado (`library_remove`).

> **Nota:** Cero descargas de modelos y cero solicitudes de red por defecto: la puntuación funciona con embeddings hash locales deterministas y cálculo léxico.

## Inicio rápido

```sh
# 1. Instalar (elige una opción)
dsh plugin --profile web add dsh-library
# o canal git: dsh plugin --profile web add github:PerryLink/dsh-library
# o tarball local: dsh plugin --profile web add ./dsh-library-<version>.tgz

# 2. Verificar que la fila del perfil está montada
dsh --profile web --dump-config | grep -A2 'id: dsh-library'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: dsh-library'
```

Después pide al agente que ingiera un documento y responda con citas:

```text
> Add ./docs/spec.md to the docs library, then explain what the spec says about retries using [n] citations.
```

> **Consejo:** También puedes instalar desde DSH Desktop Market usando la fuente de catálogo `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json`. Si pnpm muestra `ERR_PNPM_IGNORED_BUILDS` para `esbuild`, añade el fragmento impreso por `dsh` CLI a `pnpm-workspace.yaml`.

### Permisos, red y costo de un vistazo

| Elemento | Detalles |
|---|---|
| **Permisos locales** | `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; las lecturas están sujetas a las reglas de ruta del espacio de trabajo y nunca escriben archivos fuente |
| **Modelo y contexto** | La fragmentación, búsqueda, reordenación MMR y verificación de citas son locales (0 llamadas al LLM); los documentos sin cambios reutilizan su índice automáticamente |
| **Llamadas externas y costo** | `Free` (cero red por defecto; endpoint opcional local Ollama o `/embeddings` compatible con OpenAI) |
| **Desinstalar** | `dsh plugin --profile web remove dsh-library` |

## Capacidades principales

- **Gestión de documentos y verificación de purga**: `library_add` ingiere por ruta (extrae texto de PDF/docx, reutiliza índices sin cambios y cambia a trabajos en segundo plano por encima de `maxSyncChunks`, predeterminado 360); `library_remove` sondea los fragmentos restantes con firmas deterministas para detectar residuos; `library_list` devuelve solo metadatos.
- **Canal de recuperación híbrida**: `library_search` combina **BM25 + Reciprocal Rank Fusion (RRF) semántica**, un puente de consulta zh-en auditable, reordenación por diversidad MMR, filtrado de relevancia y **mitigación de *lost-in-the-middle*** (fijando los mejores resultados al inicio y al final), devolviendo páginas numeradas `[n]`.
- **Verificación de citas**: `library_cite_check` valida cada cita `[n]` en una respuesta mediante coincidencia léxica difusa y similitud semántica.
- **Diagnóstico de índice**: `library_diagnose` informa histogramas de tamaño de fragmentos, pares casi duplicados, sondas de autorrecuperación y sesgo de posición; `/library` resume cada biblioteca en una línea.

## Cómo funciona

![dsh-library architecture diagram showing the dsh_library storage domain in the center, ingestion pipeline above, hybrid search and re-ranking pipeline below, and external citation/purge verification probes](docs/assets/dsh-library-flow-v5-light.svg)

Los archivos se leen mediante `ctx.fs`, se extraen, fragmentan y deduplican por hash de contenido dentro del dominio de almacenamiento `dsh_library` del host (JSON o SQLite; consulta [docs/storage-batching.md](docs/storage-batching.md)). Las inyecciones y purgas permanecen auditables mediante los eventos de sesión `library/inject` y `library/purge` (o los logs de llamadas a herramientas del host).

## Comandos, herramientas e interfaz

### Superficie de herramientas y comandos

| Superficie | Argumentos / Entrada | Descripción |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | Ingiere `.md`/`.txt`/`.pdf`/`.docx`; devuelve `documentId` o `jobId` en segundo plano |
| `library_remove` | `{ library, documentId }` | Elimina un documento y ejecuta la sonda de verificación de purga |
| `library_list` | `{ library? }` | Lista metadatos de documentos (nunca el cuerpo del texto) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | Resultados ordenados marcados con `[n]`; `inject: true` inyecta en el agente llamante |
| `library_cite_check` | `{ library, query, answer }` | Veredictos de validez por cita (difuso + semántico) |
| `library_diagnose` | `{ library }` | Estadísticas de fragmentos, duplicados, autorrecuperación y sesgo de posición |
| `/library [name]` | Comando | Resumen de documentos/fragmentos en una línea por biblioteca |

### Salida de ejemplo

Al ejecutar `library_search({ library: "docs", query: "what is the harness built on", inject: true })`:

```text
Library docs: 2 result(s) for "what is the harness built on"
[1] DeepSeek Harness is a plugin-based agent harness built on vendored Cordis. Everything in the harness is a plugin row inside a cordis.yml composition. The tools/pre-execute waterfall lets plugins gate…
[2] The recipe for sourdough starts with a levain fed the night before. Bulk fermentation takes four to six hours at room temperature. Bake in a dutch oven at 230 degrees Celsius for the first twenty min…
```

Rama de fallo por ruta ilegible `{"path":"/nonexistent/dsh-library-missing.txt","library":"docs"}`:

```text
isError=true; error.message=cannot read "/nonexistent/dsh-library-missing.txt": not found; error.info={"name":"FsError","code":"FS_NOT_FOUND"}
```

## Configuración

Todos los parámetros son campos `Config` de Schemastery. A continuación se muestran las 10 claves más comunes; consulta [docs/configuration.md](docs/configuration.md) para ver los **21 grupos de claves** y un ejemplo completo de parche.

| Clave | Predeterminado | Significado |
|---|---|---|
| `chunkSize` | `900` | Tamaño de ventana deslizante por fragmento en caracteres (<= 4000) |
| `chunkOverlap` | `120` | Solapamiento entre fragmentos adyacentes (debe ser < `chunkSize`) |
| `maxFileBytes` | `5242880` | Tamaño máximo de archivo aceptado por `library_add` |
| `maxSyncChunks` | `360` | Umbral de fragmentos a partir del cual `library_add` pasa a segundo plano |
| `embedding.preset` | `custom` | Valores predeterminados de preset: `hash` / `ollama` / `openai` / `custom` |
| `embedding.provider` | `hash` | Motor de embeddings: `hash` (integrado), `command`, `ollama` u `openai` |
| `search.topK` | `8` | Número final de resultados ordenados devueltos |
| `search.fusion` | `rrf` | `rrf` (BM25 + RRF semántica) o `weighted` (hybridWeight heredado) |
| `search.minRelevance` | `0.15` | Umbral mínimo de puntuación de relevancia |
| `injection.enabled` | `true` | Activa la inyección de `library_search` (presupuesto controlado por `injection.maxChars`) |

## Límites de seguridad, permisos y limitaciones

- **Caso ideal**: Construir una biblioteca local de recuperación verificable y sin conexión sobre Markdown, texto, PDF y Word con verificación de citas `[n]` y sondas de purga.
- **No objetivos**: Sin OCR para PDF escaneados o solo de imagen; sin soporte para el formato binario heredado `.doc` (conviértelo a `.docx` primero); sin capa de cifrado adicional más allá del backend de almacenamiento del host.
- **Datos y auditabilidad**: Las rutas de archivo y los vectores de embedding nunca entran en los logs de sesión; `library/inject` y `library/purge` escriben metadatos ligeros condicionados al soporte de envolvente del host (cayendo limpiamente en los logs `tool/call` + `tool/result`). Consulta [PRIVACY.md](PRIVACY.md) y [SECURITY.md](SECURITY.md).
- **Limitaciones conocidas**: Los embeddings hash integrados favorecen la similitud léxica frente a paráfrasis semánticas profundas (configura `ollama`, `command` u `openai` para una semántica más fuerte); `library_cite_check` verifica citas `[n]` únicamente contra las páginas de resultados de búsqueda.

## Compatibilidad

| Dimensión | Estado |
|---|---|
| **Host** | DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (verificado en `v0.4.0-rc.1`; consulta [docs/compatibility.md](docs/compatibility.md)) |
| **Node.js** | `>=24.9.0 <25 || >=26.13.1` (también probado históricamente en `^22.19.0 \|\| >=24.9.0`) |
| **Almacenamiento** | Cualquier backend `storage-domain` del host (JSON o SQLite) |
| **Modelos** | Cero descargas de modelos requeridas (embeddings hash deterministas integrados) |

## Extensiones y uso avanzado

- **Backends de embeddings semánticos**: Cambia `embedding.provider` en `cordis.patch.yml` a `ollama` (`nomic-embed-text` local, con respaldo automático a `hash` si no está disponible), `command` (subproceso solo argv sin shell) u `openai` (clave API leída desde `embedding.openaiApiKeyEnv`, nunca guardada en configuración).
- **Ingesta en segundo plano**: Los documentos que superan `maxSyncChunks` (360) devuelven automáticamente `{ kind: "background", jobId }` cuando `ctx.jobs` está presente; supervisa o cancela con `job_output`, `job_list` y `job_kill`.

## Preguntas frecuentes (FAQ)

1. **¿Dónde se almacenan los fragmentos e índices? ¿Entran en los logs de sesión?**
   Los fragmentos y embeddings residen en el dominio de almacenamiento `dsh_library` del host (JSON/SQLite). Las rutas de archivo y los vectores nunca entran en los logs de sesión.
2. **¿Funciona completamente sin conexión y sin descargar ningún modelo?**
   Sí. Los embeddings hash integrados requieren cero descargas y cero acceso a red; cambia a Ollama local o embeddings por subproceso cuando lo necesites.
3. **¿Cómo sé que un documento eliminado realmente desapareció?**
   `library_remove` sondea los fragmentos restantes con firmas deterministas del contenido eliminado e informa explícitamente cualquier coincidencia residual.
4. **¿Entrará en conflicto con los nombres de herramientas o servicios de otros plugins?**
   No. Todas las herramientas usan el prefijo `library_`, el comando es `/library` y no se registra ningún hook en cascada.

## Ecosistema e interoperabilidad

- Distribución y guías: [Espejo Gitee](https://gitee.com/perrylink/dsh-library) · [dshfind](https://dshfind.com/plugins/PerryLink/dsh-library) · [OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-library) · [DSH Market](https://dsh.market/) · [Guía de plugins](https://perrylink.github.io/dsh-plugin-guide/)
- Catálogo completo de los 99 plugins de PerryLink: [Familia de plugins](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install
pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:readmes && pnpm pack
```

<!-- automd:footer -->
Consulta [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), [PRIVACY](PRIVACY.md) y [CHANGELOG](CHANGELOG.md). Licenciado bajo [Apache-2.0](LICENSE).
<!-- /automd:footer -->
