import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/server/db";

export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Nombre de archivo válido: uuid + extensión permitida (evita path traversal). */
export const UPLOAD_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;

export async function saveImage(file: File) {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Formato no permitido. Usa JPG, PNG, WebP o AVIF.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("La foto pesa más de 4 MB.");

  const name = `${randomUUID()}.${ext}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

export async function deleteImage(publicPath: string | undefined) {
  const name = publicPath?.replace(/^\/uploads\//, "");
  if (!name || !UPLOAD_NAME.test(name)) return;
  await fs.rm(path.join(UPLOADS_DIR, name), { force: true });
}
