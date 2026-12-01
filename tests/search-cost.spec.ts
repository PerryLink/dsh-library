/**
 * Regression test for the MMR candidate-pool bound: the diversity re-rank must
 * only select as many candidates as the caller asked for, not the whole
 * library up to the safety bound. Every selection walks the remaining
 * candidates and every already-selected one (quadratic), so selecting the
 * 500-candidate bound for a `topK` of 3 made one search on a ~900-chunk
 * library take about a minute, and `library_diagnose` (five searches) exceeded
 * the tool-call deadline entirely.
 * @module dsh-library/test/search-cost.spec
 */

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { callTool, mountHarness, unmountHarness } from './harness.ts'

describe('search candidate cost', () => {
  it('bounds the MMR pass by topK instead of the whole library', async () => {
    const harness = await mountHarness({ chunkSize: 150, chunkOverlap: 1 })
    try {
      const file = path.join(harness.sandbox, 'big.txt')
      const paragraph = 'Paragraph %s about peridynamics damage evolution and fatigue life prediction. '
      const sections = Array.from({ length: 900 }, (_, index) => fillTemplate(paragraph, index))
      writeFileSync(file, sections.join('\n\n'), 'utf8')
      const added = await callTool(harness, 'library_add', { path: file, library: 'big' })
      expect(added.isError).toBe(false)

      const started = performance.now()
      const searched = await callTool(harness, 'library_search', { library: 'big', query: 'peridynamics damage', topK: 3 })
      const elapsed = performance.now() - started
      expect(searched.isError).toBe(false)
      if (searched.isError) throw new Error(searched.error.message)
      const value = searched.value as { results: unknown[] }
      expect(value.results.length).toBe(3)
      // The unfixed pipeline selects 500 candidates and takes tens of seconds
      // here; the bounded pass is a few milliseconds.
      expect(elapsed).toBeLessThan(3_000)
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)
})

function fillTemplate(template: string, index: number): string {
  return template.replace('%s', String(index))
}
