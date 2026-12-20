import "server-only";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { randomBytes } from "node:crypto";
import { HttpError } from "./request";
import { sniffImageType } from "./image-sniff";

export { sniffImageType };

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MEDIA_NAME = /^[a-f0-9]{32}\.webp$/;

export function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
}

/**
 * Validate & re-encode an uploaded image. Re-encoding with sharp strips EXIF/GPS
 * metadata and neutralises polyglot files (e.g. HTML/SVG hidden in an image).
 * Stored outside /public with a random name; served by /media/[name].
 */
export async function saveImageUpload(file: File): Promise<{ url: string; width: number; height: number }> {
  if (!(file instanceof File)) throw new HttpError(400, "No file uploaded");
  if (file.size === 0) throw new HttpError(400, "The file is empty");
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, "Images must be 5 MB or smaller");
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniffImageType(buf);
  if (!kind) throw new HttpError(415, "Only JPEG, PNG or WebP images are allowed");
  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(buf, { limitInputPixels: 40_000_000, failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new HttpError(415, "That image couldn't be processed. Try another file.");
  }
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), out.data, { mode: 0o640 });
  return { url: `/media/${name}`, width: out.info.width, height: out.info.height };
}

export async function readMedia(name: string): Promise<Buffer | null> {
  if (!MEDIA_NAME.test(name)) return null;
  try {
    return await readFile(path.join(uploadDir(), name));
  } catch {
    return null;
  }
}
