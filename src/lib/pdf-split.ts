import { PDFDocument } from "pdf-lib";

export interface SplitResult {
  name: string;
  pdf: Uint8Array;
  pageCount: number;
}

/**
 * Split a PDF by extracting specific pages into separate documents.
 *
 * @param pdfBytes - The source PDF
 * @param pageSets - Array of page sets, each set produces one PDF
 *   Example: [[0,1], [2,3,4]] = first PDF pages 1-2, second PDF pages 3-5
 */
export async function splitPdf(
  pdfBytes: ArrayBuffer,
  pageSets: number[][],
  fileName: string = "document"
): Promise<SplitResult[]> {
  const results: SplitResult[] = [];
  const baseName = fileName.replace(/\.pdf$/i, "");

  for (let i = 0; i < pageSets.length; i++) {
    const doc = await PDFDocument.create();
    const srcDoc = await PDFDocument.load(pdfBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });

    const pages = await doc.copyPages(srcDoc, pageSets[i]);
    for (const page of pages) {
      doc.addPage(page);
    }

    const pdf = await doc.save({ useObjectStreams: true });

    const name =
      pageSets.length === 1
        ? `${baseName}_split.pdf`
        : `${baseName}_part${i + 1}.pdf`;

    results.push({ name, pdf, pageCount: doc.getPageCount() });
  }

  return results;
}
