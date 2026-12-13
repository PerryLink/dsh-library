/**
 * Identity minting for dsh-library records: content-derived document ids,
 * per-chunk ids, and the unique ids that link injected model-visible text
 * back to its `library/inject` session event (model-visible ⟺ logged).
 * @module dsh-library/ids
 */

import { createHash, randomUUID } from 'node:crypto'

/** Stable document id: first 16 hex chars of the SHA-256 of its content. */
export function documentIdOf(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 16)
}

/** Chunk id: the owning document id plus the chunk sequence. */
export function chunkIdOf(documentId: string, seq: number): string {
  return `${documentId}#${seq}`
}

/** Parse a chunk id back into its document id and sequence; null when malformed. */
export function parseChunkId(chunkId: string): { documentId: string; seq: number } | null {
  const cut = chunkId.lastIndexOf('#')
  if (cut <= 0 || cut === chunkId.length - 1) return null
  const seq = Number(chunkId.slice(cut + 1))
  if (!Number.isSafeInteger(seq) || seq < 0) return null
  return { documentId: chunkId.slice(0, cut), seq }
}

/** One purge-verification run's identity, recorded in the purges table. */
export function purgeId(): string {
  return `purge-${randomUUID()}`
}

/**
 * One injection's identity: embedded in the injected marker text so the
 * model-visible message is reconstructable from the `library/inject` event.
 */
export function injectId(): string {
  return randomUUID()
}

/**
 * Prefix of every record key owned by one library. The underscore cannot
 * appear in a library name (`LIBRARY_NAME` is `[a-z0-9-]`), so the delimiter
 * is unambiguous even though library names may contain hyphens.
 */
export function libraryKeyPrefix(library: string): string {
  return `${library}_`
}

/**
 * Domain record key of one document inside the `documents` table. The
 * `per-record` storage layout turns every key into a path segment, so keys
 * must match `[a-zA-Z0-9_-]+` (v2 format; the v1 `:`/`#` spelling could not
 * be used by that layout).
 */
export function documentKey(library: string, documentId: string): string {
  return `${library}_${documentId}`
}

/**
 * Domain record key of one chunk inside the `chunks` table. A chunk id is
 * `<documentId>#<seq>`; the path-safe spelling is
 * `<library>_<documentId>-<seq>` (document ids are hex, so the `-` and `_`
 * delimiters cannot collide).
 */
export function chunkKey(library: string, chunkId: string): string {
  const parsed = parseChunkId(chunkId)
  if (parsed !== null) return `${library}_${parsed.documentId}-${parsed.seq}`
  return `${library}_${chunkId.replace(/[^a-zA-Z0-9_-]/gu, '-')}`
}
