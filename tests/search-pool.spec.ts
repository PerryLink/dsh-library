/**
 * Issue #26: the MMR step must run on a bounded candidate pool and the
 * relevance filter must run BEFORE the diversity re-rank (the `fusion:
 * weighted` recall regression: a diverse below-threshold pick used to occupy
 * a result slot with no backfill).
 * @module dsh-library/test/search-pool.spec
 */

import { describe, expect, it } from 'vitest'
import type { Domain, KvTable } from '@deepseek-ai/dsh-storage-domain'
import { LibraryStore, libraryDomainSpec } from '../src/index.ts'
import { resolveConfig } from '../src/config.ts'
import type { Embedder } from '../src/embedding.ts'
import type { SearchConfig } from '../src/config.ts'

/** Minimal read-only in-memory table (search never writes). */
class MemoryTable<K extends string, V> implements KvTable<K, V> {
  constructor(private readonly records: Map<K, V>) {}
  get size(): number { return this.records.size }
  get(key: K): V | undefined { return this.records.get(key) }
  entries(): IterableIterator<[K, V]> { return [...this.records.entries()][Symbol.iterator]() }
  keys(): IterableIterator<K> { return [...this.records.keys()][Symbol.iterator]() }
  async put(key: K, value: V): Promise<void> { this.records.set(key, value) }
  async delete(key: K): Promise<boolean> { return this.records.delete(key) }
  async deleteMany(keys: readonly K[]): Promise<number> { let removed = 0; for (const key of keys) if (this.records.delete(key)) removed += 1; return removed }
  async update(key: K, fn: (current: V) => V): Promise<V> { const next = fn(this.records.get(key) as V); this.records.set(key, next); return next }
}

const DIMS = 8
const QUERY_VECTOR = [1, 0, 0, 0, 0, 0, 0, 0]
const ORTHOGONAL_VECTOR = [0, 1, 0, 0, 0, 0, 0, 0]

/** Embedder stub: the query is fixed; chunk embeddings are set directly. */
function fixedEmbedder(dims = DIMS): Embedder {
  return { name: 'hash', dims, embed: async texts => texts.map(() => [...QUERY_VECTOR]) }
}

interface StoreFixture {
  readonly store: LibraryStore
  readonly chunks: Map<string, unknown>
}

function fixture(chunks: Array<{ id: string; text: string; embedding: number[] }>, search: SearchConfig = {}): StoreFixture {
  const records = new Map<string, unknown>()
  for (const chunk of chunks) {
    records.set(`lib_${chunk.id.replace('#', '-')}`, {
      library: 'lib',
      chunkId: chunk.id,
      documentId: chunk.id.split('#')[0]!,
      seq: Number(chunk.id.split('#')[1] ?? 0),
      text: chunk.text,
      embedding: chunk.embedding,
    })
  }
  const empty = new Map<string, unknown>()
  const domain = {
    name: 'dsh_library',
    global: undefined as never,
    table: (name: string) => new MemoryTable(name === 'chunks' ? records : empty),
    close: async () => undefined,
  } as unknown as Domain<typeof libraryDomainSpec>
  const config = resolveConfig({
    chunkSize: 40,
    chunkOverlap: 1,
    embedding: { dims: DIMS },
    search: { fusion: 'weighted', hybridWeight: 0.5, diversityLambda: 0.5, minRelevance: 0.3, topK: 2, ...search },
  })
  return { store: new LibraryStore(domain, config, { embedder: fixedEmbedder() }), chunks: records }
}

describe('MMR candidate pool (#26)', () => {
  it('filters by relevance BEFORE the diversity re-rank so a below-threshold diverse pick cannot take a slot', async () => {
    // c1 is the best hit; c2 is a semantic duplicate of c1 with relevance 0.5;
    // c3 is diverse but completely irrelevant (hybrid 0, below minRelevance).
    // The old order re-ranked all three, selected c3 second (diversity wins
    // over c2's similarity penalty) and then dropped it — returning 1 hit.
    const { store } = fixture([
      { id: 'c1#0', text: 'peridynamics damage', embedding: QUERY_VECTOR },
      { id: 'c2#0', text: 'unrelated words entirely', embedding: QUERY_VECTOR },
      { id: 'c3#0', text: 'unrelated words entirely', embedding: ORTHOGONAL_VECTOR },
    ])
    const hits = await store.search('lib', 'peridynamics damage', 2)
    expect(hits).toHaveLength(2)
    expect(hits.map(hit => hit.chunkId).sort()).toEqual(['c1#0', 'c2#0'])
    for (const hit of hits) expect(hit.score).toBeGreaterThanOrEqual(0.3)
  })

  it('caps the MMR pool at search.mmrPoolSize (selection cannot exceed the pool)', async () => {
    const chunks = Array.from({ length: 40 }, (_, index) => ({
      id: `p${index}#0`,
      text: index === 0 ? 'peridynamics damage' : 'filler text number ' + String(index),
      embedding: index === 0 ? QUERY_VECTOR : ORTHOGONAL_VECTOR,
    }))
    // lambda 1 = pure relevance order: with a pool of 3 only 3 can be selected.
    const { store } = fixture(chunks, { mmrPoolSize: 3, minRelevance: 0, diversityLambda: 1, topK: 8 })
    const hits = await store.search('lib', 'peridynamics damage', 8)
    expect(hits).toHaveLength(3)
  })

  it('validates search.mmrPoolSize through resolveConfig', () => {
    expect(resolveConfig({}).search.mmrPoolSize).toBe(96)
    expect(() => resolveConfig({ search: { mmrPoolSize: 0 } })).toThrowError(/mmrPoolSize/u)
    expect(() => resolveConfig({ search: { mmrPoolSize: 501 } })).toThrowError(/mmrPoolSize/u)
  })
})

describe('libraryDescriptions config (#25)', () => {
  it('normalizes one-line descriptions and rejects non-library keys', () => {
    const resolved = resolveConfig({ libraryDescriptions: { docs: '  reading\nnotes  ' } })
    expect(resolved.libraryDescriptions).toEqual({ docs: 'reading notes' })
    expect(() => resolveConfig({ libraryDescriptions: { 'Bad Key': 'x' } })).toThrowError(/libraryDescriptions/u)
  })
})
