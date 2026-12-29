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

import type { Context } from '@deepseek-ai/cordis'
import { checkSessionLog, SessionId } from '@deepseek-ai/dsh-session'
import { ArraySessionData } from '@deepseek-ai/dsh-session-data'
import { Session } from '@deepseek-ai/dsh-session-store'
import type {} from '@deepseek-ai/dsh-commands'
import type { CommandInvocation } from '@deepseek-ai/dsh-commands'
import { defineDomain, type Domain, type KvTable } from '@deepseek-ai/dsh-storage-domain'
import { z as zod } from 'zod'
import type { FileSystem } from '@deepseek-ai/dsh-fs'
import { MessageId, type UserMessage } from '@deepseek-ai/dsh-llm'
import type { ContextFormed } from '@deepseek-ai/dsh-llm'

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
    'dsh-library': { kind: 'dsh-library' } & ContextFormed
  }
}

// DSH 0.4.0-alpha.3 / 0.4.0-rc.1 moved MessageSourceMap augmentation to '@deepseek-ai/dsh-llm/types'.
declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    /** This plugin's model-visible retrieval injection (the `library/inject` page). */
    'dsh-library': { kind: 'dsh-library' } & ContextFormed
  }
}
import type { SubprocessRuntime } from '@deepseek-ai/dsh-subprocess'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { ToolRunContext } from '@deepseek-ai/dsh-tools'
import { Config, resolveConfig, LIBRARY_NAME, MAX_SEARCH_MMR_POOL_SIZE, type ResolvedConfig } from './config.ts'
import { putMany } from './batch.ts'
import { cosine, resolveEmbedder, type Embedder } from './embedding.ts'
import { documentFormatOf, extractDocxText, extractPdfText, unsupportedFormatError } from './extract.ts'
import { chunkIdOf, chunkKey, documentIdOf, documentKey, injectId, libraryKeyPrefix, purgeId } from './ids.ts'
import { chunkSizeHistogram, chunkText, findDuplicateChunks, type Chunk } from './quality/chunk-visual.ts'
import { maximalMarginalRelevance } from './quality/diversity.ts'
import { avoidLostMiddle, middlePenalty, positionBins } from './quality/lost-middle.ts'
import { Bm25Index } from './quality/bm25.ts'
import { scoreRelevance } from './quality/relevance.ts'
import { expandQuery } from './expand.ts'
import { stripControlChars } from './text.ts'
import { validateCitations } from './quality/citation.ts'
import { verifyReferences } from './quality/reference.ts'
import { verifyPurge } from './quality/purge.ts'
import { adoptMarkerSupport, appendAuditEvent, INJECT_EVENT, probeMarkerSupport, PURGE_EVENT, type LibraryInjectEvent, type LibraryPurgeEvent } from './events.ts'

/** Reciprocal-rank-fusion constant (the standard 60). */
const RRF_K = 60

export const name = 'dsh-library'

/** Hard services: the durable index lives in the storage domain; tools and the command register here. */
export const inject = ['storageDomain', 'tools', 'commands']

export { Config, resolveConfig, LIBRARY_NAME, DEFAULT_MAX_SYNC_CHUNKS } from './config.ts'
export type { ResolvedConfig, EmbeddingConfig, SearchConfig, InjectionConfig, CitationConfig, PurgeConfig, DiagnoseConfig } from './config.ts'
export { embedHash, cosine, splitCommandLine, validateEmbedderCommand, checkEmbeddingDrift, HashEmbedder, CommandEmbedder, OllamaEmbedder, OpenAiEmbedder, probeOllama, resolveEmbedder } from './embedding.ts'
export type { Embedder, EmbedderResolution, EmbeddingDriftCheck } from './embedding.ts'
export { planIncrementalSync } from './sync.ts'
export type { IndexedSyncDoc, ScannedSyncDoc, IncrementalSyncPlan } from './sync.ts'
export { CHUNK_SIZE_BUCKETS, chunkSizeHistogram, chunkText, chunkHash, findDuplicateChunks } from './quality/chunk-visual.ts'
export type { Chunk, ChunkSizeHistogram, ChunkDiagnostics } from './quality/chunk-visual.ts'
export { checkDiversity, maximalMarginalRelevance } from './quality/diversity.ts'
export type { DiversityReport, RerankCandidate, DuplicatePair } from './quality/diversity.ts'
export { successByPosition, makeProbe, insertProbe, buildProbePrompt, avoidLostMiddle, positionBins, middlePenalty, PROBE_PREFIX } from './quality/lost-middle.ts'
export type { ProbeResult, PositionStats, RankedItem, PositionBin } from './quality/lost-middle.ts'
export { scoreRelevance, scoreBatch, filterDocuments } from './quality/relevance.ts'
export type { ScoredDocument } from './quality/relevance.ts'
export { validateQaPair, selectFewShot, formatFewShotPrompt } from './quality/few-shot.ts'
export type { QaExample, SelectedExample, FewShotOptions } from './quality/few-shot.ts'
export { extractCitations, extractContext, verifyReferences } from './quality/reference.ts'
export type { CitationMarker, ReferenceDocument, ReferenceVerdict, ReferenceReport, ReferenceOptions } from './quality/reference.ts'
export { extractCitationNumbers, extractSentenceWithCitation, fuzzyPartialRatio, validateCitation, validateCitations } from './quality/citation.ts'
export type { CitationMatch, ValidationResult } from './quality/citation.ts'
export { verifyPurge, sampleSignatures } from './quality/purge.ts'
export type { RemainingChunk, PurgeProbeResult, PurgeReport, PurgeOptions } from './quality/purge.ts'
export { INJECT_EVENT, PURGE_EVENT, appendAuditEvent } from './events.ts'
export type { LibraryInjectEvent, LibraryPurgeEvent } from './events.ts'

// Service Definition — the dsh-library contract: zod record schemas, the storage-domain spec, and the exported result interfaces below.
/** Durable document record. */
const documentSchema = zod.object({
  library: zod.string(),
  documentId: zod.string(),
  name: zod.string(),
  contentHash: zod.string(),
  chunks: zod.array(zod.string()),
  chars: zod.number().int().nonnegative(),
  createdAt: zod.number().int().nonnegative(),
  /** Embedder identity used for this document's vectors (absent on pre-0.3 indexes). */
  embedderId: zod.string().optional(),
  /** Embedding vector dimensionality recorded at index time. */
  embeddingDims: zod.number().int().positive().optional(),
  /** Chunk window used at import time (absent on pre-0.3 indexes). */
  chunkSize: zod.number().int().positive().optional(),
  /** Chunk overlap used at import time (absent on pre-0.3 indexes). */
  chunkOverlap: zod.number().int().nonnegative().optional(),
})
type DocumentRecord = zod.infer<typeof documentSchema>

/** Durable chunk record: text plus its precomputed embedding. */
const chunkSchema = zod.object({
  library: zod.string(),
  chunkId: zod.string(),
  documentId: zod.string(),
  seq: zod.number().int().nonnegative(),
  text: zod.string(),
  embedding: zod.array(zod.number()),
})
type ChunkRecord = zod.infer<typeof chunkSchema>

/** Durable purge-verification record. */
const purgeSchema = zod.object({
  purgeId: zod.string(),
  library: zod.string(),
  documentId: zod.string(),
  passed: zod.boolean(),
  totalFound: zod.number().int().nonnegative(),
  at: zod.number().int().nonnegative(),
})
type PurgeRecord = zod.infer<typeof purgeSchema>

/** The v2 domain marker: written once, after every legacy record was copied. */
const migrationStateSchema = zod.object({
  schemaVersion: zod.number().int().positive(),
  migratedAt: zod.number().int().nonnegative(),
})
type MigrationState = zod.infer<typeof migrationStateSchema>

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
export const libraryDomainSpec = defineDomain({
  name: 'dsh_library',
  version: 2,
  layout: 'per-record',
  compatibleVersions: [],
  global: {
    schema: migrationStateSchema,
    initial: { schemaVersion: 2, migratedAt: 0 } satisfies MigrationState,
  },
  tables: {
    documents: { valueSchema: documentSchema },
    chunks: { valueSchema: chunkSchema },
    purges: { valueSchema: purgeSchema },
  },
})

/**
 * The pre-0.5 (v1) declaration, read-only from the migration path: one
 * `single` JSON document at `<storage-root>/dsh_library.json` with the
 * legacy `:`/`#` record keys.
 */
export const legacyLibraryDomainSpec = defineDomain({
  name: 'dsh_library',
  version: 1,
  tables: {
    documents: { valueSchema: documentSchema },
    chunks: { valueSchema: chunkSchema },
    purges: { valueSchema: purgeSchema },
  },
})

/** Outcome of the one-time legacy-index migration. */
export interface LibraryMigrationReport {
  /** True when this open copied a v1 index into the v2 per-record tree. */
  readonly migrated: boolean
  readonly documents: number
  readonly chunks: number
  readonly purges: number
}

/** Optional seams resolved at call time; the embedder is resolved at mount (fail closed when absent). */
interface StoreDeps {
  readonly embedder: Embedder
}

/** One `library_add` outcome. */
export interface LibraryAddResult {
  readonly library: string
  readonly documentId: string
  readonly name: string
  readonly chunks: number
  readonly chars: number
  /** True when the identical document + embedder was already indexed (zero embed calls). */
  readonly reused: boolean
  /** Number of chunks embedded by this call (0 on a reuse). */
  readonly embeddedChunks: number
}

/** Options for one `library_add` run. */
export interface LibraryAddOptions {
  /** Cancels the run between embedding batches (safe: no writes happen before all batches finish). */
  readonly signal?: AbortSignal
  /** Reports embedding progress as `(embeddedChunks, totalChunks)` after each batch. */
  readonly onProgress?: (embeddedChunks: number, totalChunks: number) => void
}

/** Immediate handle returned when `library_add` runs as a host background job. */
export interface LibraryAddBackgroundResult {
  readonly kind: 'background'
  /** Host job id: poll with `job_output`, cancel with `job_kill`, list with `job_list`. */
  readonly jobId: string
  readonly library: string
  readonly chunks: number
  readonly chars: number
}

/** One `library_remove` outcome, including the purge verification. */
export interface LibraryRemoveResult {
  readonly library: string
  readonly documentId: string
  readonly removedChunks: number
  readonly purgePassed: boolean
  readonly purgeTotalFound: number
}

/** One `library_list` entry (no text). */
export interface LibraryListEntry {
  readonly library: string
  readonly documentId: string
  readonly name: string
  readonly chunks: number
  readonly chars: number
  readonly createdAt: number
}

/** One `library_list` group: aggregate metadata for one library. */
export interface LibraryListGroup {
  readonly library: string
  /** Configured one-line description (`libraryDescriptions`), empty when unset. */
  readonly description: string
  readonly documents: number
  readonly chunks: number
  readonly chars: number
}

/** One `library_search` hit. */
export interface LibrarySearchHit {
  readonly chunkId: string
  readonly documentId: string
  readonly seq: number
  /** Snippet of the chunk text (sanitized, capped). */
  readonly snippet: string
  /** Final combined score (post re-rank order is positional, not this value). */
  readonly score: number
}

/** The `library_search` canonical result. */
export interface LibrarySearchResult {
  readonly library: string
  readonly query: string
  /** Bilingual terms appended to the lexical channels (empty when none matched). */
  readonly expanded: readonly string[]
  readonly results: LibrarySearchHit[]
  /** True when the result page was injected into the calling agent. */
  readonly injected: boolean
}

/** One `library_cite_check` citation verdict. */
export interface LibraryCiteVerdict {
  readonly citation: string
  readonly sourceDocumentId: string
  readonly sourceSeq: number
  readonly valid: boolean
  readonly fuzzyScore: number
  readonly semanticSimilarity: number
  readonly reason: string
}

/** The `library_cite_check` report. */
export interface LibraryCiteReport {
  readonly library: string
  readonly query: string
  readonly total: number
  readonly valid: number
  readonly details: LibraryCiteVerdict[]
}

/** The `library_diagnose` report. */
export interface LibraryDiagnoseReport {
  readonly library: string
  readonly documents: number
  readonly chunks: number
  readonly histogram: ReturnType<typeof chunkSizeHistogram>
  readonly duplicatePairs: number
  readonly selfRetrieval: { probes: number; topKHit: number }
  readonly middlePenalty: number
}

/** Whether a library name is usable as a domain key. */
function assertLibraryName(library: string): string {
  const trimmed = library.trim()
  if (!LIBRARY_NAME.test(trimmed)) {
    throw new Error(`library name must match ${String(LIBRARY_NAME)}, got ${JSON.stringify(library)}`)
  }
  return trimmed
}

/** Fail fast when a caller's abort signal already fired. */
function abortIfRequested(signal: AbortSignal | undefined): void {
  if (signal?.aborted === true) throw new Error('library_add aborted')
}

/** Reject a document larger than the configured byte cap before starting work. */
function assertContentFits(content: string, maxFileBytes: number): void {
  const bytes = Buffer.byteLength(content, 'utf8')
  if (bytes > maxFileBytes) {
    throw new Error(`document is ${bytes} bytes; the cap is ${maxFileBytes} (config maxFileBytes)`)
  }
}

/** Bound one snippet for display: control characters stripped, length capped. */
function snippetOf(text: string, maxChars = 200): string {
  const cleaned = text.replace(/[\u0000-\u001f\u007f]/gu, ' ').replace(/\s+/gu, ' ').trim()
  return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars - 1)}…`
}

/**
 * Sanitize a document name before embedding it in the injected page: control
 * characters and newlines become spaces, citation brackets are dropped (they
 * must not be confused with the `[n]` source markers), and the result is
 * capped. Document names are user input, so this is a prompt-injection guard
 * as much as a formatting one.
 */
function sanitizeSourceName(name: string, maxChars = 120): string {
  const cleaned = stripControlChars(name)
    .replace(/[[\]]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
  if (cleaned.length === 0) return 'untitled'
  return cleaned.length <= maxChars ? cleaned : `${cleaned.slice(0, maxChars - 1)}…`
}

/** One ranked candidate for the MMR step. */
interface Candidate {
  readonly chunk: ChunkRecord
  readonly hybrid: number
}

/** Hard safety bound on the MMR candidate pool (quadratic step); the user knob is `search.mmrPoolSize`. */
const MAX_CANDIDATE_BOUND = MAX_SEARCH_MMR_POOL_SIZE

/**
 * The index runtime over one open storage domain: add/remove/list/search/
 * cite/diagnose. All record shapes are validated by the domain at the
 * durable boundary; this class never logs text or embeddings.
 */
export class LibraryStore {
  /** Serializes imports so one library's unit is never rewritten concurrently. */
  private addQueue: Promise<void> = Promise.resolve()

  private readonly documents: KvTable<string, DocumentRecord>
  private readonly chunks: KvTable<string, ChunkRecord>
  private readonly purges: KvTable<string, PurgeRecord>

  /**
   * @param domain - the opened dsh-library domain.
   * @param config - resolved plugin config.
   * @param deps - optional subprocess seam for the external embedder.
   */
  constructor(
    domain: Domain<typeof libraryDomainSpec>,
    private readonly config: ResolvedConfig,
    private readonly deps: StoreDeps,
  ) {
    this.documents = domain.table('documents')
    this.chunks = domain.table('chunks')
    this.purges = domain.table('purges')
  }

  /** Embed a text batch with the resolved embedder backend. */
  private async embed(texts: readonly string[]): Promise<number[][]> {
    return this.deps.embedder.embed(texts)
  }

  /** Stable identity of the current embedder + chunking configuration. */
  private embedderIdentity(): string {
    const embedding = this.config.embedding
    switch (embedding.provider) {
      case 'hash':
        return `hash:${embedding.dims}`
      case 'command':
        return `command:${embedding.dims}:${embedding.command ?? ''}`
      case 'ollama':
        return `ollama:${embedding.dims}:${embedding.ollamaUrl}:${embedding.ollamaModel}`
      case 'openai':
        return `openai:${embedding.dims}:${embedding.openaiBaseUrl}:${embedding.openaiModel}`
    }
  }

  /**
   * Import one document: chunk it, embed the chunks, and store the records.
   * @param library - target library name.
   * @param docName - display name.
   * @param content - full document text.
   * @param options - optional abort signal and embedding progress callback.
   * @returns the add summary.
   */
  async add(library: string, docName: string, content: string, options: LibraryAddOptions = {}): Promise<LibraryAddResult> {
    return this.enqueueMutation(() => this.addUnlocked(library, docName, content, options))
  }

  /**
   * Serialize every mutation of the index (add/remove). The storage domain
   * publishes the whole unit on each put, so concurrent writes from different
   * snapshots would otherwise lose chunks or delete records added mid-flight.
   */
  private enqueueMutation<T>(fn: () => Promise<T>): Promise<T> {
    const previous = this.addQueue
    let release!: () => void
    this.addQueue = new Promise<void>((resolve) => { release = resolve })
    return previous.then(async () => {
      try {
        return await fn()
      } finally {
        release()
      }
    })
  }

  /** The unsynchronized import body; callers go through {@link add}. */
  private async addUnlocked(library: string, docName: string, content: string, options: LibraryAddOptions): Promise<LibraryAddResult> {
    const trimmedLibrary = assertLibraryName(library)
    assertContentFits(content, this.config.maxFileBytes)
    abortIfRequested(options.signal)
    const documentId = documentIdOf(content)
    const embedderId = this.embedderIdentity()
    const existing = this.documents.get(documentKey(trimmedLibrary, documentId))
    if (
      existing !== undefined
      && existing.embedderId === embedderId
      && existing.chunkSize === this.config.chunkSize
      && existing.chunkOverlap === this.config.chunkOverlap
      && existing.chunks.every(chunkId => this.chunks.get(chunkKey(trimmedLibrary, chunkId)) !== undefined)
    ) {
      return {
        library: trimmedLibrary,
        documentId,
        name: existing.name,
        chunks: existing.chunks.length,
        chars: existing.chars,
        reused: true,
        embeddedChunks: 0,
      }
    }
    const slices = chunkText(content, this.config.chunkSize, this.config.chunkOverlap)
    // Embed in the configured batch size so callers can observe progress and
    // cancel between batches; the embedder would otherwise batch internally
    // without reporting either fact. The result is identical to one full call.
    options.onProgress?.(0, slices.length)
    const batchItems = Math.max(1, this.config.embedding.maxBatchItems)
    const embeddings: number[][] = []
    for (let index = 0; index < slices.length; index += batchItems) {
      abortIfRequested(options.signal)
      const batch = slices.slice(index, index + batchItems)
      embeddings.push(...(await this.embed(batch.map(slice => slice.text))))
      options.onProgress?.(Math.min(index + batchItems, slices.length), slices.length)
    }
    abortIfRequested(options.signal)
    const chunkIds = slices.map((_slice, index) => chunkIdOf(documentId, index))
    // Same content can be re-indexed under a different chunk window/embedder.
    // Chunk ids are <documentId>#<seq>, so a smaller new chunk set leaves the
    // old trailing chunks behind forever unless they are removed explicitly.
    // Clean them in the same re-import so stale chunks cannot poison search or
    // survive library_remove's record.chunks-based purge.
    const newChunkIds = new Set(chunkIds)
    const staleChunkKeys = existing === undefined
      ? []
      : existing.chunks
          .filter(chunkId => !newChunkIds.has(chunkId))
          .map(chunkId => chunkKey(trimmedLibrary, chunkId))
    // One batch entry for the whole chunk set: a host bulk put publishes once;
    // the 0.2.3-alpha.4 host has none, so the helper falls back to one put per
    // chunk (the pre-batch behaviour) and the single-file layout still
    // republishes the unit per put. See docs/storage-batching.md.
    await putMany(this.chunks, slices.map((slice, index): [string, ChunkRecord] => [
      chunkKey(trimmedLibrary, chunkIds[index]!),
      {
        library: trimmedLibrary,
        chunkId: chunkIds[index]!,
        documentId,
        seq: index,
        text: slice.text,
        embedding: embeddings[index]!,
      },
    ]))
    if (staleChunkKeys.length > 0) await this.chunks.deleteMany(staleChunkKeys)
    await this.documents.put(documentKey(trimmedLibrary, documentId), {
      library: trimmedLibrary,
      documentId,
      name: docName.trim() || documentId,
      contentHash: documentId,
      chunks: chunkIds,
      chars: content.length,
      createdAt: Date.now(),
      embedderId,
      embeddingDims: this.deps.embedder.dims,
      chunkSize: this.config.chunkSize,
      chunkOverlap: this.config.chunkOverlap,
    })
    return {
      library: trimmedLibrary,
      documentId,
      name: docName.trim() || documentId,
      chunks: chunkIds.length,
      chars: content.length,
      reused: false,
      embeddedChunks: slices.length,
    }
  }

  /**
   * Remove one document and verify the purge: the removed content must leave
   * no residue in the remaining chunks of the library.
   * @param library - owning library name.
   * @param documentId - stable document id.
   * @returns the removal summary plus the purge verdict.
   */
  async remove(library: string, documentId: string): Promise<LibraryRemoveResult> {
    return this.enqueueMutation(() => this.removeUnlocked(library, documentId))
  }

  /** The unsynchronized removal body; callers go through {@link remove}. */
  private async removeUnlocked(library: string, documentId: string): Promise<LibraryRemoveResult> {
    const trimmedLibrary = assertLibraryName(library)
    const record = this.documents.get(documentKey(trimmedLibrary, documentId))
    if (record === undefined) {
      throw new Error(`document ${JSON.stringify(documentId)} does not exist in library ${JSON.stringify(trimmedLibrary)}`)
    }
    const removedTexts: string[] = []
    // Include every chunk that belongs to this document, not only the ids in
    // the current record: older builds could leave trailing chunks after a
    // config-change re-import, and remove must clean those too.
    const removedKeySet = new Set<string>()
    for (const chunkId of record.chunks) removedKeySet.add(chunkKey(trimmedLibrary, chunkId))
    for (const [key, chunk] of this.chunks.entries()) {
      if (chunk.library === trimmedLibrary && chunk.documentId === documentId) removedKeySet.add(key)
    }
    const removedKeys = [...removedKeySet]
    for (const key of removedKeys) {
      const chunk = this.chunks.get(key)
      if (chunk !== undefined) removedTexts.push(chunk.text)
    }
    // One batch write slot for every chunk of the document: the domain's
    // deleteMany reaches the backend as one `deleteRecords` call (one publish
    // on the single layout) instead of N whole-unit publishes.
    await this.chunks.deleteMany(removedKeys)
    await this.documents.delete(documentKey(trimmedLibrary, documentId))
    const remaining = [...this.chunks.entries()]
      .filter(([key]) => key.startsWith(libraryKeyPrefix(trimmedLibrary)))
      .map(([, chunk]) => ({ id: chunk.chunkId, text: chunk.text }))
    const report = verifyPurge(remaining, removedTexts.join('\n'), {
      signatureLength: this.config.purge.signatureLength,
      maxProbes: this.config.purge.maxProbes,
    })
    const id = purgeId()
    await this.purges.put(id, {
      purgeId: id,
      library: trimmedLibrary,
      documentId,
      passed: report.passed,
      totalFound: report.totalFound,
      at: Date.now(),
    })
    return { library: trimmedLibrary, documentId, removedChunks: removedKeys.length, purgePassed: report.passed, purgeTotalFound: report.totalFound }
  }

  /** List documents (metadata only, never text) of one library or every library. */
  list(library?: string): LibraryListEntry[] {
    const filter = library === undefined ? undefined : assertLibraryName(library)
    const entries: LibraryListEntry[] = []
    for (const [key, record] of this.documents.entries()) {
      if (filter !== undefined && record.library !== filter) continue
      entries.push({
        library: record.library,
        documentId: record.documentId,
        name: record.name,
        chunks: record.chunks.length,
        chars: record.chars,
        createdAt: record.createdAt,
      })
      void key
    }
    return entries.sort((a, b) => a.library.localeCompare(b.library) || a.documentId.localeCompare(b.documentId))
  }

  /** Display names of some documents in one library, for citation footnotes. */
  documentNames(library: string, documentIds: Iterable<string>): Map<string, string> {
    const trimmedLibrary = assertLibraryName(library)
    const wanted = new Set(documentIds)
    const names = new Map<string, string>()
    for (const [, record] of this.documents.entries()) {
      if (record.library === trimmedLibrary && wanted.has(record.documentId)) names.set(record.documentId, record.name)
    }
    return names
  }

  /** All chunk records of one library, in document/seq order. */
  private chunksOf(library: string): ChunkRecord[] {
    const trimmedLibrary = assertLibraryName(library)
    return [...this.chunks.entries()]
      .filter(([key]) => key.startsWith(libraryKeyPrefix(trimmedLibrary)))
      .map(([, chunk]) => chunk)
      .sort((a, b) => a.documentId.localeCompare(b.documentId) || a.seq - b.seq)
  }

  /**
   * The hybrid retrieval pipeline: keyword + semantic scores, diversity
   * re-rank, relevance filter, lost-in-the-middle reorder, character budget.
   * @param library - library to search.
   * @param query - the query text.
   * @param topK - result cap (default from config).
   * @returns ranked hits.
   */
  async search(library: string, query: string, topK?: number): Promise<LibrarySearchHit[]> {
    const trimmedLibrary = assertLibraryName(library)
    const k = topK ?? this.config.search.topK
    const expansion = expandQuery(query)
    const queryEmbedding = (await this.embed([query]))[0]!
    const records = this.chunksOf(trimmedLibrary)
    const semanticScores = new Map(records.map(chunk => [chunk.chunkId, cosine(queryEmbedding, chunk.embedding)]))
    const keywordScores = new Map(records.map(chunk => [chunk.chunkId, scoreRelevance(expansion.lexicalQuery, chunk.text)]))
    const bm25Scores = new Bm25Index(records.map(chunk => ({ id: chunk.chunkId, text: chunk.text }))).score(expansion.lexicalQuery)
    let candidates: Candidate[]
    if (this.config.search.fusion === 'rrf') {
      const rankOf = (scores: ReadonlyMap<string, number>): Map<string, number> => {
        const ranked = [...scores.entries()]
          .filter(([, score]) => score > 0)
          .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
        return new Map(ranked.map(([id], index) => [id, index]))
      }
      const bm25Rank = rankOf(bm25Scores)
      const semanticRank = rankOf(semanticScores)
      const fused = new Map<string, number>()
      for (const record of records) {
        let score = 0
        const bm25Position = bm25Rank.get(record.chunkId)
        if (bm25Position !== undefined) score += 1 / (RRF_K + bm25Position)
        const semanticPosition = semanticRank.get(record.chunkId)
        if (semanticPosition !== undefined) score += 1 / (RRF_K + semanticPosition)
        fused.set(record.chunkId, score)
      }
      const max = Math.max(...fused.values(), 0)
      candidates = records.map(record => ({ chunk: record, hybrid: max === 0 ? 0 : (fused.get(record.chunkId) ?? 0) / max }))
    } else {
      candidates = records.map(chunk => {
        const semantic = semanticScores.get(chunk.chunkId) ?? 0
        const keyword = keywordScores.get(chunk.chunkId) ?? 0
        const hybrid = this.config.search.hybridWeight * semantic + (1 - this.config.search.hybridWeight) * keyword
        return { chunk, hybrid }
      })
    }
    // Relevance filter BEFORE the diversity re-rank: the re-rank must only
    // choose among candidates the threshold kept. Filtering after selection
    // let a diverse-but-below-threshold pick occupy one of the k slots with no
    // way to backfill from the next relevant candidate (`fusion: weighted`
    // recall regression tracked in issue #26).
    const relevant = candidates.filter(candidate => candidate.hybrid >= this.config.search.minRelevance)
    // Bound the MMR pool: the re-rank is quadratic in the pool while the
    // pipeline only reads the first k, so the whole library never enters it
    // (issue #26). The pool is the best candidates by hybrid score, capped by
    // the user knob and the hard safety bound.
    const poolLimit = Math.min(Math.max(1, this.config.search.mmrPoolSize), MAX_CANDIDATE_BOUND)
    const pool = relevant.length > poolLimit
      ? [...relevant]
          .sort((left, right) => right.hybrid - left.hybrid || left.chunk.chunkId.localeCompare(right.chunk.chunkId))
          .slice(0, poolLimit)
      : relevant
    const reranked = maximalMarginalRelevance(
      pool.map(candidate => ({
        id: candidate.chunk.chunkId,
        relevance: candidate.hybrid,
        chunk: candidate.chunk,
        similarityTo: other => cosine(candidate.chunk.embedding, (other as unknown as { chunk: ChunkRecord }).chunk.embedding),
      })),
      this.config.search.diversityLambda,
      Math.min(pool.length, Math.max(1, k)),
    )
    const filtered = reranked.slice(0, MAX_CANDIDATE_BOUND)
    // Cut to k BEFORE the lost-in-the-middle reorder. Reordering the whole
    // candidate set and only then walking k moved the second-best hit past the
    // budget and dropped it (issue #10); the reorder is a display concern and
    // must act on the window the user will actually see.
    const windowed = filtered.slice(0, Math.max(1, k))
    const reordered = avoidLostMiddle(
      windowed.map(entry => ({ id: entry.chunk.chunkId, score: entry.relevance })),
      this.config.search.lostMiddleHead,
      this.config.search.lostMiddleTail,
    )
    const byId = new Map(filtered.map(entry => [entry.chunk.chunkId, entry]))
    let budget = this.config.search.maxResultChars
    const hits: LibrarySearchHit[] = []
    for (const item of reordered) {
      const entry = byId.get(item.id)
      if (entry === undefined) continue
      const snippet = snippetOf(entry.chunk.text)
      budget -= snippet.length
      if (budget < 0 && hits.length > 0) break
      hits.push({
        chunkId: entry.chunk.chunkId,
        documentId: entry.chunk.documentId,
        seq: entry.chunk.seq,
        snippet,
        score: entry.relevance,
      })
      if (hits.length >= k) break
    }
    return hits
  }

  /** The citation sources for one query: the search pipeline result in order. */
  async citeCheck(library: string, query: string, answer: string): Promise<LibraryCiteReport> {
    const trimmedLibrary = assertLibraryName(library)
    const hits = await this.search(trimmedLibrary, query, 20)
    const sources: Record<string, string> = {}
    const byId = new Map<string, LibrarySearchHit>()
    hits.forEach((hit, index) => {
      sources[String(index + 1)] = this.chunks.get(chunkKey(trimmedLibrary, hit.chunkId))?.text ?? hit.snippet
      byId.set(String(index + 1), hit)
    })
    const fuzzy = validateCitations(answer, sources, this.config.citation.minScore)
    const semantic = verifyReferences(
      answer,
      hits.map((_hit, index) => ({ id: index + 1, content: sources[String(index + 1)]! })),
      { threshold: this.config.citation.minSemantic, dims: this.config.embedding.dims },
    )
    const semanticById = new Map(semantic.details.map(detail => [String(detail.refId), detail]))
    const details: LibraryCiteVerdict[] = fuzzy.results.map(match => {
      const source = byId.get(match.number)
      const semanticDetail = semanticById.get(match.number)
      const valid = match.is_valid && (semanticDetail?.status ?? 'missing') === 'valid'
      return {
        citation: `[${match.number}]`,
        sourceDocumentId: source?.documentId ?? '',
        sourceSeq: source?.seq ?? -1,
        valid,
        fuzzyScore: match.score,
        semanticSimilarity: semanticDetail?.similarity ?? 0,
        reason: source === undefined ? 'Source not found' : valid ? '' : match.reason || 'Low semantic similarity',
      }
    })
    return {
      library: trimmedLibrary,
      query,
      total: details.length,
      valid: details.filter(detail => detail.valid).length,
      details,
    }
  }

  /** Diagnose one library: chunk stats, duplicates, self-retrieval, middle penalty. */
  async diagnose(library: string): Promise<LibraryDiagnoseReport> {
    const trimmedLibrary = assertLibraryName(library)
    const records = this.chunksOf(trimmedLibrary)
    const slices: Chunk[] = records.map((chunk, index) => ({
      text: chunk.text,
      startPos: 0,
      endPos: chunk.text.length,
      index,
      overlapChars: 0,
    }))
    const histogram = chunkSizeHistogram(slices)
    const duplicateScan = findDuplicateChunks(
      slices.slice(0, this.config.diagnose.sampleCap),
      0.9,
      this.config.diagnose.maxDuplicatePairs,
    )
    const duplicatePairs = duplicateScan.pairs.length
    const probes = Math.min(5, records.length)
    let topKHit = 0
    const sampled = records.filter((_, index) => index % Math.max(1, Math.floor(records.length / probes)) === 0).slice(0, probes)
    for (const sample of sampled) {
      const hits = await this.search(trimmedLibrary, snippetOf(sample.text, 120), 3)
      if (hits.some(hit => hit.chunkId === sample.chunkId)) topKHit += 1
    }
    const ranked = records.map(chunk => ({ id: chunk.chunkId, score: scoreRelevance(trimmedLibrary, chunk.text) }))
    const bins = positionBins(ranked, this.config.diagnose.positionBins)
    return {
      library: trimmedLibrary,
      documents: this.list(trimmedLibrary).length,
      chunks: records.length,
      histogram,
      duplicatePairs,
      selfRetrieval: { probes: sampled.length, topKHit },
      middlePenalty: middlePenalty(bins),
    }
  }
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
export async function openLibraryDomain(ctx: Context): Promise<{ domain: Domain<typeof libraryDomainSpec>; migration: LibraryMigrationReport }> {
  let domain = await ctx.storageDomain.open(libraryDomainSpec)
  if (domain.global.get().migratedAt > 0) {
    return { domain, migration: { migrated: false, documents: 0, chunks: 0, purges: 0 } }
  }
  // No marker yet: read the v1 snapshot (empty on a fresh install; the v1
  // opener never materializes a file on read). Close v2 first — the facility
  // allows one open per domain name.
  await domain.close()
  const legacy = await ctx.storageDomain.open(legacyLibraryDomainSpec)
  const documents = [...legacy.table('documents').entries()]
  const chunks = [...legacy.table('chunks').entries()]
  const purges = [...legacy.table('purges').entries()]
  await legacy.close()
  domain = await ctx.storageDomain.open(libraryDomainSpec)
  if (documents.length === 0 && chunks.length === 0 && purges.length === 0) {
    await domain.global.set({ schemaVersion: libraryDomainSpec.version, migratedAt: Date.now() })
    return { domain, migration: { migrated: false, documents: 0, chunks: 0, purges: 0 } }
  }
  for (const [, record] of documents) {
    await domain.table('documents').put(documentKey(record.library, record.documentId), record)
  }
  await putMany(domain.table('chunks'), chunks.map(([, record]) => [chunkKey(record.library, record.chunkId), record] as const))
  for (const [, record] of purges) {
    await domain.table('purges').put(record.purgeId, record)
  }
  await domain.global.set({ schemaVersion: libraryDomainSpec.version, migratedAt: Date.now() })
  return { domain, migration: { migrated: true, documents: documents.length, chunks: chunks.length, purges: purges.length } }
}

/** Resolve the embedder backend at mount; a degraded Ollama falls back to hash with a logged reason. */
async function storeDepsOf(ctx: Context, config: ResolvedConfig): Promise<StoreDeps> {
  const subprocess = ctx.get('subprocess') as SubprocessRuntime | undefined
  const resolution = await resolveEmbedder(config.embedding, subprocess, process.cwd())
  if (resolution.degraded) {
    ctx.logger('dsh-library').warn(`embedder: ${resolution.reason}`)
  }
  return { embedder: resolution.embedder }
}

/** The store service shared by every tool and the command. */
interface LibraryServices {
  readonly ctx: Context
  readonly config: ResolvedConfig
  readonly store: LibraryStore
}

/** Append one audit event through the adaptive host gate; a failed append never changes the outcome. */
function audit(exec: ToolRunContext, type: typeof INJECT_EVENT | typeof PURGE_EVENT, event: LibraryInjectEvent | LibraryPurgeEvent): void {
  const session = exec.agent?.session
  if (session === undefined) return
  try {
    appendAuditEvent(session, type, event)
  } catch {
    // The tool result still logs the model-visible content.
  }
}

/**
 * Mount the plugin: open the storage domain, build the store, register the
 * tool family and the `/library` command. One effect owns the domain handle;
 * every registration is its own reversible effect.
 * @param ctx - the plugin context.
 * @param config - raw loader config; defaults applied through {@link resolveConfig}.
 */
export async function apply(ctx: Context, config: Config = {}): Promise<void> {
  const resolved = resolveConfig(config)
  const { domain, migration } = await openLibraryDomain(ctx)
  if (migration.migrated) {
    ctx.logger('dsh-library').info(`migrated the v1 index to the per-record layout: ${migration.documents} document(s), ${migration.chunks} chunk(s), ${migration.purges} purge record(s)`)
  }
  ctx.effect(() => () => domain.close(), 'dsh-library: storage domain')
  const deps = await storeDepsOf(ctx, resolved)
  // A02: the dependency resolution opens an await window. If the fiber was
  // disposed while it ran, every later `ctx.effect` would throw
  // INACTIVE_EFFECT and the tool/command registrations would be lost (and a
  // remount would re-open the domain on top of a live one). Stop here instead:
  // the domain effect above already closed the handle with the fiber.
  const fiber = (ctx as { fiber?: { isLive?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  const fiberDead = () => (typeof fiber?.isLive === 'boolean' ? !fiber.isLive : ctx.fiber.uid === null) || fiber?.signal?.aborted === true
  if (fiberDead()) return
  // Observe (never infer) whether this host stamps the `ignorable` envelope:
  // append one audit event on a throwaway session and read the record back.
  // Fail closed to 'unsupported' on any error — the probe must never make the
  // mount fail, and a wrong "supported" verdict would write unmarked events
  // into real logs.
  try {
    const sessionData = ctx.get('sessionData')
    if (sessionData === undefined) throw new Error('the sessionData service is not composed; the marker probe fails closed')
    const probeId = SessionId('dsh-library-marker-probe')
    const probeData = new ArraySessionData(
      checkSessionLog(probeId, undefined, undefined, undefined, 'snapshot'),
      sessionData,
    )
    const probeSession = Session.fromData(probeData, { mode: 'create' })
    adoptMarkerSupport(await probeMarkerSupport(() => probeSession))
  } catch {
    adoptMarkerSupport('unsupported')
  }
  if (fiberDead()) return
  const store = new LibraryStore(domain, resolved, deps)
  const services: LibraryServices = { ctx, config: resolved, store }

  // Service Provider — registers the tool family and the /library command through ctx.tools/ctx.commands effects.
  for (const tool of allTools(services)) {
    ctx.effect(() => ctx.tools.register(tool), `dsh-library: ${tool.name} tool`)
  }

  ctx.effect(() => ctx.commands.register({
    name: 'library',
    description: 'Local knowledge base: list libraries, count chunks, and check index health',
    handler: async (invocation: CommandInvocation) => {
      try {
        const argument = invocation.rawInput.trim()
        const entries = store.list(argument === '' ? undefined : argument)
        if (entries.length === 0) {
          return { kind: 'success' as const, text: argument === '' ? 'No documents indexed yet — use library_add to import md/txt/pdf/docx files.' : `Library ${JSON.stringify(argument)} has no documents.` }
        }
        const byLibrary = new Map<string, { documents: number; chunks: number; chars: number }>()
        for (const entry of entries) {
          const agg = byLibrary.get(entry.library) ?? { documents: 0, chunks: 0, chars: 0 }
          agg.documents += 1
          agg.chunks += entry.chunks
          agg.chars += entry.chars
          byLibrary.set(entry.library, agg)
        }
        const lines = [...byLibrary.entries()].map(([library, agg]) => {
          const description = resolved.libraryDescriptions[library]
          const suffix = description === undefined || description === '' ? '' : ` — ${description}`
          return `${library}${suffix}: ${agg.documents} document(s), ${agg.chunks} chunk(s), ${agg.chars} chars`
        })
        return { kind: 'success' as const, text: lines.join('\n') }
      } catch (error) {
        return { kind: 'error' as const, text: error instanceof Error ? error.message : String(error) }
      }
    },
  }), 'dsh-library: /library command')
}

/** Every tool definition, in registration order. */
export function allTools(services: LibraryServices) {
  return [
    libraryAddTool(services),
    libraryRemoveTool(services),
    libraryListTool(services),
    librarySearchTool(services),
    libraryCiteCheckTool(services),
    libraryDiagnoseTool(services),
  ]
}

// Consumer — tool execute handlers consume the filesystem seam and the LibraryStore; the command handler reads store state.
/** Host job producer face (optional service; structural for older host lines). */
interface LibraryAddJobHandle {
  append(text: string, options?: { channel?: 'stdout' | 'stderr' | 'log' }): void
  updateProgress?(line: string): void
}

interface LibraryAddJobOutcomeLike {
  status: 'completed' | 'killed' | 'failed'
  detail?: string
  result?: string
  output?: string
}

interface LibraryAddJobHooksLike {
  cancel(reason?: string): void
  done: Promise<LibraryAddJobOutcomeLike>
  readOutput?: () => string
}

interface LibraryAddJobsLike {
  start(spec: {
    kind: string
    label: string
    owner: string
    run: (handle?: LibraryAddJobHandle) => LibraryAddJobHooksLike
  }): string
}

/** Shared completion text for synchronous and background imports. */
function renderAddResultText(result: LibraryAddResult): string {
  const prefix = result.reused ? 'Reused' : 'Indexed'
  const suffix = result.reused ? ' (identical content + embedder; 0 embed calls)' : `, ${result.embeddedChunks} chunk(s) embedded`
  return `${prefix} ${JSON.stringify(result.name)} into library ${result.library}: ${result.chunks} chunk(s), ${result.chars} chars${suffix}. documentId: ${result.documentId}`
}

/** Discriminate the immediate background handle from the synchronous result. */
function isBackgroundAddResult(result: LibraryAddResult | LibraryAddBackgroundResult): result is LibraryAddBackgroundResult {
  return (result as { kind?: string }).kind === 'background'
}

/**
 * Start a host background job for one `library_add`. The job owns its abort
 * controller, reports embedding progress via the host job handle, and returns
 * the same completion text as the synchronous path. Kept structural so the
 * plugin still loads on hosts whose optional jobs service is absent.
 */
function startBackgroundAdd(
  store: LibraryStore,
  jobs: LibraryAddJobsLike,
  owner: string,
  docName: string,
  content: string,
  library: string,
  chunks: number,
): LibraryAddBackgroundResult {
  const abort = new AbortController()
  const progress: string[] = []
  const jobId = jobs.start({
    kind: 'library-add',
    label: `library_add ${library} (${chunks} chunks)`,
    owner,
    run: (handle?: LibraryAddJobHandle): LibraryAddJobHooksLike => {
      const emit = (line: string): void => {
        progress.push(line)
        handle?.append(line)
      }
      emit(`library_add ${library}: started (${chunks} chunk(s), ${content.length} chars)`)
      handle?.updateProgress?.('starting')
      const done = (async (): Promise<LibraryAddJobOutcomeLike> => {
        try {
          const result = await store.add(library, docName, content, {
            signal: abort.signal,
            onProgress: (embedded, total) => handle?.updateProgress?.(`embedded ${embedded}/${total} chunks`),
          })
          const rendered = renderAddResultText(result)
          emit(rendered)
          return {
            status: 'completed',
            detail: result.reused ? `reused ${result.chunks} chunk(s)` : `indexed ${result.chunks} chunk(s)`,
            result: rendered,
            output: rendered,
          }
        } catch (error) {
          const aborted = abort.signal.aborted
          const message = error instanceof Error ? error.message : String(error)
          emit(aborted ? `cancelled: ${message}` : `failed: ${message}`)
          return aborted
            ? { status: 'killed', detail: 'cancelled' }
            : { status: 'failed', detail: message }
        }
      })()
      // `readOutput` is the pre-0.1.7 progress cursor and `output` is the
      // pre-0.1.7 final-text field; the 0.1.7+ host uses the ring and the
      // one-shot `result`. Emitting both keeps older declared lines working.
      return {
        cancel: () => { abort.abort() },
        done,
        readOutput: () => progress.splice(0).join('\n'),
      } as LibraryAddJobHooksLike
    },
  })
  return { kind: 'background', jobId: String(jobId), library, chunks, chars: content.length }
}

/** `library_add` — import one md/txt/PDF/docx document by path into a library. */
function libraryAddTool(services: LibraryServices) {
  const { store, ctx, config } = services
  return defineTool({
    name: 'library_add',
    description:
      'Import a local markdown, plain-text, PDF, or Word .docx document into the dsh-library knowledge base: extract text where needed, chunk it, embed it, and index it under a library name. The file must be readable through the harness filesystem service and stay under the configured size cap. Extraction failures and documents with no extractable text fail the call. Small imports return the document id synchronously. Imports above config maxSyncChunks (or calls with background: true) start a host background job and return {kind: "background", jobId} immediately; follow progress with job_output (or job_list/job_kill), and the completed job result carries the document id later used by library_remove/library_list.',
    parameters: {
      path: { type: 'string' as const, description: 'Path to the .md/.txt/.pdf/.docx file (workspace-relative or absolute).', required: true as const },
      library: { type: 'string' as const, description: 'Target library name (lowercase letters, digits, hyphens).', required: true as const },
      name: { type: 'string' as const, description: 'Optional display name; defaults to the content-derived id.' },
      background: { type: 'boolean' as const, description: 'Force a host background job and return a job id immediately. Omitted: automatically backgrounded when the document exceeds config maxSyncChunks and ctx.jobs plus an agent owner are available. false: force synchronous import.' },
    },
    output: {
      schema: {
        oneOf: [
          {
            type: 'object' as const,
            properties: {
              ok: { type: 'boolean' as const, const: true },
              library: { type: 'string' as const },
              documentId: { type: 'string' as const },
              name: { type: 'string' as const },
              chunks: { type: 'integer' as const },
              chars: { type: 'integer' as const },
              reused: { type: 'boolean' as const },
              embeddedChunks: { type: 'integer' as const },
            },
            additionalProperties: false,
          },
          {
            type: 'object' as const,
            properties: {
              kind: { type: 'string' as const, const: 'background', required: true as const },
              jobId: { type: 'string' as const, required: true as const },
              library: { type: 'string' as const, required: true as const },
              chunks: { type: 'integer' as const, required: true as const },
              chars: { type: 'integer' as const, required: true as const },
            },
            additionalProperties: false,
          },
        ],
      },
      render(_args, value) {
        const result = value as LibraryAddResult | LibraryAddBackgroundResult
        if (isBackgroundAddResult(result)) {
          return [{ type: 'text' as const, text: `Started background library_add for library ${result.library}: ${result.chunks} chunk(s), ${result.chars} chars. jobId: ${result.jobId}. Follow with job_output; cancel with job_kill; the completed document id appears in the job result.` }]
        }
        return [{ type: 'text' as const, text: renderAddResultText(result) }]
      },
    },
    async execute(args, exec) {
      const parsed = args as { path: string; library: string; name?: string; background?: boolean }
      const library = assertLibraryName(parsed.library)
      const rawJobs = ctx.get('jobs')
      const jobs = rawJobs === undefined
        ? undefined
        : ( typeof (rawJobs as { start?: unknown }).start === 'function' ? rawJobs as unknown as LibraryAddJobsLike : undefined )
      const owner = exec.agent === undefined ? undefined : String(exec.agent.id)
      if (parsed.background === true) {
        if (jobs === undefined) {
          throw new Error('background mode requires the ctx.jobs service (shipped in dsh-base); rerun without background: true')
        }
        if (owner === undefined) {
          throw new Error('background mode requires an agent-owned execution; rerun without background: true')
        }
      }
      if (ctx.get('fs') === undefined) {
        throw new Error('ctx.fs is not mounted — library_add cannot read local files')
      }
      const fs = ctx.get('fs') as FileSystem
      const sessionHeader = (exec.agent?.session as unknown as { header?: { cwd?: unknown } } | undefined)?.header
      const cwd = typeof sessionHeader?.cwd === 'string' ? sessionHeader.cwd : undefined
      const target = await fs.resolve(parsed.path, { ...(cwd === undefined ? {} : { cwd }), signal: exec.signal })
      // md/txt keep the pre-0.4 readText path. PDF/docx are read as raw bytes
      // (bounded by the same maxFileBytes cap) and converted to text first.
      const format = documentFormatOf(target.displayPath)
      let content: string
      if (format === 'unsupported') {
        throw unsupportedFormatError(target.displayPath)
      } else if (format === 'text') {
        content = await fs.readText(target, exec.signal)
      } else {
        const bytes = await fs.readBytes(target, exec.signal, config.maxFileBytes)
        content = format === 'pdf' ? await extractPdfText(bytes, target.displayPath) : await extractDocxText(bytes, target.displayPath)
      }
      assertContentFits(content, config.maxFileBytes)
      const docName = parsed.name ?? parsed.path
      if (parsed.background === true && jobs !== undefined && owner !== undefined) {
        const chunks = chunkText(content, config.chunkSize, config.chunkOverlap).length
        return startBackgroundAdd(store, jobs, owner, docName, content, library, chunks)
      }
      if (parsed.background !== false && jobs !== undefined && owner !== undefined) {
        const chunks = chunkText(content, config.chunkSize, config.chunkOverlap).length
        if (chunks > config.maxSyncChunks) {
          return startBackgroundAdd(store, jobs, owner, docName, content, library, chunks)
        }
      }
      return { ok: true as const, ...(await store.add(library, docName, content, { signal: exec.signal })) }
    },
  })
}

/** `library_remove` — remove one document and verify the purge left no residue. */
function libraryRemoveTool(services: LibraryServices) {
  const { store } = services
  return defineTool({
    name: 'library_remove',
    description:
      'Remove one document from a dsh-library index and verify the purge: deterministic signatures of the removed content are probed against the remaining chunks, and residue is reported. Returns the purge verdict.',
    parameters: {
      library: { type: 'string' as const, description: 'Owning library name.', required: true as const },
      documentId: { type: 'string' as const, description: 'Document id from library_add or library_list.', required: true as const },
    },
    output: {
      schema: {
        type: 'object' as const,
        properties: {
          ok: { type: 'boolean' as const, const: true },
          library: { type: 'string' as const },
          documentId: { type: 'string' as const },
          removedChunks: { type: 'integer' as const },
          purgePassed: { type: 'boolean' as const },
          purgeTotalFound: { type: 'integer' as const },
        },
        additionalProperties: false,
      },
      render(_args, value) {
        const result = value as LibraryRemoveResult
        return [{ type: 'text' as const, text: `Removed ${result.documentId} from library ${result.library} (${result.removedChunks} chunk(s)). Purge verification: ${result.purgePassed ? 'passed — no residue' : `FAILED — ${result.purgeTotalFound} residue hit(s)`}` }]
      },
    },
    async execute(args, exec) {
      const parsed = args as { library: string; documentId: string }
      const result = await store.remove(parsed.library, parsed.documentId)
      audit(exec, 'library/purge', {
        purgeId: purgeId(),
        library: result.library,
        documentId: result.documentId,
        passed: result.purgePassed,
        totalFound: result.purgeTotalFound,
      })
      return { ok: true as const, ...result }
    },
  })
}

/** `library_list` — document metadata of one library or every library. */
function libraryListTool(services: LibraryServices) {
  const { store, config } = services
  return defineTool({
    name: 'library_list',
    description: 'List the documents indexed in one library (or every library when omitted). Without a library filter the result is grouped by library, with the configured one-line description (libraryDescriptions), document/chunk/char totals, and the per-document entries. Metadata only — document text is never returned.',
    parameters: {
      library: { type: 'string' as const, description: 'Optional library name filter.' },
    },
    output: {
      schema: {
        type: 'object' as const,
        properties: {
          ok: { type: 'boolean' as const, const: true },
          entries: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                library: { type: 'string' as const },
                documentId: { type: 'string' as const },
                name: { type: 'string' as const },
                chunks: { type: 'integer' as const },
                chars: { type: 'integer' as const },
                createdAt: { type: 'integer' as const },
              },
              additionalProperties: false,
            },
          },
          groups: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                library: { type: 'string' as const },
                description: { type: 'string' as const },
                documents: { type: 'integer' as const },
                chunks: { type: 'integer' as const },
                chars: { type: 'integer' as const },
              },
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
      render(_args, value) {
        const { entries, groups } = value as { entries: LibraryListEntry[]; groups: LibraryListGroup[] }
        if (entries.length === 0) return [{ type: 'text' as const, text: 'No documents match.' }]
        const lines: string[] = []
        for (const group of groups) {
          const description = group.description === '' ? '' : ` — ${group.description}`
          lines.push(`${group.library}${description}: ${group.documents} document(s), ${group.chunks} chunk(s), ${group.chars} chars`)
          // A single-library listing keeps its document rows visible; the
          // all-library view only needs the catalogue lines to choose a library.
          if (groups.length === 1) {
            for (const entry of entries) {
              lines.push(`  ${entry.documentId} ${JSON.stringify(entry.name)} — ${entry.chunks} chunk(s)`)
            }
          }
        }
        return [{ type: 'text' as const, text: lines.join('\n') }]
      },
    },
    async execute(args) {
      const parsed = args as { library?: string }
      const entries = store.list(parsed.library)
      const byLibrary = new Map<string, { library: string; description: string; documents: number; chunks: number; chars: number }>()
      for (const entry of entries) {
        const group = byLibrary.get(entry.library) ?? {
          library: entry.library,
          description: config.libraryDescriptions[entry.library] ?? '',
          documents: 0,
          chunks: 0,
          chars: 0,
        }
        group.documents += 1
        group.chunks += entry.chunks
        group.chars += entry.chars
        byLibrary.set(entry.library, group)
      }
      const groups = [...byLibrary.values()].sort((left, right) => left.library.localeCompare(right.library))
      return { ok: true as const, entries, groups }
    },
  })
}

/** `library_search` — the hybrid retrieval pipeline with optional injection. */
function librarySearchTool(services: LibraryServices) {
  const { config, store } = services
  return defineTool({
    name: 'library_search',
    description:
      'Search a dsh-library index: hybrid semantic+keyword ranking, diversity re-rank, relevance filter, and lost-in-the-middle avoidance. Each hit carries a source marker ([1]...[n] over the result page). With inject: true the result page is injected into the calling agent (config injection.enabled) and logged as a library/inject session event.',
    parameters: {
      query: { type: 'string' as const, description: 'The search query.', required: true as const },
      library: { type: 'string' as const, description: 'Library to search.', required: true as const },
      topK: { type: 'integer' as const, description: 'Result cap; defaults to the configured search.topK.' },
      inject: { type: 'boolean' as const, description: 'Inject the result page into the calling agent (default false).' },
      citeHint: { type: 'boolean' as const, description: 'When injecting, add a citable source line per result (document name, chunk position, stable id) and a trailing "keep [n] citations" hint appended after truncation. Does not change the returned result shape.' },
    },
    output: {
      schema: {
        type: 'object' as const,
        properties: {
          ok: { type: 'boolean' as const, const: true },
          library: { type: 'string' as const },
          query: { type: 'string' as const },
          expanded: { type: 'array' as const, items: { type: 'string' as const } },
          results: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                chunkId: { type: 'string' as const },
                documentId: { type: 'string' as const },
                seq: { type: 'integer' as const },
                snippet: { type: 'string' as const },
                score: { type: 'number' as const },
              },
              additionalProperties: false,
            },
          },
          injected: { type: 'boolean' as const },
        },
        additionalProperties: false,
      },
      render(_args, value) {
        const result = value as LibrarySearchResult
        const lines = [`Library ${result.library}: ${result.results.length} result(s) for ${JSON.stringify(result.query)}`]
        result.results.forEach((hit, index) => {
          lines.push(`[${index + 1}] ${hit.snippet}`)
        })
        return [{ type: 'text' as const, text: lines.join('\n') }]
      },
    },
    async execute(args, exec) {
      const parsed = args as { query: string; library: string; topK?: number; inject?: boolean; citeHint?: boolean }
      const hits = await store.search(parsed.library, parsed.query, parsed.topK)
      const expanded = [...expandQuery(parsed.query).translations]
      const wantInject = parsed.inject === true && config.injection.enabled
      let injected = false
      let page = ''
      if (wantInject && hits.length > 0 && exec.agent !== undefined) {
        const id = injectId()
        const citeHint = parsed.citeHint === true
        const names = citeHint ? store.documentNames(parsed.library, hits.map(hit => hit.documentId)) : new Map<string, string>()
        page = hits.map((hit, index) => {
          const line = `[${index + 1}] ${hit.snippet}`
          if (!citeHint) return line
          const source = sanitizeSourceName(names.get(hit.documentId) ?? hit.documentId)
          return `${line}\n    来源：${source} · chunk ${hit.seq} · id ${hit.documentId}#${hit.seq}`
        }).join('\n\n')
        if (page.length > config.injection.maxChars) {
          page = `${page.slice(0, config.injection.maxChars - 1)}…`
        }
        // The hint MUST be appended after the maxChars truncation: it is the
        // part the model needs to keep the markers, so it may exceed the
        // snippet budget by design.
        if (citeHint) {
          page += `\n\n引用本文时保留 [n] 标记：每条 [n] 指向上面第 n 条结果（来源与 chunk 位置已标注）；可用 library_cite_check 反查。`
        }
        const message: UserMessage = {
          id: MessageId(`library-inject-${id}`),
          role: 'user',
          content: [{ type: 'text', text: `Library results for ${JSON.stringify(parsed.query)} (library ${parsed.library}, injectId ${id}):\n\n${page}` }],
          source: { kind: 'dsh-library' },
        }
        exec.agent.inject(message)
        audit(exec, 'library/inject', {
          injectId: id,
          library: parsed.library,
          query: parsed.query,
          chunks: hits.map(hit => hit.chunkId),
          chars: page.length,
        })
        injected = true
      }
      return { ok: true as const, library: parsed.library, query: parsed.query, expanded, results: hits, injected }
    },
  })
}

/** `library_cite_check` — verify `[n]` citations against the search result page. */
function libraryCiteCheckTool(services: LibraryServices) {
  const { store } = services
  return defineTool({
    name: 'library_cite_check',
    description:
      'Verify the [n] citations in an answer against the library: the sources are the search result page for the given query (the same pipeline library_search runs), and each citation is checked with a fuzzy token match AND a semantic similarity against its chunk. Returns one verdict per citation.',
    parameters: {
      library: { type: 'string' as const, description: 'Library the citations should point into.', required: true as const },
      query: { type: 'string' as const, description: 'The query whose result page the answer cites.', required: true as const },
      answer: { type: 'string' as const, description: 'The answer text containing [n] citation markers.', required: true as const },
    },
    output: {
      schema: {
        type: 'object' as const,
        properties: {
          ok: { type: 'boolean' as const, const: true },
          library: { type: 'string' as const },
          query: { type: 'string' as const },
          total: { type: 'integer' as const },
          valid: { type: 'integer' as const },
          details: {
            type: 'array' as const,
            items: {
              type: 'object' as const,
              properties: {
                citation: { type: 'string' as const },
                sourceDocumentId: { type: 'string' as const },
                sourceSeq: { type: 'integer' as const },
                valid: { type: 'boolean' as const },
                fuzzyScore: { type: 'integer' as const },
                semanticSimilarity: { type: 'number' as const },
                reason: { type: 'string' as const },
              },
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
      render(_args, value) {
        const report = value as LibraryCiteReport
        const lines = [`Citation check: ${report.valid}/${report.total} valid (query ${JSON.stringify(report.query)})`]
        for (const detail of report.details) {
          lines.push(`${detail.citation} ${detail.valid ? 'valid' : 'INVALID'} — fuzzy ${detail.fuzzyScore}, semantic ${detail.semanticSimilarity}${detail.reason === '' ? '' : ` (${detail.reason})`}`)
        }
        return [{ type: 'text' as const, text: lines.join('\n') }]
      },
    },
    async execute(args) {
      const parsed = args as { library: string; query: string; answer: string }
      return { ok: true as const, ...(await store.citeCheck(parsed.library, parsed.query, parsed.answer)) }
    },
  })
}

/** `library_diagnose` — chunk/duplicate/self-retrieval/middle-penalty report. */
function libraryDiagnoseTool(services: LibraryServices) {
  const { store } = services
  return defineTool({
    name: 'library_diagnose',
    description:
      'Diagnose one library: chunk-size histogram, near-duplicate chunk pairs, a self-retrieval probe (sampled chunks searched with their own text), and the lost-in-the-middle penalty over the ranked chunk list.',
    parameters: {
      library: { type: 'string' as const, description: 'Library to diagnose.', required: true as const },
    },
    output: {
      schema: {
        type: 'object' as const,
        properties: {
          ok: { type: 'boolean' as const, const: true },
          library: { type: 'string' as const },
          documents: { type: 'integer' as const },
          chunks: { type: 'integer' as const },
          histogram: {
            type: 'object' as const,
            properties: {
              buckets: {
                type: 'array' as const,
                items: {
                  type: 'object' as const,
                  properties: {
                    label: { type: 'string' as const },
                    min: { type: 'integer' as const },
                    max: { oneOf: [{ type: 'integer' as const }, { type: 'null' as const }] as const },
                    count: { type: 'integer' as const },
                  },
                  additionalProperties: false,
                },
              },
              minChars: { type: 'integer' as const },
              maxChars: { type: 'integer' as const },
              meanChars: { type: 'number' as const },
              totalChars: { type: 'integer' as const },
            },
            additionalProperties: false,
          },
          duplicatePairs: { type: 'integer' as const },
          selfRetrieval: {
            type: 'object' as const,
            properties: {
              probes: { type: 'integer' as const },
              topKHit: { type: 'integer' as const },
            },
            additionalProperties: false,
          },
          middlePenalty: { type: 'number' as const },
        },
        additionalProperties: false,
      },
      render(_args, value) {
        const report = value as LibraryDiagnoseReport
        return [{ type: 'text' as const, text: `Library ${report.library}: ${report.documents} document(s), ${report.chunks} chunk(s), mean chunk ${Math.round(report.histogram.meanChars)} chars, ${report.duplicatePairs} duplicate pair(s), self-retrieval ${report.selfRetrieval.topKHit}/${report.selfRetrieval.probes}, middle penalty ${report.middlePenalty.toFixed(2)}.` }]
      },
    },
    async execute(args) {
      const parsed = args as { library: string }
      const report = await store.diagnose(parsed.library)
      return {
        ok: true as const,
        library: report.library,
        documents: report.documents,
        chunks: report.chunks,
        histogram: { ...report.histogram, buckets: [...report.histogram.buckets] },
        duplicatePairs: report.duplicatePairs,
        selfRetrieval: report.selfRetrieval,
        middlePenalty: report.middlePenalty,
      }
    },
  })
}
