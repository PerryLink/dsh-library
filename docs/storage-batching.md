# Batch writes and the `per-record` migration design

Status: **implemented in 0.4.5** — the domain moved to the `per-record` layout
(version 2) with path-safe keys, and a plugin-side migration copies a v1
`single` file into the v2 tree on first mount. Sections 1–3 below record the
original audit of the 0.2.3-alpha.4 host; section 8 documents what shipped.

## 1. Measured API surface (host line 0.2.3-alpha.4)

| Layer | Batch delete | Batch put |
| --- | --- | --- |
| `KvTable` (`@deepseek-ai/dsh-storage-domain`) | `deleteMany(keys)` — one job on the domain write chain | **absent** |
| `KvUnit` (`@deepseek-ai/dsh-storage`) | `deleteRecords(table, keys)` | **absent** |

`KvTable` members in that line: `get`, `entries`, `keys`, `size`, `put`,
`delete`, `deleteMany`, `update`. There is no `putMany`.

Logical consequence for the JSON backend:

- `single` layout (`<root>/<name>.json`): every `putRecord` mutates the
  in-memory unit state and republishes the **whole document** through an atomic
  temp-file + rename + fsync; `deleteRecords` applies the batch and publishes
  **once**.
- `per-record` layout (`<root>/<name>/<table>/<key>.json`): each put rewrites
  one small document; a batch delete stages and unlinks its documents.

So an N-chunk import on the `single` layout costs N whole-document publishes
(O(N²) bytes written and N fsyncs). That is the 15–25 minute, 700-chunk #27
measurement. A row store (e.g. SQLite) writes one row per put, so the
amplification is specific to `single`-layout file backends.

## 2. What this branch changes

- **`library_remove`** (`src/index.ts`): the loop of `chunks.delete(key)` is
  replaced by one `chunks.deleteMany(keys)`. The backend sees one
  `deleteRecords` and publishes once. Total writes per remove are constant:
  chunks batch + `documents.delete` + `purges.put` = 3, regardless of chunk
  count. `deleteMany` still emits one `domain/changed` per removed key; that is
  notification cost, not write cost.
- **`library_add`** (`src/index.ts` + `src/batch.ts`): the per-chunk `put` loop
  is replaced by `putMany(table, entries)`. The helper probes the mounted table
  for an optional host-level `putMany` and calls it once for the whole batch;
  otherwise it falls back to one ordered `put` per record — exactly the
  pre-batch behaviour.
- **Tests** (`tests/write-batching.spec.ts`): a counting fake `Domain` asserts
  (a) an N-chunk add is **1** chunk write when the table offers a bulk put,
  regardless of N; (b) the alpha.4 host path (no bulk put) still issues N puts
  — the documented remainder; (c) remove issues **1** `deleteMany` and 0
  `delete`.

Remaining cost on the current host: `library_add` is still **O(N) publishes**
because neither `KvTable` nor `KvUnit` has a bulk put. The batch entry only
collapses the write when the host grows one. Removing this remainder needs
either a host `putMany` or the `per-record` layout below.

## 3. Why `per-record` cannot just be switched on

`DomainSpec.layout` selects the physical medium shape at `open`:

- `single` → one file `${name}.json`;
- `per-record` → one directory `${name}/` with one document per record.

There is no in-backend conversion. An existing `dsh_library.json` would be
ignored by a `per-record` open, and the domain would look empty.

Two further blockers are specific to this domain's records:

1. **Keys are not path-safe.** `chunkKey`/`documentKey` use `:` and `#`
   (`${library}:${documentId}`, `${library}:${documentId}#${seq}`). The
   `per-record` unit requires `[a-zA-Z0-9_-]+` per key, rejects unsafe keys on
   write, and its loader **silently skips** unsafe-key files.
2. **The automatic legacy bootstrap is unsafe for these keys.** When the
   `per-record` tree is empty, the JSON backend bootstraps from
   `<root>/<name>.json` (accepted version stamps only) and copies each record
   to `<dir>/<table>/<key>.json` **without validating the key**. On POSIX the
   files land with `:`/`#` names but the loader then skips them (apparent data
   loss); on Windows `:` is not a legal filename and the write fails. The
   bootstrap must not be used to migrate this domain before keys are re-keyed.

Migration also has to accept that the backend never deletes the legacy file: it
stays on disk as a backup, so disk usage temporarily doubles.

## 4. Target format (`dsh_library` v2)

- `layout: 'per-record'`, `version: 2` (or the current version bumped by one).
- Safe keys:
  - document: `${library}_${documentId}`
  - chunk: `${library}_${documentId}-${seq}`
  - purge: unchanged (`purge-<uuid>` is already safe).

  `LIBRARY_NAME` is `[a-z0-9][a-z0-9-]{0,63}`, so a library name can never
  contain `_`; the `_` delimiter is unambiguous and `chunksOf`'s prefix filter
  becomes `${library}_`. `documentId` is lowercase hex, so the chunk key cannot
  collide with a document key, and the tables are separate directories anyway.
- Record values and the three table schemas are unchanged; only the physical
  layout and the key spelling change.

## 5. Migration options

### A. Host-side one-shot (recommended)

A script run once against the `storage-json` root, **before** the v2 plugin is
mounted:

1. Read `<root>/dsh_library.json`; validate `unit.name`/`unit.version` and the
   tables map exactly as the backend does.
2. Write every record to
   `<root>/dsh_library/<table>/<safe-key>.json` with the current version stamp.
   Writing one document per record is O(N) total, not O(N²).
3. Keep `<root>/dsh_library.json` untouched as the rollback copy. Copy it once
   more (ops-level) before step 2 if the deployment needs a versioned backup.
4. Flip the spec to `layout: 'per-record'`, `version: 2`,
   `compatibleVersions: [1]`. The tree is now non-empty, so the backend's
   legacy bootstrap is suppressed; the old file is simply ignored.

Rollback: point the plugin back at the v1 spec (single, version 1). The old
file is intact, and the v2 tree is ignored by the single-layout opener.
Re-upgrading re-runs step 1 only if the tree was removed.

### B. Plugin-only, three sequential opens

If a deployment cannot run the script, the same result is reachable through the
domain API only (the facility allows one open per name, so each step closes
before the next opens):

1. Open v1 (`single`, version 1), snapshot all records, close.
2. Open an intermediate `single` spec with `version: 2`,
   `compatibleVersions: [1]`; write the re-keyed records, then
   `deleteMany(oldKeys)` in one batch; close. This step pays one additional
   O(N²) rewrite — it is the expensive part and the reason option A is
   preferred.
3. Open v2 `per-record` with `compatibleVersions: [1]`; the legacy bootstrap
   sees the intermediate file stamped 2 (its current version) and copies the
   now-safe keys into the tree; close. Every later open finds the non-empty
   tree and skips the bootstrap.

Step 2 must be crash-safe: write the new keys first, verify counts, then delete
the old keys, so an interrupted run leaves at worst a duplicated key set, never
a missing one.

### C. If the host grows a bulk put

A host `putMany` would collapse an N-record import into one publish on the
existing `single` layout, making the migration unnecessary for the add path.
`src/batch.ts` already prefers that member when present; no source change is
needed here beyond the host upgrade.

## 6. Verification plan for the migration (when implemented)

- Reuse the existing real-stack harness: seed a v1 `single` file with documents,
  chunks (mix of two libraries) and purge records; run the migration; assert the
  v2 domain's `list`/`diagnose` counts and every chunk text/embedding match the
  pre-migration snapshot byte-for-byte.
- Key-safety test: every generated v2 key matches `^[a-zA-Z0-9_-]+$`.
- Restart test: open the migrated tree twice; the second open must not recreate
  records or re-run the bootstrap (compare file mtimes/counts).
- Rollback test: open the retained v1 file with the v1 spec after migration and
  confirm the same counts.
- Windows guard: the migration test must run on the CI Windows matrix, where an
  unsafe key would surface as a filename error rather than a silent skip.

## 7. Non-goals in this branch

- No spec `layout`/`version`/`key` change, no migration code, no old-file
  deletion.
- No PDF/docx ingestion (feature work, out of scope).
- No README claims about the migration; the existing `v0.1.0` wording in the
  known-limitations section is untouched (stale note, tracked separately).

## 8. Implemented: v2 `per-record` layout (0.4.5)

- Domain spec: `layout: 'per-record'`, `version: 2`, `compatibleVersions: []`
  (empty on purpose — it suppresses the backend's legacy bootstrap, whose
  verbatim keys would be unreadable, and leaves migration to the plugin).
- Keys: `<library>_<documentId>` (documents), `<library>_<documentId>-<seq>`
  (chunks), `purge-<uuid>` (unchanged, already safe). Library names are
  `[a-z0-9-]`, document ids are hex, so `_`/`-` delimiters are unambiguous and
  every key matches `[a-zA-Z0-9_-]+`.
- Migration (`openLibraryDomain` in `src/index.ts`): open v2, read the
  `migratedAt` marker from the global slot; when absent, close v2, open the
  **legacy v1 spec** (same unit name, `single` layout), snapshot the three
  tables, close it, reopen v2 and copy every record under its new key, then
  write the marker LAST. The v1 file is never modified, so it is the rollback
  copy. An interrupted copy leaves the marker unset; the next mount re-reads
  the unchanged v1 snapshot and re-copies idempotently.
- Effect: `add` is O(records added) small writes instead of O(records) whole-
  unit publishes. Measured on a 600-chunk / 5.2 MB v1 index: a 67-chunk add
  was 2.7 s and ≈362 MB written on the `single` layout, 0.6 s and ≈0.14 MB on
  the v2 tree. The one-time migration of the same fixture took ≈9 s.
- Tests: `tests/storage-migration.spec.ts` covers migration, the untouched
  rollback file, the write-amplification assertion (`add` only appends chunk
  files), the marker preventing re-migration on remount, and resuming an
  interrupted migration (partial v2 tree, no marker).
