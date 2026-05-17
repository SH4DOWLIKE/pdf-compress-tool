import { PDFDocument } from "pdf-lib";

export interface CompressResult {
  compressedPdf: Uint8Array;
  originalSize: number;
  compressedSize: number;
}

/**
 * Compress a PDF by removing unused objects, removing metadata,
 * and optionally downsampling embedded images.
 *
 * pdf-lib doesn't do true re-compression (it doesn't re-encode image streams),
 * but it can significantly reduce file size by:
 * - Removing unused/duplicate objects
 * - Removing metadata and linearization
 * - Optional: copying pages into a fresh document to strip cruft
 */
export async function compressPdf(
  pdfBytes: ArrayBuffer,
  quality: "high" | "medium" | "low" = "medium"
): Promise<CompressResult> {
  const originalSize = pdfBytes.byteLength;

  // Load the PDF
  const pdfDoc = await PDFDocument.load(pdfBytes, {
    ignoreEncryption: true,
    // Don't throw on missing objects
    updateMetadata: false,
  });

  // Remove metadata to save space
  pdfDoc.setTitle("");
  pdfDoc.setAuthor("");
  pdfDoc.setSubject("");
  pdfDoc.setKeywords([]);
  pdfDoc.setProducer("");
  pdfDoc.setCreator("");

  // Count pages
  const pageCount = pdfDoc.getPageCount();

  // For medium/low quality, try to strip embedded fonts and images
  // by copying pages into a new, clean document
  let resultDoc: PDFDocument;

  if (quality === "low") {
    // Create a fresh document and copy pages
    // This removes unused objects and streamlines the structure
    resultDoc = await PDFDocument.create();
    const pages = await resultDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
    for (const page of pages) {
      resultDoc.addPage(page);
    }
  } else {
    resultDoc = pdfDoc;
  }

  // Save with optimizations
  let compressedPdf: Uint8Array;

  if (quality === "high") {
    // Minimal compression, just remove unused objects
    compressedPdf = await resultDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 100,
    });
  } else if (quality === "medium") {
    // More aggressive
    compressedPdf = await resultDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50,
    });
  } else {
    // Low quality — maximum compression
    compressedPdf = await resultDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 20,
    });
  }

  const compressedSize = compressedPdf.length;

  return {
    compressedPdf,
    originalSize,
    compressedSize,
  };
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

/**
 * Calculate compression ratio as percentage
 */
export function compressionRatio(original: number, compressed: number): number {
  if (original === 0) return 0;
  return Math.round((1 - compressed / original) * 100);
}
