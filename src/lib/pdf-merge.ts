import { PDFDocument } from "pdf-lib";

export interface MergeResult {
  mergedPdf: Uint8Array;
  totalPages: number;
  originalSize: number;
  mergedSize: number;
}

export async function mergePdfs(pdfBuffers: ArrayBuffer[]): Promise<MergeResult> {
  const mergedDoc = await PDFDocument.create();
  const originalSize = pdfBuffers.reduce((sum, buf) => sum + buf.byteLength, 0);

  for (const buffer of pdfBuffers) {
    const srcDoc = await PDFDocument.load(buffer, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
    const pages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const page of pages) {
      mergedDoc.addPage(page);
    }
  }

  const mergedPdf = await mergedDoc.save({ useObjectStreams: true });
  const totalPages = mergedDoc.getPageCount();

  return {
    mergedPdf,
    totalPages,
    originalSize,
    mergedSize: mergedPdf.length,
  };
}
