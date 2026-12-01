# AGENTS.md

Standalone DeepSeek Harness plugin repository (`dsh-library`). Development follows the dsh-plugin-guide skill and the official plugin contract; this file records repo-local decisions.

## Layout

- `src/index.ts` — function-plugin contract (`name`/`inject`/`Config`/`apply`; NO default export). Injects `storageDomain` + `tools` + `commands`; the filesystem and subprocess seams are read optionally at call time and fail closed when absent. Declares the `dsh_library` storage domain (documents/chunks/purges), the `LibraryStore` runtime, six tools, and the `/library` command.
- `src/config.ts` — Schemastery schema + explicit `resolveConfig` (every default and bound re-judged there). An empty `embedding.command` string is normalized to `undefined` so the cordis.patch.yml can carry `command: ''` as the "unset" spelling.
- `src/embedding.ts` — deterministic hash embedder (word tokens + character tri-grams into a signed bucket vector, L2-normalized; cosine = dot product), the external embedder subprocess protocol (JSON lines both ways, completeness-checked), and command-line splitting (no shell interpretation).
- `src/text.ts` — normalization, CJK-aware tokenization, term frequencies, char/token n-grams, FNV-1a.
- `src/ids.ts` — content-derived document ids, chunk ids, purge/injection ids, domain record keys.
- `src/events.ts` — the `library/inject` + `library/purge` `SessionEventMap` members (declaration merging), the payload types, and the adaptive append gate: known-vocabulary hosts get the events, `ignorable`-envelope builds get them with the marker, and envelope-less builds (0.1.1-rc.2, 0.1.2-rc.1, which fail closed on unknown event types at read) get no append.
- `src/quality/` — the eight upstream ports as pure functions (see THIRD_PARTY_NOTICES): chunk-visual, diversity, lost-middle, relevance, few-shot, reference, citation, purge.

## Commands

Commands are declared in `package.json`; run them from the repository root.

```sh
pnpm run lint
pnpm run typecheck && pnpm run typecheck:ci
pnpm test
pnpm run build
pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:lockfile
```

## Hard rules applied here

- **Storage domain is the index.** All index state lives in the `dsh_library` domain (unit names allow `[a-z][a-z0-9_]*` only — hence the underscore, not the package hyphen). Record schemas are zod and validated at the durable boundary; `LibraryStore` never logs text or embeddings.
- **Model-visible ⟺ logged.** Injected result pages carry `[n]` source markers plus an inject id; the `library/inject` event records the id, query, chunk ids, and page size so the message is reconstructable. `library/purge` records every removal verdict. The audit appends go through the adaptive gate in `src/events.ts`; where the host cannot carry them, the `tool/call` + `tool/result` log remains the reconstructable trail.
- **Fail closed, fail loud.** Invalid library names throw; unreadable files, oversized documents, and a configured-but-absent embedder seam fail the call; the external embedder must answer every requested index exactly once or the batch fails.
- **No downloads.** The built-in embedder is deterministic hashing; the upstream model-based scorers (cross-encoder, SentenceTransformer, ChromaDB, fuzzywuzzy) are replaced by local-rules equivalents — the substitution per module is documented in its header. `upstream/` is reference-only (gitignored, never published).
- **Waterfall discipline.** This plugin registers no waterfall listeners today; if it ever does, allow/passthrough MUST call `next()` and only a deliberate deny/ask may short-circuit.
- **Safety bounds are constants, not tunables.** The MMR candidate-pool cap and the fuzzy-ratio token caps are documented fixed bounds; every user-facing knob lives in `Config`.

## Gate

`pnpm run typecheck && pnpm run typecheck:ci && pnpm test && pnpm run build && pnpm run verify:self-contained && pnpm run verify:artifacts && pnpm run check:lockfile && pnpm pack`

- `typecheck` resolves `@deepseek-ai/*` through tsconfig paths to the local harness checkout; `typecheck:ci` clears the paths and checks against the published `0.1.7-rc.2` types. Both must stay green.
- Tests run against the REAL stack: storage hub + JSON backend + storage domain, real `ToolRuntime`/`Commands`/`Session`, and a real local filesystem over a per-test mkdtemp sandbox.
- `tests/composition.spec.ts` drives `scripts/loader-runner.mjs` in a child process. `cordis-plugin-loader` 1.0.6 no longer makes `loader.await()` reject when a row's `apply` threw (`Entry._reload()` swallows the throw into `fiber._error` in the same turn it resolves `fiber.inertia`), so the runner re-awaits every `FAILED` row — `Fiber.await()` still rethrows the stored error — and rethrows the first failure. Without that walk the invalid-config and default-export negatives are judged on the downstream symptom ("tool is missing from the tools registry") instead of the cause. The two reports are mutually exclusive — the rethrow precedes the registry check — and the suite asserts exactly that, so a symptom-only stderr fails. `DSH_LOADER_RUNNER_NO_RETHROW=1` disables the walk for re-measurement only.

## Release

Tag `v<x.y.z>` to trigger `.github/workflows/release.yml`: it re-runs the gate, publishes to npm with provenance, and creates the GitHub Release from `CHANGELOG.md`. Never tag a version already on the registry.

## Docs

- Five-language READMEs (`README.md`, `README-zh.md`, `README-es.md`, `README-pt.md`, `README-hi.md`) — keep all five in sync; the English file is the source of truth.
- GitHub topics `dsh`, `dsh-plugin`, `deepseek-harness`, `deepseek`, `cordis`, `rag`, `knowledge-base`, `retrieval`, `embedding`, `vector-search`, `citation-validation`, `document-library` (mirror `package.json` keywords; the ecosystem's visibility channel is the `dsh-plugin` topic).
- License is Apache-2.0 (`LICENSE` + the package.json `license` field); upstream port provenance lives in `THIRD_PARTY_NOTICES.md`.
