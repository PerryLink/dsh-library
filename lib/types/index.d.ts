/**
 * `dsh-library` — the local-first knowledge base for DeepSeek Harness:
 * import md/txt/PDF/docx documents into a storage-domain index, retrieve with a
 * hybrid semantic+keyword pipeline (diversity re-rank, relevance filter,
 * lost-in-the-middle avoidance), verify citations against retrieved chunks,
 * and diagnose chunk/retrieval quality. Everything model-visible carries a
 * source marker. The `library/inject` and `library/purge` audit events are
 * appended through the adaptive host gate (see `events.ts`); where the host
 * cannot carry them, the logged `tool/call` + `tool/result` events remain the
 * reconstructable trail. Document paths and embeddings never reach the log.
 *
 * Function plugin — no default export (the Loader unwraps
 * `exports.default ?? exports`).
 * @module dsh-library
 */
import type { Context } from '@deepseek-ai/cordis';
import { type Domain } from '@deepseek-ai/dsh-storage-domain';
import { z as zod } from 'zod';
import type { ContextFormed } from '@deepseek-ai/dsh-llm';
/**
 * Producer-owned message attribution for the retrieval page this plugin
 * injects.
 *
 * The harness's `MessageSourceMap` is a merge-extensible sum type: each
 * producer declares its own `kind` in its own module, and the retired
 * catch-all `{ kind: 'plugin', plugin }` shape no longer exists. It is gone
 * from BOTH layers that used to accept it — the type layer
 * (`packages/llm/llm/src/message.ts`) and the persistence layer
 * (`session-format-v3-to-v4/src/message-sources.ts`), which refuses a physical
 * row whose source `kind` is `'plugin'`, so a cast cannot smuggle one past
 * admission. The host's own producers do exactly this (`tool-jobs` declares
 * `{ kind: 'tool-jobs' } & ContextFormed`).
 *
 * Nothing in this package folds messages by source, so the retired spelling
 * only has to stay LOADABLE, which the host's own V3→V4 migration guarantees.
 */
declare module '@deepseek-ai/dsh-llm' {
    interface MessageSourceMap {
        /** This plugin's model-visible retrieval injection (the `library/inject` page). */
        'dsh-library': {
            kind: 'dsh-library';
        } & ContextFormed;
    }
}
declare module '@deepseek-ai/dsh-llm/types' {
    interface MessageSourceMap {
        /** This plugin's model-visible retrieval injection (the `library/inject` page). */
        'dsh-library': {
            kind: 'dsh-library';
        } & ContextFormed;
    }
}
import { Config, type ResolvedConfig } from './config.js';
import { type Embedder } from './embedding.js';
import { chunkSizeHistogram } from './quality/chunk-visual.js';
export declare const name = "dsh-library";
/** Hard services: the durable index lives in the storage domain; tools and the command register here. */
export declare const inject: string[];
export { Config, resolveConfig, LIBRARY_NAME, DEFAULT_MAX_SYNC_CHUNKS } from './config.js';
export type { ResolvedConfig, EmbeddingConfig, SearchConfig, InjectionConfig, CitationConfig, PurgeConfig, DiagnoseConfig } from './config.js';
export { embedHash, cosine, splitCommandLine, validateEmbedderCommand, checkEmbeddingDrift, HashEmbedder, CommandEmbedder, OllamaEmbedder, OpenAiEmbedder, probeOllama, resolveEmbedder } from './embedding.js';
export type { Embedder, EmbedderResolution, EmbeddingDriftCheck } from './embedding.js';
export { planIncrementalSync } from './sync.js';
export type { IndexedSyncDoc, ScannedSyncDoc, IncrementalSyncPlan } from './sync.js';
export { CHUNK_SIZE_BUCKETS, chunkSizeHistogram, chunkText, chunkHash, findDuplicateChunks } from './quality/chunk-visual.js';
export type { Chunk, ChunkSizeHistogram, ChunkDiagnostics } from './quality/chunk-visual.js';
export { checkDiversity, maximalMarginalRelevance } from './quality/diversity.js';
export type { DiversityReport, RerankCandidate, DuplicatePair } from './quality/diversity.js';
export { successByPosition, makeProbe, insertProbe, buildProbePrompt, avoidLostMiddle, positionBins, middlePenalty, PROBE_PREFIX } from './quality/lost-middle.js';
export type { ProbeResult, PositionStats, RankedItem, PositionBin } from './quality/lost-middle.js';
export { scoreRelevance, scoreBatch, filterDocuments } from './quality/relevance.js';
export type { ScoredDocument } from './quality/relevance.js';
export { validateQaPair, selectFewShot, formatFewShotPrompt } from './quality/few-shot.js';
export type { QaExample, SelectedExample, FewShotOptions } from './quality/few-shot.js';
export { extractCitations, extractContext, verifyReferences } from './quality/reference.js';
export type { CitationMarker, ReferenceDocument, ReferenceVerdict, ReferenceReport, ReferenceOptions } from './quality/reference.js';
export { extractCitationNumbers, extractSentenceWithCitation, fuzzyPartialRatio, validateCitation, validateCitations } from './quality/citation.js';
export type { CitationMatch, ValidationResult } from './quality/citation.js';
export { verifyPurge, sampleSignatures } from './quality/purge.js';
export type { RemainingChunk, PurgeProbeResult, PurgeReport, PurgeOptions } from './quality/purge.js';
export { INJECT_EVENT, PURGE_EVENT, appendAuditEvent } from './events.js';
export type { LibraryInjectEvent, LibraryPurgeEvent } from './events.js';
/**
 * The dsh-library storage-domain declaration (unit names allow
 * `[a-z][a-z0-9_]*` only). Version 2 uses the `per-record` layout so one
 * `library_add` / `library_remove` writes only the records it touches
 * instead of republishing the whole index (issue #27). Record values are
 * unchanged; only the record keys became path-safe (see `ids.ts`).
 *
 * `compatibleVersions` is deliberately empty: the v1 file is a `single`
 * document with keys this layout cannot represent, so the backend's legacy
 * bootstrap must be suppressed and the plugin migrates the snapshot itself
 * (see {@link openLibraryDomain}).
 */
export declare const libraryDomainSpec: {
    name: string;
    version: number;
    layout: "per-record";
    compatibleVersions: never[];
    global: {
        schema: zod.ZodObject<{
            schemaVersion: zod.ZodNumber;
            migratedAt: zod.ZodNumber;
        }, zod.core.$strip>;
        initial: {
            schemaVersion: number;
            migratedAt: number;
        };
    };
    tables: {
        documents: {
            valueSchema: zod.ZodObject<{
                library: zod.ZodString;
                documentId: zod.ZodString;
                name: zod.ZodString;
                contentHash: zod.ZodString;
                chunks: zod.ZodArray<zod.ZodString>;
                chars: zod.ZodNumber;
                createdAt: zod.ZodNumber;
                embedderId: zod.ZodOptional<zod.ZodString>;
                embeddingDims: zod.ZodOptional<zod.ZodNumber>;
                chunkSize: zod.ZodOptional<zod.ZodNumber>;
                chunkOverlap: zod.ZodOptional<zod.ZodNumber>;
            }, zod.core.$strip>;
        };
        chunks: {
            valueSchema: zod.ZodObject<{
                library: zod.ZodString;
                chunkId: zod.ZodString;
                documentId: zod.ZodString;
                seq: zod.ZodNumber;
                text: zod.ZodString;
                embedding: zod.ZodArray<zod.ZodNumber>;
            }, zod.core.$strip>;
        };
        purges: {
            valueSchema: zod.ZodObject<{
                purgeId: zod.ZodString;
                library: zod.ZodString;
                documentId: zod.ZodString;
                passed: zod.ZodBoolean;
                totalFound: zod.ZodNumber;
                at: zod.ZodNumber;
            }, zod.core.$strip>;
        };
    };
};
/**
 * The pre-0.5 (v1) declaration, read-only from the migration path: one
 * `single` JSON document at `<storage-root>/dsh_library.json` with the
 * legacy `:`/`#` record keys.
 */
export declare const legacyLibraryDomainSpec: {
    name: string;
    version: number;
    tables: {
        documents: {
            valueSchema: zod.ZodObject<{
                library: zod.ZodString;
                documentId: zod.ZodString;
                name: zod.ZodString;
                contentHash: zod.ZodString;
                chunks: zod.ZodArray<zod.ZodString>;
                chars: zod.ZodNumber;
                createdAt: zod.ZodNumber;
                embedderId: zod.ZodOptional<zod.ZodString>;
                embeddingDims: zod.ZodOptional<zod.ZodNumber>;
                chunkSize: zod.ZodOptional<zod.ZodNumber>;
                chunkOverlap: zod.ZodOptional<zod.ZodNumber>;
            }, zod.core.$strip>;
        };
        chunks: {
            valueSchema: zod.ZodObject<{
                library: zod.ZodString;
                chunkId: zod.ZodString;
                documentId: zod.ZodString;
                seq: zod.ZodNumber;
                text: zod.ZodString;
                embedding: zod.ZodArray<zod.ZodNumber>;
            }, zod.core.$strip>;
        };
        purges: {
            valueSchema: zod.ZodObject<{
                purgeId: zod.ZodString;
                library: zod.ZodString;
                documentId: zod.ZodString;
                passed: zod.ZodBoolean;
                totalFound: zod.ZodNumber;
                at: zod.ZodNumber;
            }, zod.core.$strip>;
        };
    };
};
/** Outcome of the one-time legacy-index migration. */
export interface LibraryMigrationReport {
    /** True when this open copied a v1 index into the v2 per-record tree. */
    readonly migrated: boolean;
    readonly documents: number;
    readonly chunks: number;
    readonly purges: number;
}
/** Optional seams resolved at call time; the embedder is resolved at mount (fail closed when absent). */
interface StoreDeps {
    readonly embedder: Embedder;
}
/** One `library_add` outcome. */
export interface LibraryAddResult {
    readonly library: string;
    readonly documentId: string;
    readonly name: string;
    readonly chunks: number;
    readonly chars: number;
    /** True when the identical document + embedder was already indexed (zero embed calls). */
    readonly reused: boolean;
    /** Number of chunks embedded by this call (0 on a reuse). */
    readonly embeddedChunks: number;
}
/** Options for one `library_add` run. */
export interface LibraryAddOptions {
    /** Cancels the run between embedding batches (safe: no writes happen before all batches finish). */
    readonly signal?: AbortSignal;
    /** Reports embedding progress as `(embeddedChunks, totalChunks)` after each batch. */
    readonly onProgress?: (embeddedChunks: number, totalChunks: number) => void;
}
/** Immediate handle returned when `library_add` runs as a host background job. */
export interface LibraryAddBackgroundResult {
    readonly kind: 'background';
    /** Host job id: poll with `job_output`, cancel with `job_kill`, list with `job_list`. */
    readonly jobId: string;
    readonly library: string;
    readonly chunks: number;
    readonly chars: number;
}
/** One `library_remove` outcome, including the purge verification. */
export interface LibraryRemoveResult {
    readonly library: string;
    readonly documentId: string;
    readonly removedChunks: number;
    readonly purgePassed: boolean;
    readonly purgeTotalFound: number;
}
/** One `library_list` entry (no text). */
export interface LibraryListEntry {
    readonly library: string;
    readonly documentId: string;
    readonly name: string;
    readonly chunks: number;
    readonly chars: number;
    readonly createdAt: number;
}
/** One `library_list` group: aggregate metadata for one library. */
export interface LibraryListGroup {
    readonly library: string;
    /** Configured one-line description (`libraryDescriptions`), empty when unset. */
    readonly description: string;
    readonly documents: number;
    readonly chunks: number;
    readonly chars: number;
}
/** One `library_search` hit. */
export interface LibrarySearchHit {
    readonly chunkId: string;
    readonly documentId: string;
    readonly seq: number;
    /** Snippet of the chunk text (sanitized, capped). */
    readonly snippet: string;
    /** Final combined score (post re-rank order is positional, not this value). */
    readonly score: number;
}
/** The `library_search` canonical result. */
export interface LibrarySearchResult {
    readonly library: string;
    readonly query: string;
    /** Bilingual terms appended to the lexical channels (empty when none matched). */
    readonly expanded: readonly string[];
    readonly results: LibrarySearchHit[];
    /** True when the result page was injected into the calling agent. */
    readonly injected: boolean;
}
/** One `library_cite_check` citation verdict. */
export interface LibraryCiteVerdict {
    readonly citation: string;
    readonly sourceDocumentId: string;
    readonly sourceSeq: number;
    readonly valid: boolean;
    readonly fuzzyScore: number;
    readonly semanticSimilarity: number;
    readonly reason: string;
}
/** The `library_cite_check` report. */
export interface LibraryCiteReport {
    readonly library: string;
    readonly query: string;
    readonly total: number;
    readonly valid: number;
    readonly details: LibraryCiteVerdict[];
}
/** The `library_diagnose` report. */
export interface LibraryDiagnoseReport {
    readonly library: string;
    readonly documents: number;
    readonly chunks: number;
    readonly histogram: ReturnType<typeof chunkSizeHistogram>;
    readonly duplicatePairs: number;
    readonly selfRetrieval: {
        probes: number;
        topKHit: number;
    };
    readonly middlePenalty: number;
}
/**
 * The index runtime over one open storage domain: add/remove/list/search/
 * cite/diagnose. All record shapes are validated by the domain at the
 * durable boundary; this class never logs text or embeddings.
 */
export declare class LibraryStore {
    private readonly config;
    private readonly deps;
    /** Serializes imports so one library's unit is never rewritten concurrently. */
    private addQueue;
    private readonly documents;
    private readonly chunks;
    private readonly purges;
    /**
     * @param domain - the opened dsh-library domain.
     * @param config - resolved plugin config.
     * @param deps - optional subprocess seam for the external embedder.
     */
    constructor(domain: Domain<typeof libraryDomainSpec>, config: ResolvedConfig, deps: StoreDeps);
    /** Embed a text batch with the resolved embedder backend. */
    private embed;
    /** Stable identity of the current embedder + chunking configuration. */
    private embedderIdentity;
    /**
     * Import one document: chunk it, embed the chunks, and store the records.
     * @param library - target library name.
     * @param docName - display name.
     * @param content - full document text.
     * @param options - optional abort signal and embedding progress callback.
     * @returns the add summary.
     */
    add(library: string, docName: string, content: string, options?: LibraryAddOptions): Promise<LibraryAddResult>;
    /**
     * Serialize every mutation of the index (add/remove). The storage domain
     * publishes the whole unit on each put, so concurrent writes from different
     * snapshots would otherwise lose chunks or delete records added mid-flight.
     */
    private enqueueMutation;
    /** The unsynchronized import body; callers go through {@link add}. */
    private addUnlocked;
    /**
     * Remove one document and verify the purge: the removed content must leave
     * no residue in the remaining chunks of the library.
     * @param library - owning library name.
     * @param documentId - stable document id.
     * @returns the removal summary plus the purge verdict.
     */
    remove(library: string, documentId: string): Promise<LibraryRemoveResult>;
    /** The unsynchronized removal body; callers go through {@link remove}. */
    private removeUnlocked;
    /** List documents (metadata only, never text) of one library or every library. */
    list(library?: string): LibraryListEntry[];
    /** Display names of some documents in one library, for citation footnotes. */
    documentNames(library: string, documentIds: Iterable<string>): Map<string, string>;
    /** All chunk records of one library, in document/seq order. */
    private chunksOf;
    /**
     * The hybrid retrieval pipeline: keyword + semantic scores, diversity
     * re-rank, relevance filter, lost-in-the-middle reorder, character budget.
     * @param library - library to search.
     * @param query - the query text.
     * @param topK - result cap (default from config).
     * @returns ranked hits.
     */
    search(library: string, query: string, topK?: number): Promise<LibrarySearchHit[]>;
    /** The citation sources for one query: the search pipeline result in order. */
    citeCheck(library: string, query: string, answer: string): Promise<LibraryCiteReport>;
    /** Diagnose one library: chunk stats, duplicates, self-retrieval, middle penalty. */
    diagnose(library: string): Promise<LibraryDiagnoseReport>;
}
/**
 * Open the v2 per-record domain, migrating a v1 single-document index first
 * when needed.
 *
 * The v1 index is one `single`-layout JSON document with `:`/`#` record keys;
 * the v2 layout stores one file per record and requires path-safe keys, so
 * the backend's own legacy bootstrap cannot be used (it would copy the
 * unsafe keys, which the per-record loader then skips / Windows rejects).
 * Instead: read the v1 snapshot through the v1 spec, close it, open v2, and
 * copy every record under its new path-safe key. The v1 file is never
 * modified, so it remains a rollback copy.
 *
 * Crash safety: the v2 global marker (`migratedAt`) is written LAST. An
 * interrupted migration leaves the marker at its `initial` value, so the
 * next mount re-reads the (unchanged) v1 snapshot and re-copies every record
 * idempotently — records are content-addressed and written to the same keys,
 * so a retry converges instead of duplicating or dropping data.
 * @param ctx - context carrying the `storageDomain` facility.
 * @returns the migrated domain plus the migration counts.
 */
export declare function openLibraryDomain(ctx: Context): Promise<{
    domain: Domain<typeof libraryDomainSpec>;
    migration: LibraryMigrationReport;
}>;
/** The store service shared by every tool and the command. */
interface LibraryServices {
    readonly ctx: Context;
    readonly config: ResolvedConfig;
    readonly store: LibraryStore;
}
/**
 * Mount the plugin: open the storage domain, build the store, register the
 * tool family and the `/library` command. One effect owns the domain handle;
 * every registration is its own reversible effect.
 * @param ctx - the plugin context.
 * @param config - raw loader config; defaults applied through {@link resolveConfig}.
 */
export declare function apply(ctx: Context, config?: Config): Promise<void>;
/** Every tool definition, in registration order. */
export declare function allTools(services: LibraryServices): import("@deepseek-ai/dsh-tools").ToolDefinition[];
//# sourceMappingURL=index.d.ts.map