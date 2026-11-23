import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export class ImageError extends Error {}

/** Mengubah gambar apa pun menjadi WebP. */
export async function convertToWebp(
  file: File,
  options: { quality?: number; maxWidth?: number } = {}
): Promise<{ buffer: Buffer; fileName: string; contentType: string }> {
  // Kualitas 90 supaya foto produk tetap tajam setelah dikonversi.
  const { quality = 90, maxWidth = 1600 } = options;

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ImageError("Format harus JPG, PNG, WebP, GIF, atau AVIF.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ImageError("Ukuran gambar maksimal 10 MB.");
  }

  const input = Buffer.from(await file.arrayBuffer());

  let buffer: Buffer;
  try {
    buffer = await sharp(input)
      .rotate() // ikuti orientasi EXIF
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
  } catch {
    throw new ImageError("File gambar rusak atau tidak bisa dibaca.");
  }

  const baseName =
    file.name
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "gambar";

  return {
    buffer,
    fileName: `${baseName}-${Date.now()}.webp`,
    contentType: "image/webp",
  };
}