/**
 * 4-state incremental sync planner for `dsh-library` (`added`, `modified`,
 * `unchanged`, `removed`), keyed by logical document path/name plus content
 * hash and active embedding model/dimension fingerprint.
 *
 * @module dsh-library/sync
 */
export interface IndexedSyncDoc {
    readonly name: string;
    readonly documentId: string;
    readonly contentHash: string;
    readonly embedderId?: string;
    readonly embeddingDims?: number;
}
export interface ScannedSyncDoc {
    readonly name: string;
    readonly contentHash: string;
}
export interface IncrementalSyncPlan {
    readonly added: readonly ScannedSyncDoc[];
    readonly modified: readonly {
        readonly scanned: ScannedSyncDoc;
        readonly previous: IndexedSyncDoc;
        readonly reason: string;
    }[];
    readonly unchanged: readonly IndexedSyncDoc[];
    readonly removed: readonly IndexedSyncDoc[];
}
/**
 * Compute a deterministic 4-state incremental sync plan between the current
 * indexed documents and a freshly scanned source set.
 */
export declare function planIncrementalSync(indexed: readonly IndexedSyncDoc[], scanned: readonly ScannedSyncDoc[], activeEmbedder?: {
    readonly embedderId: string;
    readonly dims: number;
}): IncrementalSyncPlan;
//# sourceMappingURL=sync.d.ts.map