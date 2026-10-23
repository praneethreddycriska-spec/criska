"use client";

/**
 * Downscale + re-encode an image in the browser before upload so large photos
 * stay well under the serverless upload body limit (~4.5 MB on Vercel) without a
 * visible quality loss. Honours EXIF orientation. Non-raster images (SVG/GIF) and
 * already-small files pass through untouched.
 */
export async function compressImage(
  file: File,
  maxDim = 2000,
  quality = 0.85,
): Promise<File> {
  if (typeof window === "undefined") return file;
  // Only compress JPEG/PNG/WebP photos; leave vectors/animations as-is.
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;

  try {
    const bitmap = await loadBitmap(file);
    const srcW = (bitmap as ImageBitmap).width || (bitmap as HTMLImageElement).naturalWidth;
    const srcH = (bitmap as ImageBitmap).height || (bitmap as HTMLImageElement).naturalHeight;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    // Nothing to gain: already small dimensions and a modest file size.
    if (scale === 1 && file.size < 1_200_000) return file;

    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap as CanvasImageSource, 0, 0, w, h);
    if ("close" in bitmap && typeof (bitmap as ImageBitmap).close === "function") {
      (bitmap as ImageBitmap).close();
    }

    // Keep PNG (preserves transparency); everything else → JPEG for best shrink.
    const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, outType, quality),
    );
    if (!blob || blob.size >= file.size) return file; // didn't help — keep original

    const ext = outType === "image/png" ? "png" : "jpg";
    const name = file.name.replace(/\.[^.]+$/, "") + "." + ext;
    return new File([blob], name, { type: outType, lastModified: Date.now() });
  } catch {
    return file; // on any failure, fall back to the original file
  }
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* fall back to <img> */
    }
  }
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}
