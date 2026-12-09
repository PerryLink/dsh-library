/**
 * PDF and Word `.docx` ingestion through the REAL `library_add` tool: the same
 * chunk/embedding/index path as md/txt, explicit failures for malformed files,
 * empty extractions, and the legacy binary `.doc` format, plus case-insensitive
 * extension matching and the unchanged Markdown path.
 * @module dsh-library/test/formats.spec
 */

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { callTool, mountHarness, unmountHarness, type Harness } from './harness.ts'
import { makeDocx, makePdf } from './fixtures/office.ts'
import { documentFormatOf } from '../src/extract.ts'

const DOCX_TEXT = [
  'Quarterly revenue grew by twelve percent across the document services line.',
  'The renewal pipeline is concentrated in the enterprise segment.',
]

const PDF_TEXT = [
  'Peridynamics models damage with nonlocal interactions over a horizon.',
  'The horizon radius controls the interaction range in the simulation.',
]

/** Write one fixture into the harness sandbox and import it with library_add. */
async function addFile(harness: Harness, fileName: string, bytes: Uint8Array) {
  const file = path.join(harness.sandbox, fileName)
  writeFileSync(file, bytes)
  return callTool(harness, 'library_add', { path: file, library: 'docs' })
}

/** Assert a successful add and return its typed value. */
function expectAdded(result: Awaited<ReturnType<typeof callTool>>) {
  expect(result.isError).toBe(false)
  if (result.isError) throw new Error(result.error.message)
  return result.value as { documentId: string; chunks: number; chars: number }
}

/** Assert a failed add and return its error message. */
function expectRejected(result: Awaited<ReturnType<typeof callTool>>, pattern: RegExp) {
  expect(result.isError).toBe(true)
  if (!result.isError) throw new Error('expected library_add to fail')
  expect(result.error.message).toMatch(pattern)
  return result.error.message
}

/** Search one library and return the snippets on the result page. */
async function search(harness: Harness, query: string) {
  const result = await callTool(harness, 'library_search', { library: 'docs', query, topK: 3 })
  expect(result.isError).toBe(false)
  if (result.isError) throw new Error(result.error.message)
  return (result.value as { results: Array<{ snippet: string }> }).results
}

describe('PDF and docx ingestion', () => {
  it('classifies extensions case-insensitively and keeps unknown extensions as text', () => {
    expect(documentFormatOf('REPORT.PDF')).toBe('pdf')
    expect(documentFormatOf('Notes.Docx')).toBe('docx')
    expect(documentFormatOf('notes.md')).toBe('text')
    expect(documentFormatOf('README')).toBe('text')
    expect(documentFormatOf('legacy.doc')).toBe('unsupported')
  })

  it('extracts both formats into the shared chunk/embedding pipeline', async () => {
    const harness = await mountHarness()
    try {
      // Mixed-case and upper-case extensions prove the dispatch lowercases.
      const docx = expectAdded(await addFile(harness, 'Notes.Docx', makeDocx(DOCX_TEXT)))
      expect(docx.chunks).toBeGreaterThan(0)
      expect(docx.chars).toBeGreaterThan(0)

      const pdf = expectAdded(await addFile(harness, 'REPORT.PDF', makePdf(PDF_TEXT)))
      expect(pdf.chunks).toBeGreaterThan(0)
      expect(pdf.chars).toBeGreaterThan(0)
      expect(pdf.documentId).not.toBe(docx.documentId)

      const docxHits = await search(harness, 'quarterly revenue renewal pipeline')
      expect(docxHits[0]?.snippet).toContain('Quarterly revenue')

      const pdfHits = await search(harness, 'peridynamics horizon damage')
      expect(pdfHits[0]?.snippet).toContain('Peridynamics')

      const listed = await callTool(harness, 'library_list', { library: 'docs' })
      expect(listed.isError).toBe(false)
      if (!listed.isError) {
        expect((listed.value as { entries: unknown[] }).entries).toHaveLength(2)
      }
    } finally {
      await unmountHarness(harness)
    }
  })

  it('fails loudly for corrupt PDF and docx files', async () => {
    const harness = await mountHarness()
    try {
      expectRejected(
        await addFile(harness, 'broken.pdf', Buffer.from('%PDF-1.4\nthis is not a real xref')),
        /failed to extract text from PDF/u,
      )
      expectRejected(
        await addFile(harness, 'broken.docx', Buffer.from('this is not a zip archive')),
        /failed to extract text from docx/u,
      )
      // Nothing was silently indexed by the failed imports.
      const listed = await callTool(harness, 'library_list', { library: 'docs' })
      expect(listed.isError).toBe(false)
      if (!listed.isError) {
        expect((listed.value as { entries: unknown[] }).entries).toHaveLength(0)
      }
    } finally {
      await unmountHarness(harness)
    }
  })

  it('rejects an empty extraction and the legacy binary .doc format', async () => {
    const harness = await mountHarness()
    try {
      // A valid PDF with no text layer is the scanned-document case: it must
      // not become an empty indexed document.
      expectRejected(await addFile(harness, 'scanned.pdf', makePdf([])), /no extractable text/u)
      expectRejected(
        await addFile(harness, 'legacy.doc', Buffer.from('legacy binary word payload')),
        /legacy binary \.doc format is not supported/u,
      )
    } finally {
      await unmountHarness(harness)
    }
  })

  it('keeps the Markdown import path unchanged', async () => {
    const harness = await mountHarness()
    try {
      const markdown = expectAdded(
        await addFile(harness, 'spec.md', Buffer.from('# Spec\n\nMarkdown still imports as text.\n', 'utf8')),
      )
      expect(markdown.chunks).toBeGreaterThan(0)
      const hits = await search(harness, 'markdown imports text')
      expect(hits[0]?.snippet).toContain('Markdown still imports as text')
    } finally {
      await unmountHarness(harness)
    }
  })
})
