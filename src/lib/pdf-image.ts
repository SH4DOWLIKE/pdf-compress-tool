import { PDFDocument } from "pdf-lib";

export interface ImageToPdfResult {
  pdf: Uint8Array;
  imageCount: number;
  pageCount: number;
}

/**
 * Convert one or more images to a single PDF.
 * Supports JPEG and PNG.
 */
export async function imagesToPdf(images: {
  data: ArrayBuffer;
  name: string;
  type: string;
}[]): Promise<ImageToPdfResult> {
  const doc = await PDFDocument.create();

  for (const img of images) {
    let image;
    if (img.type === "image/png") {
      image = await doc.embedPng(img.data);
    } else if (img.type === "image/jpeg" || img.type === "image/jpg") {
      image = await doc.embedJpg(img.data);
    } else if (img.type === "image/webp") {
      // webp not directly supported by pdf-lib, convert via canvas fallback
      throw new Error("WebP 格式暂不支持，请转换为 PNG 或 JPEG");
    } else {
      throw new Error(`不支持的图片格式: ${img.type}`);
    }

    const page = doc.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });
  }

  const pdf = await doc.save({ useObjectStreams: true });

  return {
    pdf,
    imageCount: images.length,
    pageCount: doc.getPageCount(),
  };
}
