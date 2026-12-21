/**
 * BM25 over library chunks.
 *
 * A lexical channel independent of the embedding model: exact terms, method
 * names and abbreviations still rank when the embedder is a 256-d hash. The
 * index is built per search from the chunks of one library; no persistence and
 * no tuning state leak between libraries.
 *
 * @module dsh-library/quality/bm25
 */
/** One document in the index. */
export interface Bm25Document {
    readonly id: string;
    readonly text: string;
}
/** BM25 parameters (the standard defaults). */
export declare const BM25_K1 = 1.2;
/** Length-normalization parameter. */
export declare const BM25_B = 0.75;
/**
 * An in-memory BM25 index over one library's chunks.
 */
export declare class Bm25Index {
    private readonly documents;
    private readonly documentFrequency;
    private readonly averageLength;
    /**
     * @param documents - chunk id + text.
     */
    constructor(documents: readonly Bm25Document[]);
    /**
     * Score every document for a query.
     * @param query - the query text (may be expanded with translations).
     * @returns id → BM25 score; absent ids score 0.
     */
    score(query: string): Map<string, number>;
}
//# sourceMappingURL=bm25.d.ts.map