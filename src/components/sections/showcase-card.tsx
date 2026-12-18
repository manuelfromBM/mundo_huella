import Image from "next/image";
import Link from "next/link";
import type { ShowcasePhoto } from "@/server/queries";

/**
 * Tarjeta de la Pasarela de clientes: foto vertical, nombre de la mascota y, si hay, comentario y producto.
 * `preview`: vista previa del panel (foto local sin optimizar, sin enlace).
 */
export function ShowcaseCard({ photo, preview = false }: { photo: ShowcasePhoto; preview?: boolean }) {
  const productLabel = photo.product && `${photo.product.brand} ${photo.product.name}`;

  return (
    <figure className="group card flex flex-col overflow-hidden p-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-cream">
        <Image
          src={photo.image}
          alt={productLabel ? `${photo.petName} con ${productLabel}` : `${photo.petName}, mascota de un cliente`}
          fill
          unoptimized={preview}
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 75vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent p-4 pt-12 text-white">
          <p className="font-display text-xl leading-tight font-semibold">{photo.petName} 🐾</p>
          {photo.ownerName && <p className="text-xs text-white/80">Familia de {photo.ownerName}</p>}
        </div>
      </div>

      {(photo.caption || productLabel) && (
        <figcaption className="flex flex-1 flex-col gap-3 p-4">
          {photo.caption && <p className="text-sm text-ink">“{photo.caption}”</p>}
          {productLabel &&
            (preview ? (
              <span className="mt-auto text-xs font-bold text-brand">Usa: {productLabel} →</span>
            ) : (
              <Link href={`/producto/${photo.product!.slug}`} className="mt-auto text-xs font-bold text-brand hover:underline">
                Usa: {productLabel} →
              </Link>
            ))}
        </figcaption>
      )}
    </figure>
  );
}
