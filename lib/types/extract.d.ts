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
/**
 * How one path is read: `text` keeps the legacy `fs.readText` path; `pdf` and
 * `docx` read raw bytes and extract text; `unsupported` is a known binary
 * format this plugin refuses with a targeted error.
 */
export type DocumentFormat = 'text' | 'pdf' | 'docx' | 'unsupported';
/**
 * Classify a path by its extension. Case-insensitive, so `REPORT.PDF` and
 * `Notes.Docx` take the extraction path. Unknown extensions keep the legacy
 * text behaviour instead of being rejected — the previous plugin accepted
 * them and turning them into hard failures would be a breaking change.
 * @param filePath - display path or filename.
 * @returns the format the import should use.
 */
export declare function documentFormatOf(filePath: string): DocumentFormat;
/** Error for the legacy binary Word format, which is not OOXML. */
export declare function unsupportedFormatError(filePath: string): Error;
/**
 * Extract the text layer of a PDF. Pages are separated by a blank line, and
 * pdf.js text-item end-of-line markers become newlines so sentence boundaries
 * survive into chunking.
 * @param bytes - the complete PDF file.
 * @param source - path used in error messages.
 * @returns the extracted, trimmed text (never empty).
 */
export declare function extractPdfText(bytes: Uint8Array, source: string): Promise<string>;
/**
 * Extract the body text of a Word `.docx`. Paragraph breaks are retained by
 * mammoth's raw-text output.
 * @param bytes - the complete docx file.
 * @param source - path used in error messages.
 * @returns the extracted, trimmed text (never empty).
 */
export declare function extractDocxText(bytes: Uint8Array, source: string): Promise<string>;
//# sourceMappingURL=extract.d.ts.map