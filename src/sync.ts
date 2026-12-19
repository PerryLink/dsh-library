/**
 * 4-state incremental sync planner for `dsh-library` (`added`, `modified`,
 * `unchanged`, `removed`), keyed by logical document path/name plus content
 * hash and active embedding model/dimension fingerprint.
 *
 * @module dsh-library/sync
 */

export interface IndexedSyncDoc {
  readonly name: string
  readonly documentId: string
  readonly contentHash: string
  readonly embedderId?: string
  readonly embeddingDims?: number
}

export interface ScannedSyncDoc {
  readonly name: string
  readonly contentHash: string
}

export interface IncrementalSyncPlan {
  readonly added: readonly ScannedSyncDoc[]
  readonly modified: readonly { readonly scanned: ScannedSyncDoc; readonly previous: IndexedSyncDoc; readonly reason: string }[]
  readonly unchanged: readonly IndexedSyncDoc[]
  readonly removed: readonly IndexedSyncDoc[]
}

/**
 * Compute a deterministic 4-state incremental sync plan between the current
 * indexed documents and a freshly scanned source set.
 */
export function planIncrementalSync(
  indexed: readonly IndexedSyncDoc[],
  scanned: readonly ScannedSyncDoc[],
  activeEmbedder?: { readonly embedderId: string; readonly dims: number },
): IncrementalSyncPlan {
  const byName = new Map<string, IndexedSyncDoc>()
  for (const doc of indexed) byName.set(doc.name, doc)

  const seenNames = new Set<string>()
  const added: ScannedSyncDoc[] = []
  const modified: Array<{ scanned: ScannedSyncDoc; previous: IndexedSyncDoc; reason: string }> = []
  const unchanged: IndexedSyncDoc[] = []

  for (const item of scanned) {
    seenNames.add(item.name)
    const existing = byName.get(item.name)
    if (existing === undefined) {
      added.push(item)
      continue
    }
    if (existing.contentHash !== item.contentHash) {
      modified.push({ scanned: item, previous: existing, reason: 'content_hash_changed' })
      continue
    }
    if (activeEmbedder !== undefined) {
      if (existing.embedderId !== undefined && existing.embedderId !== activeEmbedder.embedderId) {
        modified.push({ scanned: item, previous: existing, reason: 'embedder_changed' })
        continue
      }
      if (existing.embeddingDims !== undefined && existing.embeddingDims !== activeEmbedder.dims) {
        modified.push({ scanned: item, previous: existing, reason: 'embedding_dims_changed' })
        continue
      }
    }
    unchanged.push(existing)
  }

  const removed = indexed.filter(doc => !seenNames.has(doc.name))
  return { added, modified, unchanged, removed }
}
