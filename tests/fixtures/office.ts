/**
 * Minimal document fixtures for the format-ingestion tests.
 *
 * Both builders write the smallest valid file of their format by hand, so the
 * tests do not need a binary fixture checked into git, a system `zip`, or a
 * generator dependency:
 *
 * - {@link makeDocx} writes a stored-entry ZIP with the three OOXML parts
 *   mammoth resolves (`[Content_Types].xml`, `_rels/.rels`,
 *   `word/document.xml`);
 * - {@link makePdf} writes a one-page PDF with a Helvetica text object and a
 *   byte-accurate xref table.
 * @module dsh-library/test/fixtures/office
 */

import { crc32 } from 'node:zlib'

/** ZIP general-purpose flag: names are UTF-8 (accepted by every unzip). */
const ZIP_UTF8 = 0x0800
/** ZIP version needed to extract / version made by (2.0, plain deflate-era reader). */
const ZIP_VERSION = 20

interface ZipEntry {
  readonly name: string
  readonly data: Buffer
}

/** Assemble a ZIP archive whose entries are stored uncompressed (method 0). */
function makeZip(entries: readonly { name: string; content: string }[]): Buffer {
  const prepared: ZipEntry[] = entries.map(entry => ({
    name: entry.name,
    data: Buffer.from(entry.content, 'utf8'),
  }))
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0

  for (const entry of prepared) {
    const name = Buffer.from(entry.name, 'utf8')
    const checksum = crc32(entry.data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(ZIP_VERSION, 4)
    local.writeUInt16LE(ZIP_UTF8, 6)
    local.writeUInt16LE(0, 8) // method: stored
    local.writeUInt16LE(0, 10) // time
    local.writeUInt16LE(0, 12) // date
    local.writeUInt32LE(checksum, 14)
    local.writeUInt32LE(entry.data.length, 18)
    local.writeUInt32LE(entry.data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28) // extra length
    localParts.push(local, name, entry.data)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(ZIP_VERSION, 4) // version made by
    central.writeUInt16LE(ZIP_VERSION, 6) // version needed
    central.writeUInt16LE(ZIP_UTF8, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0, 14)
    central.writeUInt32LE(checksum, 16)
    central.writeUInt32LE(entry.data.length, 20)
    central.writeUInt32LE(entry.data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30) // extra length
    central.writeUInt16LE(0, 32) // comment length
    central.writeUInt16LE(0, 34) // disk number
    central.writeUInt16LE(0, 36) // internal attributes
    central.writeUInt32LE(0, 38) // external attributes
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, name)

    offset += local.length + name.length + entry.data.length
  }

  const centralDirectory = Buffer.concat(centralParts)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(0, 4) // this disk
  end.writeUInt16LE(0, 6) // central directory disk
  end.writeUInt16LE(prepared.length, 8)
  end.writeUInt16LE(prepared.length, 10)
  end.writeUInt32LE(centralDirectory.length, 12)
  end.writeUInt32LE(offset, 16)
  end.writeUInt16LE(0, 20) // comment length
  return Buffer.concat([...localParts, centralDirectory, end])
}

/** Escape text for XML element content. */
function xmlEscape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/**
 * Build a minimal Word document with one paragraph per input string.
 * @param paragraphs - paragraph texts, in document order.
 * @returns the complete `.docx` bytes.
 */
export function makeDocx(paragraphs: readonly string[]): Buffer {
  const body = paragraphs
    .map(paragraph => `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(paragraph)}</w:t></w:r></w:p>`)
    .join('')
  return makeZip([
    {
      name: '[Content_Types].xml',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        + '</Types>',
    },
    {
      name: '_rels/.rels',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        + '</Relationships>',
    },
    {
      name: 'word/document.xml',
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        + `<w:body>${body}</w:body></w:document>`,
    },
  ])
}

/** Escape a PDF string literal (`\`, `(`, and `)` are special inside `(...)`). */
function pdfEscape(text: string): string {
  return text.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)')
}

/** Build the PDF object bodies for one page of Helvetica text. */
function pdfObjects(lines: readonly string[]): string[] {
  const content: string[] = ['BT', '/F1 24 Tf', '72 720 Td']
  lines.forEach((line, index) => {
    if (index > 0) content.push('0 -28 Td')
    content.push(`(${pdfEscape(line)}) Tj`)
  })
  content.push('ET')
  const stream = content.join('\n')
  return [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
}

/**
 * Build a minimal one-page PDF whose text layer holds the given lines.
 * @param lines - text lines, in document order; empty means a blank page.
 * @returns the complete `.pdf` bytes.
 */
export function makePdf(lines: readonly string[]): Buffer {
  const objects = pdfObjects(lines)
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
  })
  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}
