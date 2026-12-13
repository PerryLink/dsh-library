/**
 * The v1 → v2 storage migration (issue #27): the legacy `single`-layout
 * `dsh_library.json` is copied into the `per-record` v2 tree under path-safe
 * keys, the legacy file is left untouched as the rollback copy, and an
 * interrupted migration is idempotently resumed on the next mount.
 * @module dsh-library/test/storage-migration.spec
 */

import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { HashEmbedder } from '../src/embedding.ts'
import { chunkIdOf, documentIdOf } from '../src/ids.ts'
import { callTool, mountHarness, unmountHarness } from './harness.ts'

const DIMS = 256

interface LegacySeed {
  readonly library: string
  readonly name: string
  readonly texts: readonly string[]
}

/** Write a byte-compatible v1 single-document index into the sandbox root. */
async function seedLegacyIndex(sandbox: string, seed: LegacySeed): Promise<{ documentId: string; contentBytes: Buffer }> {
  const embedder = new HashEmbedder(DIMS)
  const vectors = await embedder.embed(seed.texts)
  const content = seed.texts.join('\n')
  const documentId = documentIdOf(content)
  const chunks: Record<string, unknown> = {}
  seed.texts.forEach((text, seq) => {
    const chunkId = chunkIdOf(documentId, seq)
    chunks[`${seed.library}:${chunkId}`] = {
      library: seed.library,
      chunkId,
      documentId,
      seq,
      text,
      embedding: vectors[seq],
    }
  })
  const legacy = {
    unit: { name: 'dsh_library', version: 1 },
    global: null,
    tables: {
      documents: {
        [`${seed.library}:${documentId}`]: {
          library: seed.library,
          documentId,
          name: seed.name,
          contentHash: documentId,
          chunks: seed.texts.map((_text, seq) => chunkIdOf(documentId, seq)),
          chars: content.length,
          createdAt: 1,
          embedderId: `hash:${DIMS}`,
          chunkSize: 900,
          chunkOverlap: 120,
        },
      },
      chunks,
      purges: {
        'purge-legacy': { purgeId: 'purge-legacy', library: seed.library, documentId, passed: true, totalFound: 0, at: 1 },
      },
    },
  }
  const file = path.join(sandbox, 'dsh_library.json')
  const contentBytes = Buffer.from(`${JSON.stringify(legacy, null, 2)}\n`, 'utf8')
  writeFileSync(file, contentBytes)
  return { documentId, contentBytes }
}

function chunkFiles(sandbox: string): string[] {
  return readdirSync(path.join(sandbox, 'dsh_library', 'chunks')).sort()
}

describe('v1 → v2 index migration', () => {
  it('copies a legacy single-file index into the per-record tree and leaves the legacy file untouched', async () => {
    const sandbox = mkdtempSync(path.join(tmpdir(), 'dsh-library-migration-'))
    const { documentId, contentBytes } = await seedLegacyIndex(sandbox, {
      library: 'legacy',
      name: 'Legacy notes',
      texts: ['Peridynamics damage evolves with loading cycles.', 'Fatigue life prediction uses the same bond model.'],
    })
    const harness = await mountHarness({ libraryDescriptions: { legacy: 'old notes' } }, sandbox)
    try {
      const listed = await callTool(harness, 'library_list', { library: 'legacy' })
      expect(listed.isError).toBe(false)
      if (listed.isError) throw new Error(listed.error.message)
      const value = listed.value as { entries: Array<{ documentId: string; name: string }> }
      expect(value.entries).toHaveLength(1)
      expect(value.entries[0]?.documentId).toBe(documentId)
      expect(value.entries[0]?.name).toBe('Legacy notes')

      const files = chunkFiles(sandbox)
      expect(files).toHaveLength(2)
      for (const file of files) expect(file).toMatch(/^[a-z0-9_-]+\.json$/u)
      const record = JSON.parse(readFileSync(path.join(sandbox, 'dsh_library', 'chunks', files[0]!), 'utf8')) as { version: number; record: { chunkId: string } }
      expect(record.version).toBe(2)
      expect(record.record.chunkId).toMatch(/#\d+$/u)
      const marker = JSON.parse(readFileSync(path.join(sandbox, 'dsh_library', 'global.json'), 'utf8')) as { record: { migratedAt: number; schemaVersion: number } }
      expect(marker.record.schemaVersion).toBe(2)
      expect(marker.record.migratedAt).toBeGreaterThan(0)

      // Search sees the migrated records through the normal pipeline.
      const searched = await callTool(harness, 'library_search', { library: 'legacy', query: 'peridynamics damage', topK: 2 })
      expect(searched.isError).toBe(false)
      expect((searched.value as { results: unknown[] }).results.length).toBeGreaterThan(0)

      // The rollback copy is byte-identical.
      expect(readFileSync(path.join(sandbox, 'dsh_library.json')).equals(contentBytes)).toBe(true)

      // #27 core assertion: an add now writes only its own chunk records —
      // the legacy whole-file document is never republished.
      const newFile = path.join(sandbox, 'new.txt')
      writeFileSync(newFile, 'Fatigue life prediction with a new document. '.repeat(80), 'utf8')
      const added = await callTool(harness, 'library_add', { path: newFile, library: 'legacy', name: 'New doc' })
      expect(added.isError).toBe(false)
      if (added.isError) throw new Error(added.error.message)
      const addedChunks = (added.value as { chunks: number }).chunks
      expect(addedChunks).toBeGreaterThan(0)
      expect(chunkFiles(sandbox)).toHaveLength(files.length + addedChunks)
      expect(readFileSync(path.join(sandbox, 'dsh_library.json')).equals(contentBytes)).toBe(true)

      // A fresh mount (the marker is present) does not re-run the migration.
      const remounted = await mountHarness({}, sandbox)
      try {
        const relisted = await callTool(remounted, 'library_list', { library: 'legacy' })
        expect(relisted.isError).toBe(false)
        if (relisted.isError) throw new Error(relisted.error.message)
        expect((relisted.value as { entries: unknown[] }).entries).toHaveLength(2)
        expect(chunkFiles(sandbox)).toHaveLength(files.length + addedChunks)
        expect(readFileSync(path.join(sandbox, 'dsh_library.json')).equals(contentBytes)).toBe(true)
      } finally {
        await unmountHarness(remounted)
      }
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)

  it('resumes an interrupted migration (partial v2 tree, no marker) without duplicating records', async () => {
    const sandbox = mkdtempSync(path.join(tmpdir(), 'dsh-library-migration-interrupted-'))
    const { documentId } = await seedLegacyIndex(sandbox, {
      library: 'legacy',
      name: 'Interrupted notes',
      texts: ['First chunk about damage.', 'Second chunk about fatigue life.'],
    })
    // Simulate the crash window: one chunk record already copied under its
    // v2 key and stamped version 2, but the completion marker was never set.
    const chunksDir = path.join(sandbox, 'dsh_library', 'chunks')
    mkdirSync(chunksDir, { recursive: true })
    const embedder = new HashEmbedder(DIMS)
    const [vector] = await embedder.embed(['First chunk about damage.'])
    const partialKey = `legacy_${documentId}-0`
    writeFileSync(path.join(chunksDir, `${partialKey}.json`), `${JSON.stringify({ version: 2, record: {
      library: 'legacy',
      chunkId: `${documentId}#0`,
      documentId,
      seq: 0,
      text: 'First chunk about damage.',
      embedding: vector,
    } })}\n`, 'utf8')

    const harness = await mountHarness({}, sandbox)
    try {
      const listed = await callTool(harness, 'library_list', { library: 'legacy' })
      expect(listed.isError).toBe(false)
      if (listed.isError) throw new Error(listed.error.message)
      expect((listed.value as { entries: unknown[] }).entries).toHaveLength(1)
      expect(chunkFiles(sandbox)).toEqual([`legacy_${documentId}-0.json`, `legacy_${documentId}-1.json`])
      expect(chunkFiles(sandbox)).toHaveLength(2)
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)
})

describe('per-record concurrent adds', () => {
  it('serializes two concurrent adds without losing or duplicating records', async () => {
    const sandbox = mkdtempSync(path.join(tmpdir(), 'dsh-library-concurrent-'))
    const harness = await mountHarness({}, sandbox)
    try {
      const first = path.join(sandbox, 'a.txt')
      const second = path.join(sandbox, 'b.txt')
      writeFileSync(first, 'Alpha document about peridynamics damage. '.repeat(40), 'utf8')
      writeFileSync(second, 'Beta document about fatigue life prediction. '.repeat(40), 'utf8')
      const [addedFirst, addedSecond] = await Promise.all([
        callTool(harness, 'library_add', { path: first, library: 'docs', name: 'Alpha' }),
        callTool(harness, 'library_add', { path: second, library: 'docs', name: 'Beta' }),
      ])
      expect(addedFirst.isError).toBe(false)
      expect(addedSecond.isError).toBe(false)
      if (addedFirst.isError) throw new Error(addedFirst.error.message)
      if (addedSecond.isError) throw new Error(addedSecond.error.message)
      const totalChunks = (addedFirst.value as { chunks: number }).chunks + (addedSecond.value as { chunks: number }).chunks

      const listed = await callTool(harness, 'library_list', { library: 'docs' })
      expect(listed.isError).toBe(false)
      if (listed.isError) throw new Error(listed.error.message)
      expect((listed.value as { entries: unknown[] }).entries).toHaveLength(2)
      expect(chunkFiles(sandbox)).toHaveLength(totalChunks)
      for (const file of chunkFiles(sandbox)) expect(file).toMatch(/^[a-z0-9_-]+\.json$/u)
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)
})
