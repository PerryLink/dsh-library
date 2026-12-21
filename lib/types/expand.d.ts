/**
 * Small bilingual query bridge (Chinese ↔ English).
 *
 * Domain terms are often written in one language in the paper and the other in
 * the query. The bridge appends known translations to the lexical channels
 * (BM25 and keyword); it never rewrites the user's query and never invents a
 * translation it does not contain. The dictionary is deliberately small and
 * auditable — adding a term is a one-line diff.
 *
 * @module dsh-library/expand
 */
/** One auditable translation pair. Both directions are matched. */
export declare const QUERY_BRIDGE: Readonly<Record<string, readonly string[]>>;
/** The expansion of one query. */
export interface QueryExpansion {
    /** The original query (unchanged). */
    readonly query: string;
    /** Additional terms appended to the lexical channels. */
    readonly translations: readonly string[];
    /** Original + translations, joined for tokenization. */
    readonly lexicalQuery: string;
}
/**
 * Expand a query with known bilingual terms.
 * @param query - the user's query.
 * @returns the original query plus unique translations that are not already present.
 */
export declare function expandQuery(query: string): QueryExpansion;
//# sourceMappingURL=expand.d.ts.map