import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

/**
 * Fotos de productos en Cloudinary.
 * Configuración: CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
 * (el SDK la lee sola). En la base se guarda la URL https de la foto.
 */

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const FOLDER = process.env.CLOUDINARY_FOLDER || "mundo-huella/productos";

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function client() {
  if (!process.env.CLOUDINARY_URL) throw new Error("Falta CLOUDINARY_URL en las variables de entorno.");
  cloudinary.config({ secure: true });
  return cloudinary;
}

/** Subcarpeta (dentro de la carpeta principal) para las fotos de la Pasarela de clientes. */
export const SHOWCASE_SUBFOLDER = "clientes";

export async function saveImage(file: File, subfolder?: string) {
  if (!IMAGE_TYPES[file.type]) throw new Error("Formato no permitido. Usa JPG, PNG, WebP o AVIF.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("La foto pesa más de 4 MB.");
  return uploadBuffer(Buffer.from(await file.arrayBuffer()), subfolder);
}

/** Sube una imagen y devuelve su URL pública. También la usa el script de importación. */
export async function uploadBuffer(data: Buffer, subfolder?: string): Promise<string> {
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    client()
      .uploader.upload_stream(
        {
          // Dentro de FOLDER: deleteImage solo borra fotos de esa carpeta (y sus subcarpetas).
          folder: subfolder ? `${FOLDER}/${subfolder}` : FOLDER,
          resource_type: "image",
          // Limita fotos gigantes al subirlas: ahorra almacenamiento y ancho de banda.
          transformation: [{ width: 2000, height: 2000, crop: "limit" }],
        },
        (error, res) => (error || !res ? reject(error ?? new Error("Cloudinary no respondió")) : resolve(res)),
      )
      .end(data);
  });
  return result.secure_url;
}

/**
 * public_id a partir de la URL guardada, ej.
 * https://res.cloudinary.com/demo/image/upload/v1712/mundo-huella/productos/abc.webp → mundo-huella/productos/abc
 * Solo acepta fotos de nuestra carpeta: nunca borra algo ajeno.
 */
function publicIdFromUrl(url: string) {
  const match = url.match(/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?([^?#]+)\.[a-z0-9]+$/i);
  const id = match?.[1];
  return id && id.startsWith(`${FOLDER}/`) ? id : undefined;
}

/** Borra la foto de Cloudinary. Si falla, solo se registra: no debe impedir guardar el producto. */
export async function deleteImage(url: string | undefined) {
  const publicId = url && publicIdFromUrl(url);
  if (!publicId) return;
  try {
    await client().uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (e) {
    console.error("[deleteImage]", publicId, e);
  }
}
