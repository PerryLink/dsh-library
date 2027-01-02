# Changelog

## [0.4.15] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.4.14] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.4.7] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies aligned to the 0.3 line.

## [0.4.6] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-library-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `library_add` / `library_search` output on the repository's own `docs/compatibility.md` and `docs/storage-batching.md` (3+13 chunks indexed; 3 [n]-marked search hits). `capture.json` and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. The five README version lines, stale since 0.4.4, are synced to 0.4.6. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.4.5] - 2026-12-13

### Performance

- **Incremental index writes (issue #27).** The `dsh_library` storage domain
  moved to the `per-record` layout (format version 2): every `library_add` /
  `library_remove` writes only the records it touches instead of republishing
  the whole `dsh_library.json`. Record keys became path-safe
  (`<library>_<documentId>` and `<library>_<documentId>-<seq>`); record values
  are unchanged. Measured on a 600-chunk (5.2 MB) index, one 67-chunk add went
  from 2.7 s / ≈362 MB written to 0.6 s / ≈0.14 MB written. The first mount
  after the upgrade runs a one-time migration that copies the legacy
  `single`-layout file into the v2 tree; the legacy file is left untouched as
  the rollback copy, and an interrupted migration resumes idempotently on the
  next mount (the completion marker is written last).
- **Bounded MMR candidate pool (issue #26).** `library_search` now filters
  candidates by `search.minRelevance` *before* the diversity re-rank and feeds
  MMR only the best `search.mmrPoolSize` candidates (default 96, cap 500) by
  hybrid score. MMR was quadratic in the library size while the pipeline only
  reads `topK`; on a 16k-chunk synthetic index the top-k hits are unchanged and
  the `topK=32` cost drops from 663 ms to 159 ms. Moving the filter restores
  `fusion: weighted` recall: a diverse but below-threshold pick can no longer
  occupy a slot with no way to backfill it.

### Added

- **Citable footnotes (issue #25).** `library_search` accepts `citeHint: true`:
  with `inject: true`, each injected result gains a source line
  (`来源：<document name> · chunk <seq> · id <documentId>#<seq>`) and a trailing
  "keep [n] citations" hint appended *after* the `injection.maxChars`
  truncation. Document names are sanitized (control characters stripped,
  citation brackets dropped, length capped). The tool return shape is
  unchanged.
- **Library catalogue (issue #25).** `library_list` without a filter now
  returns `groups` (per-library document/chunk/char totals) alongside the
  unchanged `entries`, and renders a grouped listing. The new
  `libraryDescriptions` config maps a library name to a one-line description
  shown in the grouped listing and by `/library` (empty by default — no
  migration).

### Changed

- New config keys `search.mmrPoolSize` and `libraryDescriptions`; both are
  documented in all five READMEs and `cordis.patch.yml`.
- Storage format version 1 → 2. Pre-0.4.5 indexes migrate automatically on
  mount. The v1 file remains on disk for rollback: an older version reads it
  but cannot see writes made after the upgrade.

## [0.4.0] - 2026-12-09

### Added

- **PDF and Word (`.docx`) ingestion.** `library_add` now accepts `.pdf` and
  `.docx` in addition to Markdown/plain text. Both formats are text-extracted
  at import time — `pdfjs-dist` for PDF text layers, `mammoth` for OOXML — and
  then go through the existing chunk/embedding/storage pipeline unchanged.
  Extensions are matched case-insensitively (`REPORT.PDF`, `Notes.Docx`).
- **Fail-loud extraction.** A corrupt or unreadable PDF/docx, a document with
  no extractable text (for example a scanned image-only PDF), and the legacy
  binary `.doc` format fail `library_add` with an explicit error instead of
  indexing an empty document. `maxFileBytes` bounds both the raw file read
  and the extracted text.

### Dependencies

- Add runtime dependencies `mammoth@1.13.1` (BSD-2-Clause) and
  `pdfjs-dist@6.5.438` (Apache-2.0), both pure JavaScript and loaded lazily
  only when a PDF/docx is imported. `pdfjs-dist`'s optional
  `@napi-rs/canvas` dependency is not needed for text extraction.

### Compatibility

- Markdown/plain-text imports keep the pre-0.4 `fs.readText` path byte for
  byte; no storage schema, chunking, embedding, or tool-shape change.

## [0.3.0] - 2026-11-10

### Added

- **BM25 + RRF fusion.** `library_search` now fuses a BM25 lexical channel with
  the semantic channel through reciprocal-rank fusion (normalized to the best
  hit); `search.fusion: weighted` keeps the legacy `hybridWeight` behaviour.
- **Incremental import.** `library_add` reuses the existing index when the
  document content, embedder identity and chunk window are unchanged — zero
  embed calls; the result reports `reused` and `embeddedChunks`.
- **Embedding presets.** `embedding.preset: hash | ollama | openai | custom`;
  the new `openai` provider calls any OpenAI-compatible `/embeddings` endpoint
  (`openaiBaseUrl`, `openaiModel`, key read from `openaiApiKeyEnv`).
- **Chinese↔English query bridge.** A small, auditable dictionary appends known
  translations to the lexical channels; the search result reports `expanded`.

### Compatibility

- Pre-0.3 documents have no embedder identity; the first re-add re-embeds once
  and records the identity, after which it is reused.
## [0.2.26] - 2026-11-05

### Changed

- **Host 0.2.2 line support.** devDependencies move from 0.2.1-rc.2 to 0.2.2-rc.1, cordis to 4.1.0 / cordis-plugin-include 1.1.0 / cordis-plugin-loader 1.1.0, and schemastery to ~3.19.0 so a single copy resolves against `@deepseek-ai/dsh-llm` 0.2.2. Add `@deepseek-ai/dsh-package-manifest` (dsh-llm 0.2.2's published types import it but its manifest does not declare it). `engines.dsh` appends `>=0.2.2-0 <0.3.0` (append-only) and `engines.node` becomes `^22.19.0 || >=24.9.0`.
- Add `@deepseek-ai/dsh-tool-executor-native` and mount it in the test harness: 0.2.2 moved raw batch execution behind a pluggable executor.

### Fixed

- Test harness `callTool` uses the 0.2.2 batch `ctx.tools.execute` shape (`calls: [{ type, id, name, arguments: JSON.stringify(...) }]`) and reads the settled `results[0].result` instead of the removed single-call parameter bag.

## [0.2.25] - 2026-10-24

### Fixed

- **Pin `zod` to 4.4.3 and ignore its dependabot bumps until the host packages align.** The npm-minor-patch group pulled `zod@4.6.7` alongside the host's `4.4.3`; the duplicated `ZodType` identity breaks `tsc` and the profile/bare-import gates.

## [0.2.24] - 2026-10-18

### Changed

- Move `tsdown`/`typescript` (and `@types/react` where present) from runtime dependencies to devDependencies. Git installs still build: pnpm installs devDependencies for a git dependency and runs `prepare`; npm tarballs ship the built `lib/`. The runtime tree no longer carries the build chain.

## [0.2.23] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the test run; `screenshots.json` is an object array and `capture.json` records the command.

## [0.2.22] - 2026-10-18

### Fixed

- **Concurrent `library_add` calls no longer lose chunks.** Imports are serialized per runtime: the storage domain publishes the whole unit on each put, so two adds of one library could rewrite it from different snapshots (issue #11, plugin-side mitigation).

## [0.2.21] - 2026-10-17

### Fixed

- **Search cuts to `k` before the lost-in-the-middle reorder (issue #10).** The reorder ran over every candidate above `minRelevance`, then the result loop took `k`; the second-best hit was moved past the budget and silently dropped. The reorder now operates only on the top-`k` window.
- **Cyrillic/Greek inflection stems (issue #9).** `cjkTokenize` adds 3-5 character prefixes for non-Han Cyrillic/Greek runs, so `документов` overlaps `документ`; Latin and CJK tokenization is unchanged.
- Compatibility: `engines.dsh` -> `>=0.2.1-0 <0.3.0`; devDependencies to `0.2.1-rc.2`; add `@deepseek-ai/dsh-working-directory`.

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.20] - 2026-10-10

### Changed

- The README now carries the terminal demo and an animated version of it: the same
  real run, shown assembling line by line. The static image stays as the primary
  one, because a crawler or an assistant can read a PNG and cannot read a GIF.

  Both frames are that plugin's own output — the card is generated by running its
  code over its own fixture, not drawn by hand.


## [0.2.19] - 2026-10-05

### Changed

- Correct the release date in the previous section, which was stamped with the literal string `undefined` by the release stamper. No content or behaviour change; the version is bumped only because npm will not republish an existing version.


## [Unreleased]

## [0.4.13] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.4.12] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.4.11] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.4.10] - 2026-12-20

- **Background imports (issue #28).** Documents above the new `maxSyncChunks`
  threshold now run `library_add` as a host background job when `ctx.jobs` and
  an agent owner are available: the tool returns `{ kind: "background", jobId }`
  immediately and reports `embedded <done>/<total> chunks` progress through
  the job handle. The host `job_output` / `job_list` / `job_kill` tools expose
  running/completed/failed/killed status and the final document id; cancelling
  stops between embedding batches without writing a partial document, and
  retrying the same file stays safe through content-addressed idempotence.
  Small imports remain synchronous; `background: false` forces synchronous
  processing, and explicit `background: true` fails loud when job services or
  an agent owner are missing.
- **Batched embedding progress.** Embedding is now issued in the configured
  `embedding.maxBatchItems` batches so callers get observable progress and
  cooperative cancellation between batches; store output is unchanged.
- New `maxSyncChunks` config key (default 360), documented in all five READMEs
  and `cordis.patch.yml`. `cordis.patch.yml` now ships the new default.

## [0.4.9] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.4.8] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.4.4] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.4.3] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.4.2] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.4.1] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.6] - 2026-12-09

### Fixed

- Batch chunk deletes into one `deleteMany` call, and route `library_add` through the new `putMany` path when the host offers a bulk put (constant writes for remove; 4/11 chunks in the batching test).
- Move the compat workflow pin to DeepSeek Harness 0.2.3-alpha.4.



## [0.3.5] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.4] - 2026-12-01

### Fixed

- **`library_search` no longer re-ranks the whole candidate pool.** The MMR
  diversity pass always selected `min(candidates, 500)` entries and only then
  cut the list to the requested `topK`; on a ~900-chunk library that is ~70M
  `cosine()` calls per search (about a minute), and `library_diagnose` — five
  searches in one tool call — overran the tool-call deadline and aborted the
  turn. The pass now selects `min(candidates, 500, max(1, topK))`, so its cost
  is bounded by the number of results actually returned. The returned ranking
  is unchanged: MMR selects greedily one entry at a time, so a shorter pass has
  the same prefix as the former 500-entry pass.


## [0.3.3] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.3.2] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.1] - 2026-11-18

## [0.2.18] - 2026-10-04

undefined

## [0.2.17] - 2026-10-04


### Changed

- Host pins move to `0.2.1-alpha.1`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.2.1-alpha.1`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.2.1-alpha.1`, and the compatibility baseline in every README records the `dsh-v0.2.1-alpha.1` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) gain the `|| >=0.2.0-0 <0.3.0 || >=0.2.1-0 <0.3.0` clauses: the previous upper bound was `<0.2.0`, which under semver rejects every 0.2.x host, so the probe host itself was not installable. Nothing was narrowed — the `0.1.x` clauses are unchanged, in place and in order.

### Fixed

- The invalid-config and default-export composition regressions (`tests/composition.spec.ts`) now fail for the *real* reason again. `cordis-plugin-loader` 1.0.6 dropped the failure surface `loader.await()` had in 1.0.4: the old body collected each `entry._await()` outcome and rejected with the single failure (or an `AggregateError`), while 1.0.6 only polls `entry._initTask || entry.fiber?.inertia`. `Entry._reload()` resolves `fiber.inertia` in the same turn it swallows the throw into `fiber._error`, so a row whose `apply` threw — an out-of-bounds `chunkSize`/`chunkOverlap`/`hybridWeight`, or a default-export wrapper with no `inject` — leaves nothing pending and `await()` resolves cleanly, which let both cases be judged purely on the downstream symptom (`library_add` missing from the tools registry) instead of the cause. `scripts/loader-runner.mjs` now re-awaits every `FAILED` row through `Fiber.await()`, which still rethrows the stored error, and rethrows the first failure; `DSH_LOADER_RUNNER_NO_RETHROW=1` disables that walk for re-measurement only. `apply`, `Config`, and the runner's positive path are unchanged, and the suite additionally pins the causal chain: the rethrow happens before the registry check, so stderr must carry the real reason and must *not* carry the "tool is missing" symptom.

## [0.2.16] - 2026-09-25

### Changed

- Host pins move to `0.1.7-rc.2`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.1.7-rc.2`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.1.7-rc.2`, and the compatibility baseline in every README records the `dsh-v0.1.7-rc.2` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) are deliberately **unchanged** — they already admit `0.1.7-rc.2`, and a range is what the manifest accepts, not what has been tested.

## [0.2.15] - 2026-09-24
### Changed

- Move the `@deepseek-ai/dsh-*` pins from `0.1.7-alpha.2` to `0.1.7-rc.1` and re-verify against that host line. `dshWorkshop.compatibility.dshVersions` records `0.1.7-rc.1` alongside the earlier lines, the five READMEs name `dsh-v0.1.7-rc.1`, and the compat workflow installs the `0.1.7-rc.1` host (`@deepseek-ai/dsh`, `dsh-base`, `dsh-headless`). The declared peer ranges and `engines.dsh` are deliberately **unchanged**: the existing four-clause union already admits `0.1.7-rc.1`, and the family convention keeps the declared range wider than the verified line. `0.1.7-rc.1` carries no plugin-facing seam change over `0.1.7-alpha.2` — the host's core packages differ only in their version fields — so no source or test expectation had to change.

## [0.2.14] - 2026-09-23

### Fixed

- The session-log audit appends were unreachable on the `0.1.7` line: the host removed the `'plugin'` catch-all from `MessageSourceMap`, so `source: { kind: 'plugin', plugin }` no longer type-checked and the `library/inject` / `library/purge` events could not be written at all. This package now declares its **own** message-source kind (`'dsh-library'`) through a `declare module '@deepseek-ai/dsh-llm'` augmentation — the same producer-owned pattern the host's own plugins use — instead of borrowing the deleted catch-all.

### Changed

- Move the `@deepseek-ai/dsh-*` dev/test pins to `0.1.7-alpha.2` and re-verify both rulers against that line: `typecheck` resolves the local harness checkout, `typecheck:ci` the published `0.1.7-alpha.2` faces.
- Every declared host range — `engines.dsh` and the nine `peerDependencies` bands — gains the `|| >=0.1.7-0 <0.2.0` arm, so the bands now admit the `0.1.7` prerelease line. Under semver's prerelease rule a range whose only prerelease comparators sit on earlier version tuples cannot admit a later alpha, so the previous three-arm form excluded the very host this release targets. No existing arm was removed or narrowed.
- `dshWorkshop.compatibility.dshVersions` gains `0.1.7-alpha.2`, and all five READMEs name the verified line.
- The compat workflow now installs the `0.1.7-alpha.2` host instead of `0.1.6-alpha.2`, so the scheduled end-to-end run exercises the line this package declares.

## [0.2.13] - 2026-09-19

### Added

- `pnpm run check:lockfile` (`scripts/check-lockfile-drift.mjs`) fails fast when `package.json` and `pnpm-lock.yaml` disagree; the probe is read-only and the documented checks chain runs it alongside the other gates.

### Changed

- The release workflow now publishes through **npm trusted publishing** (OIDC) instead of the long-lived `NPM_TOKEN` secret: `setup-node` no longer sets `registry-url` (its empty `_authToken` line made the registry answer 404 on PUT), npm is upgraded to >= 11.5.1 before publishing, and the "NPM_TOKEN is not set -> skip" guard is gone so a missing publisher cannot turn a release into a silent no-op.
## [0.2.12] - 2026-09-18

### Fixed

- The mount no longer loses its registrations when the fiber is disposed inside the dependency-resolution await: the storage-domain effect closes the handle with the fiber, and the tool/command registrations are skipped instead of throwing `INACTIVE_EFFECT` halfway through `apply`.

- The audit gate now decides whether this host can carry `library/inject` / `library/purge` from an **observed** probe instead of an append implementation's source text. At mount the plugin appends one audit event on a throwaway session and reads the returned record back; a host that stamps `ignorable === true` gets the marked appends, and every other host (including the `0.1.6-alpha.2` line, whose third append parameter is a `SurfaceIntent` that exists only for surface-eligible types) gets no append **plus one visible warning** instead of a silent skip. The three branch semantics are unchanged; the probe fails closed to "unsupported" on any error, and the test contract injects the verdict explicitly.

### Changed

- Declare `dsh.manifestVersion: 1` and the canonical three-clause `engines.dsh` (G-3).
- The CI workflow already runs both rulers (published peers + the alpha.2 checkout face with a freshness assertion); no change was needed there.

## [0.2.11] - 2026-09-12

### Changed

- Rename the four translated READMEs to `README-<lang>.md`. npm selects the package-page readme as the first markdown file matching its `{README,README.*}` glob (`@npmcli/package-json`, publish path), and that glob order puts `README.<lang>.md` ahead of `README.md` — so npm was serving the Simplified-Chinese file for this package too (measured on 15/15 sampled packages of the family). The new names sit outside the glob, so the English source is served again. No content changed apart from the language-switcher link each translation holds to its siblings, and the repo readme gate still passes. Takes effect with the next release; an already-published version cannot gain a corrected readme retroactively.
- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.2` line and record `0.1.5-rc.2` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.2`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

## [0.2.10] - 2026-09-10

### Changed

- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.1` line and record `0.1.5-rc.1` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.1`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-rc.1` (verified 2026-09-10).

## [0.2.9] - 2026-09-09

### Changed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` and pin the dev/test dependencies to the published `0.1.5-alpha.1` line: adaptation to DeepSeek Harness `dsh-v0.1.5-alpha.1` (session format V3, `ctx.agent` removal, `Inbox` type-only interface); runtime behavior is unchanged for every supported host line.
- Record `0.1.5-alpha.1` in `dshWorkshop.compatibility.dshVersions`.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-alpha.1` (verified 2026-09-09).

## [0.2.8] - 2026-09-08

### Docs

- Repair GBK mojibake in the package.json description: the em dash was corrupted to the U+95B3 U+30E6 U+646C marker sequence; the description is restored to the clean pre-corruption text (em dash before `SQLite`); no behavior change.


## [0.2.7] - 2026-09-07

### Docs

- Fix the DSH plugin badge URL: shields.io rejects the four-segment static badge form with "404 badge not found"; the label now uses the documented double-dash form (`dsh--plugin`), rendering identically; no behavior change.


## [0.2.6] - 2026-09-07

### Fixed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0`: the older `>=0.1.0-rc.8 <0.2.0` band resolved to only the `0.1.0-rc.8` prerelease under registry-driven resolution and broke fresh tarball installs; no behavior change.

### Docs

- Refresh the five-language README support-version wording: the verified GitHub tag `dsh-v0.1.3-alpha.1` now leads the compatibility claim, while npm `0.1.2-rc.1` stays the published dependency-pin line (peers `>=0.1.2-rc.1 <0.2.0`); no behavior change.


## [0.2.5] - 2026-09-04

### Fixed

- Remove the `storage` / `storage-json` / `storage-domain` rows from the bundle patch: the shipped profiles compose that stack through `dsh-base`, so the inserted rows collided with the same ids and made the profile refuse to boot (`duplicate loader entry id: storage`). The patch now mounts only the plugin row; bare profiles compose the storage stack themselves.

## [0.2.4] - 2026-09-04
- Align devDeps pins to the published dsh 0.1.2-rc.1 line and move the compat CI probes from 0.1.1-rc.2 to 0.1.2-rc.1; no behavior change.

## [0.2.3] - 2026-09-02
- Align devDeps pins to the published dsh 0.1.2-alpha.5 line; no behavior change.

### Fixed

- The `library_search` relevance gate now filters on the hybrid score — the same value the diversity re-rank orders by — instead of re-scoring each chunk lexically, so semantic matches pass the `search.minRelevance` threshold ([#2](https://github.com/PerryLink/dsh-library/issues/2)).
- CJK queries now score through unigram + adjacent-bigram tokens instead of whole-run tokens, so partial Chinese phrase overlaps pass the relevance gate ([#2](https://github.com/PerryLink/dsh-library/issues/2)).

## [0.2.2] - 2026-09-01

### Changed

- Upgrade the `@deepseek-ai/dsh-*` dev dependencies from `0.1.2-alpha.2` to `0.1.2-alpha.3` (peer ranges stay `>=0.1.0-rc.8 <0.2.0`), align the `@deepseek-ai/cordis` / `@deepseek-ai/schemastery` carets to `^4.0.2` / `^3.18.2`, and refresh `dshWorkshop.compatibility.dshVersions` and the five-language README version strings to `0.1.2-alpha.3`.

## [0.2.1] - 2026-08-30

### Changed

- Session audit appends (`library/inject`, `library/purge`) now go through an adaptive host gate: harnesses whose known-type set covers the vocabulary get the events, `ignorable`-envelope builds get them with the marker, and envelope-less builds (0.1.1-rc.2, 0.1.2-alpha.1, which fail closed on unknown event types at read) get no append — the logged `tool/call` + `tool/result` events remain the reconstructable audit trail. Plugin behavior is otherwise unchanged.

### Fixed

- CI flake: the real-stack robustness tests could exceed vitest's 5s default timeout on windows-latest with Node 24 under v8 coverage instrumentation; the suite timeout is now 30s.
- The test harness no longer imports `CallId` from `@deepseek-ai/dsh-llm` (renamed to `ToolCallId` on host master); the call-id brand is now derived from `ToolExecution['callId']`, keeping both the checkout and the published 0.1.1-rc.2 type rulers green.

## [0.2.0] - 2026-08-26

### Added

- Embedder provider seam with an optional local Ollama backend.

## [0.1.4] - 2026-08-23

### Fixed

- Declared `@deepseek-ai/dsh-commands` as a peer dependency: the `/library` command hard-injects the `commands` service, so its provider package must be declared alongside `@deepseek-ai/dsh-tools` and `@deepseek-ai/dsh-storage-domain` instead of being a dev-only dependency.

## [0.1.3] - 2026-08-22

### Changed

- Upgraded every `@deepseek-ai/dsh-*` dependency to `0.1.1-rc.2` (devDependencies exact, peerDependencies `>=0.1.0-rc.8 <0.2.0`) and re-declared compatibility for DeepSeek Harness `0.1.1-rc.2`.

## [0.1.2] - 2026-08-21

### Changed

- Upgraded every `@deepseek-ai/dsh-*` dependency to `0.1.0-rc.8` (devDependencies exact, peerDependencies `>=0.1.0-rc.8 <0.2.0`) and re-declared compatibility for DeepSeek Harness `0.1.0-rc.8`.

## [0.1.1] - 2026-08-17

### Fixed

- The bundle patch now composes the storage stack (`@deepseek-ai/dsh-storage` + `dsh-storage-json` + `dsh-storage-domain`) and declares all three packages, so a bare profile gets the `storageDomain` service the plugin injects instead of hanging with `pending (waiting for service: storageDomain)`.

## [0.1.0] - 2026-08-16

- Initial release: local-first document knowledge base with hybrid semantic+keyword search, diversity re-ranking, citation-aware injection, cite/diagnose tools, and the /library command.

### Added

- Local-first knowledge base for DeepSeek Harness: `library_add` / `library_remove` / `library_list` / `library_search` / `library_cite_check` / `library_diagnose` plus the `/library` command.
- Hybrid semantic + keyword retrieval pipeline: deterministic hash embedding (zero downloads, optional external embedder command over `ctx.subprocess`), maximal-marginal-relevance diversity re-rank, relevance filtering, and lost-in-the-middle avoidance.
- Citation checking (`[n]` markers): fuzzy token-match plus semantic similarity against the search result page.
- Purge verification after `library_remove` (RAG-Purge-Verify port): token n-gram signature probes over the remaining index.
- Eight upstream quality ports under `src/quality/` (Apache-2.0, see THIRD_PARTY_NOTICES): Few-Shot-Selector, Context-Relevance-Scorer, Lost-in-Middle-Tester, RAG-Reference-Checker, RAG-Chunk-Visualizer, Retrieval-Diversity-Check, Citation-Validator-Lite, RAG-Purge-Verify.
- Storage-domain index (`dsh_library` domain: documents/chunks/purges tables) validated at the durable boundary; `library/inject` and `library/purge` session audit events.
