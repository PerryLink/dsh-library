/**
 * Issue #25: citable footnotes in the injected page (`citeHint`) and the
 * grouped library catalogue (`library_list` groups + `libraryDescriptions`).
 * The `library_search` return shape stays unchanged.
 * @module dsh-library/test/catalog-cite.spec
 */

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { callTool, mountHarness, unmountHarness } from './harness.ts'

/** Add one small document through the real tool path. */
async function addDocument(harness: Awaited<ReturnType<typeof mountHarness>>, library: string, name: string, text: string): Promise<string> {
  const file = path.join(harness.sandbox, `${library}-${name.replace(/[^a-zA-Z0-9]/gu, '-')}.txt`)
  writeFileSync(file, text, 'utf8')
  const added = await callTool(harness, 'library_add', { path: file, library, name })
  if (added.isError) throw new Error(added.error.message)
  return (added.value as { documentId: string }).documentId
}

describe('citeHint injection footnotes', () => {
  it('injects a per-result source line and the citation hint without changing the return shape', async () => {
    const harness = await mountHarness()
    try {
      const documentId = await addDocument(harness, 'docs', 'Ref [draft]\nnotes', 'Peridynamics damage evolves with loading cycles and fatigue life.')
      const searched = await callTool(harness, 'library_search', {
        library: 'docs',
        query: 'peridynamics damage',
        topK: 1,
        inject: true,
        citeHint: true,
      })
      expect(searched.isError).toBe(false)
      if (searched.isError) throw new Error(searched.error.message)
      const value = searched.value as Record<string, unknown>
      // Backward-compatible return shape: the hint only touches the page.
      expect(Object.keys(value).sort()).toEqual(['expanded', 'injected', 'library', 'ok', 'query', 'results'])
      expect(value.citeHint).toBeUndefined()
      const results = value.results as Array<Record<string, unknown>>
      expect(results[0]?.citation).toBeUndefined()

      expect(harness.injected).toHaveLength(1)
      const page = harness.injected[0]!.content[0]!.text
      expect(page).toContain('[1]')
      // Sanitized name: brackets dropped, newline collapsed, no raw control chars.
      expect(page).toContain('来源：Ref draft notes')
      expect(page).toContain('chunk 0')
      expect(page).toContain(`id ${documentId}#0`)
      expect(page).toContain('引用本文时保留 [n]')
      expect([...page].filter(char => { const code = char.codePointAt(0) ?? 0; return code < 0x20 && char !== '\n' })).toEqual([])
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)

  it('appends the hint after the injection.maxChars truncation', async () => {
    const harness = await mountHarness({ injection: { maxChars: 24 } })
    try {
      await addDocument(harness, 'docs', 'long doc', 'Peridynamics damage evolves with loading cycles and fatigue life prediction over many cycles.')
      await callTool(harness, 'library_search', { library: 'docs', query: 'peridynamics damage', topK: 3, inject: true, citeHint: true })
      expect(harness.injected).toHaveLength(1)
      const page = harness.injected[0]!.content[0]!.text
      expect(page).toContain('…')
      expect(page).toContain('引用本文时保留 [n]')
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)

  it('keeps the legacy page format when citeHint is not requested', async () => {
    const harness = await mountHarness()
    try {
      await addDocument(harness, 'docs', 'plain', 'Peridynamics damage evolves with loading cycles.')
      await callTool(harness, 'library_search', { library: 'docs', query: 'peridynamics damage', inject: true })
      expect(harness.injected).toHaveLength(1)
      const page = harness.injected[0]!.content[0]!.text
      expect(page).not.toContain('来源：')
      expect(page).not.toContain('引用本文时保留')
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)
})

describe('grouped library catalogue', () => {
  it('groups library_list by library with the configured one-line descriptions', async () => {
    const harness = await mountHarness({ libraryDescriptions: { alpha: 'novel hard settings', beta: 'reading notes' } })
    try {
      await addDocument(harness, 'alpha', 'setting', 'Alpha document about peridynamics damage.')
      await addDocument(harness, 'beta', 'notes', 'Beta document about fatigue life prediction.')
      const listed = await callTool(harness, 'library_list', {})
      expect(listed.isError).toBe(false)
      if (listed.isError) throw new Error(listed.error.message)
      const value = listed.value as {
        entries: Array<{ library: string }>
        groups: Array<{ library: string; description: string; documents: number; chunks: number }>
      }
      expect(value.entries).toHaveLength(2)
      expect(value.groups.map(group => group.library)).toEqual(['alpha', 'beta'])
      expect(value.groups[0]?.description).toBe('novel hard settings')
      expect(value.groups[0]?.documents).toBe(1)
      expect(value.groups[0]?.chunks).toBeGreaterThan(0)
      const rendered = listed.content.map(block => ('text' in block ? block.text : '')).join('\n')
      expect(rendered).toContain('alpha — novel hard settings: 1 document(s)')
      expect(rendered).toContain('beta — reading notes: 1 document(s)')

      // A filtered listing keeps the per-document rows.
      const filtered = await callTool(harness, 'library_list', { library: 'alpha' })
      expect(filtered.isError).toBe(false)
      if (filtered.isError) throw new Error(filtered.error.message)
      const filteredValue = filtered.value as { entries: unknown[] }
      expect(filteredValue.entries).toHaveLength(1)
      const filteredText = filtered.content.map(block => ('text' in block ? block.text : '')).join('\n')
      expect(filteredText).toContain('alpha — novel hard settings: 1 document(s)')
    } finally {
      await unmountHarness(harness)
    }
  }, 60_000)
})
