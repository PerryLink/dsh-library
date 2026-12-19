/**
 * v2.0 P0 tests: <=2-char CJK substring fallback in BM25, embedder command
 * allowlist/sandboxing, embedding model/dim drift detection, and 4-state
 * incremental sync planning.
 */

import { describe, expect, it } from 'vitest'
import { Bm25Index } from '../src/quality/bm25.ts'
import { checkEmbeddingDrift, validateEmbedderCommand } from '../src/embedding.ts'
import { planIncrementalSync } from '../src/sync.ts'

describe('BM25 <=2-char CJK exact substring fallback', () => {
  it('matches 1-character and 2-character Chinese queries without returning 0', () => {
    const idx = new Bm25Index([
      { id: 'c1', text: '中华人民共和国著作权法规定了作品的保护范围。' },
      { id: 'c2', text: 'Completely unrelated English document about gardening.' },
    ])
    const oneChar = idx.score('法')
    expect((oneChar.get('c1') ?? 0)).toBeGreaterThan(0)
    expect(oneChar.get('c2') ?? 0).toBe(0)

    const twoChar = idx.score('作品')
    expect((twoChar.get('c1') ?? 0)).toBeGreaterThan(0)
    expect(twoChar.get('c2') ?? 0).toBe(0)
  })
})

describe('embedder command sandboxing & drift detection', () => {
  it('blocks raw shells and shell metacharacters', () => {
    expect(() => validateEmbedderCommand(['bash', '-c', 'echo hi'])).toThrow(/blocked/i)
    expect(() => validateEmbedderCommand(['powershell.exe', '-Command', 'dir'])).toThrow(/blocked/i)
    expect(() => validateEmbedderCommand(['node', 'embed.mjs;rm'])).toThrow(/metacharacter/i)
    expect(() => validateEmbedderCommand(['node', 'embed.mjs'])).not.toThrow()
    expect(() => validateEmbedderCommand(['python3', 'embed.py'], ['node'])).toThrow(/allowlist/i)
    expect(() => validateEmbedderCommand(['python3', 'embed.py'], ['python3'])).not.toThrow()
  })

  it('detects embedding model and dimension drift', () => {
    expect(checkEmbeddingDrift('hash:256', 256, 'hash:256', 256).drifted).toBe(false)
    expect(checkEmbeddingDrift('hash:256', 256, 'ollama:768:nomic', 768).drifted).toBe(true)
    expect(checkEmbeddingDrift('hash:256', 256, 'hash:256', 512).drifted).toBe(true)
  })
})

describe('planIncrementalSync 4-state diff', () => {
  it('classifies added, modified, unchanged, and removed documents', () => {
    const plan = planIncrementalSync(
      [
        { name: 'a.md', documentId: '1', contentHash: 'h1', embedderId: 'hash:256', embeddingDims: 256 },
        { name: 'b.md', documentId: '2', contentHash: 'h2', embedderId: 'hash:256', embeddingDims: 256 },
        { name: 'c.md', documentId: '3', contentHash: 'h3', embedderId: 'hash:256', embeddingDims: 256 },
      ],
      [
        { name: 'a.md', contentHash: 'h1' },
        { name: 'b.md', contentHash: 'h2-new' },
        { name: 'd.md', contentHash: 'h4' },
      ],
      { embedderId: 'hash:256', dims: 256 },
    )
    expect(plan.unchanged.map(d => d.name)).toEqual(['a.md'])
    expect(plan.modified.map(m => m.scanned.name)).toEqual(['b.md'])
    expect(plan.added.map(d => d.name)).toEqual(['d.md'])
    expect(plan.removed.map(d => d.name)).toEqual(['c.md'])
  })
})
