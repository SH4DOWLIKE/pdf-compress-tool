/**
 * Convert PDF pages to images using pdf.js + Canvas.
 *
 * Since pdf-lib can't render pages visually, this uses Mozilla's pdf.js
 * to draw each page onto a canvas, then exports as PNG/JPEG blobs.
 */

export interface PdfToImageResult {
  name: string;
  blob: Blob;
  url: string;
  pageNumber: number;
}

let pdfjsLib: any = null;

async function getPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    // Set worker path — next.js handles this via static serving
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
  }
  return pdfjsLib;
}

/**
 * Convert a PDF's pages to image blobs.
 *
 * @param pdfBytes - The source PDF as ArrayBuffer
 * @param format - Output image format: "png" (default) or "jpeg"
 * @param scale - Rendering scale (1 = 72 DPI, 2 = 144 DPI, default: 2 for good quality)
 * @returns Array of image results, one per page
 */
export async function pdfToImages(
  pdfBytes: ArrayBuffer,
  format: "png" | "jpeg" = "png",
  scale: number = 2
): Promise<PdfToImageResult[]> {
  const pdfjs = await getPdfJs();
  const pdf = await pdfjs.getDocument({ data: pdfBytes.slice(0) }).promise;
  const results: PdfToImageResult[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;

    const renderContext = {
      canvasContext: ctx,
      viewport,
    };

    await page.render(renderContext).promise;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(
        (b) => resolve(b),
        format === "jpeg" ? "image/jpeg" : "image/png",
        format === "jpeg" ? 0.92 : undefined
      )
    );

    if (blob) {
      results.push({
        name: `page_${i}.${format}`,
        blob,
        url: URL.createObjectURL(blob),
        pageNumber: i,
      });
    }
  }

  pdf.destroy();
  return results;
}

/**
 * Clean up object URLs created by pdfToImages
 */
export function cleanupImageUrls(results: PdfToImageResult[]) {
  results.forEach((r) => URL.revokeObjectURL(r.url));
}
