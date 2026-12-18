"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import type { Product } from "@/data/catalog";
import type { CustomerPhoto } from "@/data/showcase";
import {
  deleteCustomerPhotoAction,
  moveCustomerPhotoAction,
  setShowcaseEnabledAction,
  toggleCustomerPhotoAction,
} from "@/app/admin/actions";

export function CustomerPhotosList({ photos, products, enabled }: { photos: CustomerPhoto[]; products: Product[]; enabled: boolean }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const productName = new Map(products.map((p) => [p.id, `${p.brand} ${p.name}`]));
  const published = photos.filter((p) => p.active).length;

  const run = (id: string, fn: () => Promise<void>) => {
    setPendingId(id);
    startTransition(async () => {
      await fn();
      setPendingId(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Interruptor de la sección completa */}
      <div className={`card flex flex-wrap items-center justify-between gap-4 p-5 ${pendingId === "section" ? "opacity-50" : ""}`}>
        <div>
          <p className="font-semibold">{enabled ? "● La sección está activa" : "○ La sección está desactivada"}</p>
          <p className="text-sm text-ink-soft">
            {!enabled
              ? "No se muestra en la portada, aunque tenga fotos publicadas."
              : published > 0
                ? `Se muestra en la portada con ${published} foto${published === 1 ? "" : "s"}.`
                : "Se mostrará en la portada cuando publiques al menos una foto."}
          </p>
        </div>
        <button
          type="button"
          disabled={pendingId === "section"}
          onClick={() => run("section", () => setShowcaseEnabledAction(!enabled))}
          className={enabled ? "btn-ghost" : "btn-primary"}
        >
          {enabled ? "Desactivar sección" : "Activar sección"}
        </button>
      </div>

      {photos.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-14 text-center">
          <span className="text-5xl">📸</span>
          <p className="font-display text-xl">Aún no hay fotos de clientes</p>
          <p className="max-w-md text-sm text-ink-soft">
            Pide a tus clientes una foto de su mascota con lo que te compraron y súbela aquí. Es la mejor publicidad.
          </p>
          <Link href="/admin/pasarela/nueva" className="btn-primary mt-2">+ Agregar foto</Link>
        </div>
      ) : (
        <ul className="card divide-y divide-line">
          {photos.map((photo, i) => {
            const busy = pendingId === photo.id;
            const product = photo.productId ? productName.get(photo.productId) : undefined;
            return (
              <li key={photo.id} className={`flex flex-wrap items-center gap-4 p-4 ${busy ? "opacity-50" : ""}`}>
                <div className="flex flex-col">
                  <button type="button" disabled={busy || i === 0} onClick={() => run(photo.id, () => moveCustomerPhotoAction(photo.id, -1))} aria-label={`Mover antes ${photo.petName}`} className="px-2 text-ink-soft hover:text-ink disabled:opacity-30">▲</button>
                  <button type="button" disabled={busy || i === photos.length - 1} onClick={() => run(photo.id, () => moveCustomerPhotoAction(photo.id, 1))} aria-label={`Mover después ${photo.petName}`} className="px-2 text-ink-soft hover:text-ink disabled:opacity-30">▼</button>
                </div>

                <Link href={`/admin/pasarela/${photo.id}`} className="flex min-w-0 flex-1 items-center gap-4 hover:text-brand">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-cream">
                    <Image src={photo.image} alt={photo.petName} fill sizes="64px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {photo.petName}
                      {photo.ownerName && <span className="font-normal text-ink-soft"> · {photo.ownerName}</span>}
                    </span>
                    <span className="block truncate text-xs text-ink-soft">{product ? `Con ${product}` : "Sin producto asociado"}</span>
                    {photo.caption && <span className="block truncate text-xs text-ink-soft">“{photo.caption}”</span>}
                  </span>
                </Link>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(photo.id, () => toggleCustomerPhotoAction(photo.id))}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${photo.active ? "bg-mint-soft text-mint" : "bg-ink/5 text-ink-soft"}`}
                  title={photo.active ? "Clic para ocultar del carrusel" : "Clic para publicar"}
                >
                  {photo.active ? "● Publicada" : "○ Oculta"}
                </button>

                <div className="whitespace-nowrap">
                  <Link href={`/admin/pasarela/${photo.id}`} className="text-sm font-bold text-brand hover:underline">Editar</Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (confirm(`¿Eliminar la foto de ${photo.petName}? Esta acción no se puede deshacer.`)) run(photo.id, () => deleteCustomerPhotoAction(photo.id));
                    }}
                    className="ml-4 text-sm font-semibold text-ink-soft hover:text-rose"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
