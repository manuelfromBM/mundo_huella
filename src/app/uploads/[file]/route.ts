import { promises as fs } from "node:fs";
import path from "node:path";
import { UPLOADS_DIR, UPLOAD_NAME } from "@/server/uploads";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Sirve las fotos subidas desde el panel (public/ solo sirve archivos que existían al hacer el build). */
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[file]">) {
  const { file } = await ctx.params;
  if (!UPLOAD_NAME.test(file)) return new Response("Not found", { status: 404 });

  try {
    const data = await fs.readFile(path.join(UPLOADS_DIR, file));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME[file.split(".").pop()!],
        // El nombre es un uuid único: si cambia la foto, cambia la URL.
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
