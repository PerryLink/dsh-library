/**
 * Write-amplification regression for the 2026-12-09 audit: an N-chunk import
 * must reach the storage domain through the batch entry (ONE write when the
 * host table offers a bulk put), and `remove` must delete every chunk of a
 * document in ONE `deleteMany` write slot instead of one whole-unit publish
 * per chunk. The counters sit on a fake `Domain`, so the assertions read the
 * exact number of table writes the store issues — independent of backend
 * rename/fsync details.
 * @module dsh-library/test/write-batching
 */

import { describe, expect, it } from 'vitest'
import type { Domain, KvTable } from '@deepseek-ai/dsh-storage-domain'
import { LibraryStore, libraryDomainSpec } from '../src/index.ts'
import { putMany } from '../src/batch.ts'
import { resolveConfig } from '../src/config.ts'
import { HashEmbedder } from '../src/embedding.ts'
import { documentIdOf } from '../src/ids.ts'

/** Minimal table that counts every write call the store makes. */
class CountingTable<K extends string, V> implements KvTable<K, V> {
  readonly records = new Map<K, V>()
  putCalls = 0
  deleteCalls = 0
  deleteManyCalls = 0
  readonly deleteBatchSizes: number[] = []
  putManyCalls = 0
  readonly putManyBatchSizes: number[] = []

  /**
   * Host-level bulk put: only `withBulkPut` assigns it. The installed
   * `@deepseek-ai/dsh-storage-domain` 0.2.3-alpha.4 table has no such member,
   * so an untouched table exercises the documented sequential fallback.
   */
  putMany?(entries: readonly (readonly [K, V])[]): Promise<void>

  get size(): number {
    return this.records.size
  }

  get(key: K): V | undefined {
    return this.records.get(key)
  }

  entries(): IterableIterator<[K, V]> {
    return [...this.records.entries()][Symbol.iterator]()
  }

  keys(): IterableIterator<K> {
    return [...this.records.keys()][Symbol.iterator]()
  }

  async put(key: K, value: V): Promise<void> {
    this.putCalls += 1
    this.records.set(key, value)
  }

  async delete(key: K): Promise<boolean> {
    this.deleteCalls += 1
    return this.records.delete(key)
  }

  async deleteMany(keys: readonly K[]): Promise<number> {
    this.deleteManyCalls += 1
    this.deleteBatchSizes.push(keys.length)
    let removed = 0
    for (const key of new Set(keys)) {
      if (this.records.delete(key)) removed += 1
    }
    return removed
  }

  async update(key: K, fn: (current: V) => V): Promise<V> {
    const current = this.records.get(key)
    if (current === undefined) throw new Error(`missing key ${key}`)
    const next = fn(current)
    this.records.set(key, next)
    return next
  }
}

/** Give one fake table the forward-compatible bulk put capability. */
function withBulkPut<K extends string, V>(table: CountingTable<K, V>): CountingTable<K, V> {
  table.putMany = async (entries) => {
    table.putManyCalls += 1
    table.putManyBatchSizes.push(entries.length)
    for (const [key, value] of entries) table.records.set(key, value)
  }
  return table
}

interface FakeDomain {
  readonly documents: CountingTable<string, unknown>
  readonly chunks: CountingTable<string, unknown>
  readonly purges: CountingTable<string, unknown>
  readonly domain: Domain<typeof libraryDomainSpec>
}

/** Fake domain with three counting tables (record values are opaque here). */
function fakeDomain(options: { bulkPut?: boolean } = {}): FakeDomain {
  const documents = new CountingTable<string, unknown>()
  const chunks = new CountingTable<string, unknown>()
  const purges = new CountingTable<string, unknown>()
  if (options.bulkPut === true) {
    withBulkPut(documents)
    withBulkPut(chunks)
    withBulkPut(purges)
  }
  const tables: Record<string, CountingTable<string, unknown>> = { documents, chunks, purges }
  const domain = {
    name: 'dsh_library',
    global: undefined as never,
    table: (name: string) => tables[name]!,
    close: async () => undefined,
  } as unknown as Domain<typeof libraryDomainSpec>
  return { documents, chunks, purges, domain }
}

/** The store under test: hash embedder, tiny chunk window (4 chunks per fixture). */
function storeOver(domain: Domain<typeof libraryDomainSpec>): LibraryStore {
  const config = resolveConfig({ chunkSize: 40, chunkOverlap: 1 })
  return new LibraryStore(domain, config, { embedder: new HashEmbedder(config.embedding.dims) })
}

/** 160 chars at chunkSize 40 / overlap 1 (39-char step) = exactly 5 chunks. */
const CONTENT = 'x'.repeat(160)

describe('batched index writes', () => {
  it('writes an N-chunk add through ONE host bulk put when the table offers one', async () => {
    const small = fakeDomain({ bulkPut: true })
    const smallAdd = await storeOver(small.domain).add('docs', 'small', CONTENT)
    expect(smallAdd.chunks).toBe(5)
    expect(small.chunks.putManyCalls).toBe(1)
    expect(small.chunks.putManyBatchSizes).toEqual([smallAdd.chunks])
    expect(small.chunks.putCalls).toBe(0)
    expect(small.documents.putCalls).toBe(1)

    // The chunk write count is independent of N: 11 chunks, still ONE call.
    const big = fakeDomain({ bulkPut: true })
    const bigAdd = await storeOver(big.domain).add('docs', 'big', 'y'.repeat(400))
    expect(bigAdd.chunks).toBe(11)
    expect(big.chunks.putManyCalls).toBe(1)
    expect(big.chunks.putManyBatchSizes).toEqual([bigAdd.chunks])
    expect(big.chunks.putCalls).toBe(0)
  })

  it('falls back to one put per chunk only when the host table has no bulk put', async () => {
    const fake = fakeDomain()
    const added = await storeOver(fake.domain).add('docs', 'doc', CONTENT)
    expect(fake.chunks.putManyCalls).toBe(0)
    expect(fake.chunks.putCalls).toBe(added.chunks)
    expect(fake.documents.putCalls).toBe(1)
  })

  it('removes every chunk of a document in ONE deleteMany write slot', async () => {
    const fake = fakeDomain()
    const store = storeOver(fake.domain)
    const added = await store.add('docs', 'doc', CONTENT)
    fake.chunks.putCalls = 0
    fake.documents.putCalls = 0

    const removed = await store.remove('docs', added.documentId)
    expect(removed.removedChunks).toBe(added.chunks)
    expect(fake.chunks.deleteManyCalls).toBe(1)
    expect(fake.chunks.deleteBatchSizes).toEqual([added.chunks])
    expect(fake.chunks.deleteCalls).toBe(0)
    expect(fake.chunks.size).toBe(0)
    expect(fake.documents.deleteCalls).toBe(1)
    expect(fake.purges.putCalls).toBe(1)
  })

  it('re-importing same content with a larger chunk window deletes stale trailing chunks', async () => {
    const fake = fakeDomain()
    const smallConfig = resolveConfig({ chunkSize: 40, chunkOverlap: 1 })
    const largeConfig = resolveConfig({ chunkSize: 100, chunkOverlap: 1 })
    const small = new LibraryStore(fake.domain, smallConfig, { embedder: new HashEmbedder(smallConfig.embedding.dims) })
    const large = new LibraryStore(fake.domain, largeConfig, { embedder: new HashEmbedder(largeConfig.embedding.dims) })

    const first = await small.add('docs', 'doc', CONTENT)
    expect(first.chunks).toBe(5)
    const second = await large.add('docs', 'doc', CONTENT)
    expect(second.reused).toBe(false)
    expect(second.chunks).toBeLessThan(first.chunks)
    expect(fake.chunks.size).toBe(second.chunks)
    await expect(large.search('docs', 'x')).resolves.toBeDefined()
    expect(await large.remove('docs', second.documentId)).toMatchObject({ removedChunks: second.chunks, purgePassed: true })
    expect(fake.chunks.size).toBe(0)
  })

  it('serializes remove behind an in-flight add of the same content', async () => {
    const fake = fakeDomain()
    const config = resolveConfig({ chunkSize: 40, chunkOverlap: 1 })
    const real = new HashEmbedder(config.embedding.dims)
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const embedder = {
      embed: async (texts: string[]) => {
        await gate
        return real.embed(texts)
      },
    } as unknown as HashEmbedder
    const store = new LibraryStore(fake.domain, config, { embedder })
    const adding = store.add('docs', 'doc', CONTENT)
    const removing = store.remove('docs', documentIdOf(CONTENT))
    release()
    await adding
    const removed = await removing
    expect(removed.removedChunks).toBe(5)
    expect(fake.chunks.size).toBe(0)
  })
})

describe('putMany batch entry', () => {
  it('preserves write order and reports the sequential fallback', async () => {
    const table = new CountingTable<string, string>()
    const mode = await putMany(table, [['b', '2'], ['a', '1']])
    expect(mode).toBe('sequential')
    expect(table.putCalls).toBe(2)
    expect([...table.keys()]).toEqual(['b', 'a'])
    expect([...table.entries()]).toEqual([['b', '2'], ['a', '1']])
  })

  it('never touches the medium for an empty batch', async () => {
    const table = new CountingTable<string, string>()
    await expect(putMany(table, [])).resolves.toBe('empty')
    expect(table.putCalls + table.putManyCalls).toBe(0)
  })
})
