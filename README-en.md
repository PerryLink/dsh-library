# dsh-library

[![npm](https://img.shields.io/npm/v/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-library/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-library/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-library?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-library)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-library?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-library?ref=badge)

**Turn local Markdown, text, PDF, and Word documents into a citable, verifiable retrieval library.**
*把本地 Markdown、纯文本、PDF 与 Word 文档变成带引用编号、可逐条核验的检索库。*

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (verified `v0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Community plugin, unaffiliated with DeepSeek · [简体中文](README.md) | English
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **24,391** (2026-08-16 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-08-16:2026-12-21/dsh-library); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-library
```

![Real tool-result card of dsh-library in DSH Web GUI showing library_search inputs and 3 [n]-marked result snippets](docs/assets/dsh-library-tool-card-2026-12-13.png)

## Overview

`dsh-library` provides an offline-first local document knowledge base for DeepSeek Harness: ingest `.md`, `.txt`, `.pdf`, and `.docx` files by path, chunk and embed them into the host `dsh_library` storage domain, query with BM25 + semantic fusion, MMR diversity re-ranking, and lost-in-the-middle avoidance, and verify both `[n]` citations (`library_cite_check`) and deletion completeness (`library_remove`).

> **Note:** Zero model downloads and zero network requests by default — scoring runs on deterministic local hash embeddings and lexical math.

## Quick Start

```sh
# 1. Install (choose one)
dsh plugin --profile web add dsh-library
# or git channel: dsh plugin --profile web add github:PerryLink/dsh-library
# or local tarball: dsh plugin --profile web add ./dsh-library-<version>.tgz

# 2. Verify the profile row is mounted (macOS / Linux)
dsh --profile web --dump-config | grep -A2 'id: dsh-library'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: dsh-library' -Context 0,2
```

Then ask the agent to ingest a document and answer with citations:

```text
> Add ./docs/spec.md to the docs library, then explain what the spec says about retries using [n] citations.
```

> **Tip:** You can also install via DSH Desktop Market using catalog source `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json`. If pnpm reports `ERR_PNPM_IGNORED_BUILDS` for `esbuild`, add the snippet printed by `dsh` CLI to `pnpm-workspace.yaml`.

### Permissions, Network & Cost at a Glance

| Item | Details |
|---|---|
| **Local permissions** | `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; reads are gated by workspace path rules and never write source files |
| **Model & context** | Chunking, search, MMR re-ranking, and citation checks are local (0 LLM calls); unchanged documents reuse their index automatically |
| **External calls & cost** | `Free` (zero network by default; optional local Ollama or OpenAI-compatible `/embeddings` endpoint) |
| **Uninstall** | `dsh plugin --profile web remove dsh-library` |

## Core Capabilities

- **Document Management & Purge Verification**: `library_add` ingests by path (extracting PDF/docx text, reusing unchanged indexes, and switching to background jobs above `maxSyncChunks`, default 360); `library_remove` probes remaining chunks with deterministic signatures to detect any residue; `library_list` returns metadata only.
- **Hybrid Retrieval Pipeline**: `library_search` combines **BM25 + semantic Reciprocal Rank Fusion (RRF)**, an auditable zh-en query bridge, MMR diversity re-ranking, relevance filtering, and **lost-in-the-middle avoidance** (pinning top hits to head and tail), returning `[n]`-numbered pages.
- **Citation Verification**: `library_cite_check` validates every `[n]` citation in an answer using fuzzy lexical matching plus semantic similarity.
- **Index Diagnostics**: `library_diagnose` reports chunk-size histograms, near-duplicate pairs, self-retrieval probes, and position bias; `/library` summarizes every library in one line.

## How It Works

![dsh-library architecture diagram showing the dsh_library storage domain in the center, ingestion pipeline above, hybrid search and re-ranking pipeline below, and external citation/purge verification probes](docs/assets/dsh-library-flow-v5-light.svg)

Files are read through `ctx.fs`, extracted, chunked, and deduplicated by content hash into the host `dsh_library` storage domain (JSON or SQLite; see [docs/storage-batching.md](docs/storage-batching.md)). Injections and purges remain auditable via `library/inject` and `library/purge` session events (or host tool-call logs).

## Commands, Tools & UI

### Tool & Command Surface

| Surface | Arguments / Entry | Description |
|---|---|---|
| `library_add` | `{ path, library, name?, background? }` | Ingest `.md`/`.txt`/`.pdf`/`.docx`; returns `documentId` or background `jobId` |
| `library_remove` | `{ library, documentId }` | Remove a document and run the purge-verification probe |
| `library_list` | `{ library? }` | List document metadata (never body text) |
| `library_search` | `{ query, library, topK?, inject?, citeHint? }` | Ranked `[n]`-marked hits; `inject: true` injects into the calling agent |
| `library_cite_check` | `{ library, query, answer }` | Per-citation valid/invalid verdicts (fuzzy + semantic) |
| `library_diagnose` | `{ library }` | Chunk stats, duplicates, self-retrieval, and position bias |
| `/library [name]` | Command | One-line document/chunk summary per library |

### Example Output

Running `library_search({ library: "docs", query: "what is the harness built on", inject: true })`:

```text
Library docs: 2 result(s) for "what is the harness built on"
[1] DeepSeek Harness is a plugin-based agent harness built on vendored Cordis. Everything in the harness is a plugin row inside a cordis.yml composition. The tools/pre-execute waterfall lets plugins gate…
[2] The recipe for sourdough starts with a levain fed the night before. Bulk fermentation takes four to six hours at room temperature. Bake in a dutch oven at 230 degrees Celsius for the first twenty min…
```

Unreadable path failure branch `{"path":"/nonexistent/dsh-library-missing.txt","library":"docs"}`:

```text
isError=true; error.message=cannot read "/nonexistent/dsh-library-missing.txt": not found; error.info={"name":"FsError","code":"FS_NOT_FOUND"}
```

## Configuration

All knobs are Schemastery `Config` fields. The 10 most common keys are below; see [docs/configuration.md](docs/configuration.md) for all **21 key groups** and a full patch example.

| Key | Default | Meaning |
|---|---|---|
| `chunkSize` | `900` | Sliding-window chunk size in chars (<= 4000) |
| `chunkOverlap` | `120` | Overlap between adjacent chunks (must be < `chunkSize`) |
| `maxFileBytes` | `5242880` | Max file size accepted by `library_add` |
| `maxSyncChunks` | `360` | Chunk threshold above which `library_add` switches to a background job |
| `embedding.preset` | `custom` | `hash` / `ollama` / `openai` / `custom` preset defaults |
| `embedding.provider` | `hash` | Embedding backend: `hash` (built-in), `command`, `ollama`, or `openai` |
| `search.topK` | `8` | Final number of ranked results returned |
| `search.fusion` | `rrf` | `rrf` (BM25 + semantic RRF) or `weighted` (legacy hybridWeight) |
| `search.minRelevance` | `0.15` | Minimum relevance score threshold |
| `injection.enabled` | `true` | Toggle `library_search` injection (budget controlled by `injection.maxChars`) |

## Security Boundaries, Permissions & Limitations

- **Best fit**: Building an offline, verifiable local retrieval library over Markdown, text, PDF, and Word files with `[n]` citation checks and purge probes.
- **Non-goals**: No OCR for scanned or image-only PDFs; no legacy binary `.doc` support (convert to `.docx` first); no extra encryption layer beyond the host storage backend.
- **Data & auditability**: File paths and embedding vectors never enter session logs; `library/inject` and `library/purge` write lightweight metadata gated by host envelope support (falling back cleanly to `tool/call` + `tool/result` logs). See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).
- **Known limitations**: Built-in hash embeddings favor lexical similarity over deep paraphrase semantics (configure `ollama`, `command`, or `openai` for stronger semantics); `library_cite_check` verifies `[n]` citations against search result pages only.

## Compatibility

| Dimension | Status |
|---|---|
| **Host** | DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (verified on `v0.4.0-rc.1`; see [docs/compatibility.md](docs/compatibility.md)) |
| **Node.js** | `>=24.9.0 <25 || >=26.13.1` (also tested historically on `^22.19.0 \|\| >=24.9.0`) |
| **Storage** | Any host `storage-domain` backend (JSON or SQLite) |
| **Models** | Zero model downloads required (built-in deterministic hash embeddings) |

## Extensions & Advanced

- **Semantic Embedding Backends**: Switch `embedding.provider` in `cordis.patch.yml` to `ollama` (local `nomic-embed-text`, auto-falls back to `hash` if unavailable), `command` (argv-only subprocess without shell), or `openai` (API key read from `embedding.openaiApiKeyEnv`, never stored in config).
- **Background Ingestion**: Documents exceeding `maxSyncChunks` (360) automatically return `{ kind: "background", jobId }` when `ctx.jobs` is present; monitor or cancel with `job_output`, `job_list`, and `job_kill`.

## FAQ

1. **Where are chunks and indexes stored? Do they enter session logs?**
   Chunks and embeddings live in the host `dsh_library` storage domain (JSON/SQLite). File paths and vectors never enter session logs.
2. **Does it work completely offline without downloading a model?**
   Yes. Built-in hash embeddings require zero downloads and zero network access; upgrade to local Ollama or subprocess embeddings whenever needed.
3. **How do I know a deleted document is actually gone?**
   `library_remove` probes remaining chunks with deterministic signatures from the deleted content and reports any residual hits explicitly.
4. **Will it conflict with other plugins' tool names or services?**
   No. Every tool uses the `library_` prefix, the command is `/library`, and no waterfall hooks are registered.

## Ecosystem & Interoperability

- Distribution & guides: [Gitee Mirror](https://gitee.com/perrylink/dsh-library) · [dshfind](https://dshfind.com/plugins/PerryLink/dsh-library) · [OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-library) · [DSH Market](https://dsh.market/) · [Plugin Guide](https://perrylink.github.io/dsh-plugin-guide/)
- Full catalog of all 99 PerryLink plugins: [Plugin Family](docs/family.md).

## Development & License

```sh
pnpm install
pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:readmes && pnpm pack
```

<!-- automd:footer -->
See [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), [PRIVACY](PRIVACY.md), and [CHANGELOG](CHANGELOG.md). Licensed under [Apache-2.0](LICENSE).
<!-- /automd:footer -->
