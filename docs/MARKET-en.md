# dsh-library — Local Document Knowledge Base

Turn local Markdown, text, PDF, and Word (`.docx`) files into an offline-first retrieval library with `[n]`-marked citations, per-citation verification, and deletion purge probes—zero model downloads and zero network requests by default.

## Highlights

- **Hybrid Retrieval & Lost-in-the-Middle Avoidance**: `library_search` combines BM25 + semantic RRF, a zh-en query bridge, MMR diversity re-ranking, relevance filtering, and head/tail anchoring.
- **Citation & Purge Verification**: `library_cite_check` validates every `[n]` citation in an answer; `library_remove` probes remaining chunks with deterministic signatures to detect any residue.
- **Pluggable Embedding Backends**: Runs offline with deterministic hash embeddings out of the box, or switches to local `ollama`, shell-free `command`, or env-keyed `openai`.

## 30-Second Quick Start

1. Install: `dsh plugin --profile web add dsh-library`.
2. Ask the agent to ingest `./docs/spec.md` with `library_add` and answer questions with `[n]` citations via `library_search`.
3. Run `/library` for a one-line summary per library or `library_diagnose` for index health.

## Security Boundaries & Limitations

- Declared permissions: `fs:read`, `subprocess:spawn`, `session:append`, `storage:write`, `network:none`, `native-code:none`; reads obey workspace path gates and never modify source files.
- File paths and embedding vectors never enter session logs; no OCR for image-only PDFs and no legacy binary `.doc` support.
