/**
 * Text extraction for the non-plain-text import formats.
 *
 * `library_add` used to hand every file to `fs.readText`, which only works for
 * Markdown and plain text. This module is the narrow seam in front of that
 * read: it classifies the path by extension (case-insensitively) and turns a
 * PDF or Word `.docx` byte payload into the text the existing chunk /
 * embedding / index pipeline already consumes. Everything else keeps the
 * original `readText` path, so md/txt imports are byte-for-byte unchanged.
 *
 * Both extractors are lazy-loaded from pure-JavaScript packages: `pdfjs-dist`
 * for PDF text layers and `mammoth` for OOXML. A malformed file, a legacy
 * binary `.doc`, or a document whose extraction yields no text fails loudly —
 * silently indexing an empty document would turn an import failure into a
 * retrieval failure much later.
 * @module dsh-library/extract
 */

import { createRequire } from 'node:module'
import path from 'node:path'

/**
 * How one path is read: `text` keeps the legacy `fs.readText` path; `pdf` and
 * `docx` read raw bytes and extract text; `unsupported` is a known binary
 * format this plugin refuses with a targeted error.
 */
export type DocumentFormat = 'text' | 'pdf' | 'docx' | 'unsupported'

/**
 * Classify a path by its extension. Case-insensitive, so `REPORT.PDF` and
 * `Notes.Docx` take the extraction path. Unknown extensions keep the legacy
 * text behaviour instead of being rejected — the previous plugin accepted
 * them and turning them into hard failures would be a breaking change.
 * @param filePath - display path or filename.
 * @returns the format the import should use.
 */
export function documentFormatOf(filePath: string): DocumentFormat {
  const extension = path.extname(filePath).toLowerCase()
  if (extension === '.pdf') return 'pdf'
  if (extension === '.docx') return 'docx'
  if (extension === '.doc') return 'unsupported'
  return 'text'
}

/** Error for the legacy binary Word format, which is not OOXML. */
export function unsupportedFormatError(filePath: string): Error {
  return new Error(
    `cannot import ${JSON.stringify(filePath)}: the legacy binary .doc format is not supported — save it as .docx and retry`,
  )
}

/**
 * Extract the text layer of a PDF. Pages are separated by a blank line, and
 * pdf.js text-item end-of-line markers become newlines so sentence boundaries
 * survive into chunking.
 * @param bytes - the complete PDF file.
 * @param source - path used in error messages.
 * @returns the extracted, trimmed text (never empty).
 */
export async function extractPdfText(bytes: Uint8Array, source: string): Promise<string> {
  let text: string
  try {
    text = await readPdfText(bytes)
  } catch (error) {
    throw extractionError('PDF', source, error)
  }
  return assertExtracted('PDF', source, text)
}

/**
 * Extract the body text of a Word `.docx`. Paragraph breaks are retained by
 * mammoth's raw-text output.
 * @param bytes - the complete docx file.
 * @param source - path used in error messages.
 * @returns the extracted, trimmed text (never empty).
 */
export async function extractDocxText(bytes: Uint8Array, source: string): Promise<string> {
  let text: string
  try {
    const { extractRawText } = await import('mammoth')
    const result = await extractRawText({ buffer: Buffer.from(bytes) })
    text = result.value
  } catch (error) {
    throw extractionError('docx', source, error)
  }
  return assertExtracted('docx', source, text)
}

/** Read every page through pdf.js and join the page texts. */
async function readPdfText(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  // pdf.js looks for CMaps and the standard font data at run time; without
  // these directories CJK text and standard-14 fonts can extract poorly (and
  // pdf.js prints a warning). The package root is resolved from this module so
  // pnpm's nested layout works. getFactoryUrlProp requires the trailing "/".
  const require = createRequire(import.meta.url)
  const packageRoot = path.dirname(require.resolve('pdfjs-dist/package.json'))
  const task = pdfjs.getDocument({
    data: bytes,
    cMapUrl: `${path.join(packageRoot, 'cmaps')}/`,
    cMapPacked: true,
    standardFontDataUrl: `${path.join(packageRoot, 'standard_fonts')}/`,
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  })
  try {
    const document = await task.promise
    const pages: string[] = []
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number)
      const content = await page.getTextContent()
      const lines: string[] = []
      let line = ''
      for (const item of content.items) {
        // Marked-content items carry no text; only text items have `str`.
        if (!('str' in item)) continue
        line += item.str
        if (item.hasEOL) {
          lines.push(line)
          line = ''
        }
      }
      if (line !== '') lines.push(line)
      pages.push(lines.join('\n'))
      page.cleanup()
    }
    return pages.join('\n\n')
  } finally {
    // Releases the worker and any font/CMap data; safe when open() rejected.
    await task.destroy()
  }
}

/** Fail loudly when extraction produced no usable text. */
function assertExtracted(kind: string, source: string, text: string): string {
  const trimmed = text.trim()
  if (trimmed === '') {
    throw new Error(
      `${kind} ${JSON.stringify(source)} contains no extractable text — it may be empty, scanned, or image-only`,
    )
  }
  return trimmed
}

/** Wrap an extractor failure while keeping the underlying error as the cause. */
function extractionError(kind: string, source: string, error: unknown): Error {
  const detail = error instanceof Error ? error.message : String(error)
  return new Error(`failed to extract text from ${kind} ${JSON.stringify(source)}: ${detail}`, { cause: error })
}
