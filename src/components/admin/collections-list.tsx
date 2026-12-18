"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Collection, Product } from "@/data/catalog";
import { deleteCollectionAction, moveCollectionAction, toggleCollectionAction } from "@/app/admin/actions";
import { ProductThumb } from "@/components/admin/product-thumb";

export function CollectionsList({ collections, products }: { collections: Collection[]; products: Product[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const byId = new Map(products.map((p) => [p.id, p]));

  const run = (id: string, fn: () => Promise<void>) => {
    setPendingId(id);
    startTransition(async () => {
      await fn();
      setPendingId(null);
    });
  };

  if (collections.length === 0) {
    return (
      <div className="card grid place-items-center gap-3 p-14 text-center">
        <span className="text-5xl">🗂️</span>
        <p className="font-display text-xl">Aún no tienes colecciones</p>
        <p className="max-w-md text-sm text-ink-soft">
          Mientras no haya colecciones, el catálogo muestra todos los productos en una grilla. Crea la primera, por ejemplo “Gatos”.
        </p>
        <Link href="/admin/colecciones/nueva" className="btn-primary mt-2">+ Crear colección</Link>
      </div>
    );
  }

  return (
    <ul className="card divide-y divide-line">
      {collections.map((c, i) => {
        const busy = pendingId === c.id;
        const items = c.productIds.flatMap((id) => byId.get(id) ?? []);
        const hidden = items.filter((p) => !p.active).length;
        return (
          <li key={c.id} className={`flex flex-wrap items-center gap-4 p-4 ${busy ? "opacity-50" : ""}`}>
            <div className="flex flex-col">
              <button type="button" disabled={busy || i === 0} onClick={() => run(c.id, () => moveCollectionAction(c.id, -1))} aria-label={`Subir ${c.name}`} className="px-2 text-ink-soft hover:text-ink disabled:opacity-30">▲</button>
              <button type="button" disabled={busy || i === collections.length - 1} onClick={() => run(c.id, () => moveCollectionAction(c.id, 1))} aria-label={`Bajar ${c.name}`} className="px-2 text-ink-soft hover:text-ink disabled:opacity-30">▼</button>
            </div>

            <Link href={`/admin/colecciones/${c.id}`} className="min-w-0 flex-1 hover:text-brand">
              <span className="block truncate font-semibold">{c.emoji} {c.name}</span>
              <span className="text-xs text-ink-soft">
                {items.length} producto{items.length === 1 ? "" : "s"}
                {hidden > 0 && ` · ${hidden} oculto${hidden === 1 ? "" : "s"} (no se muestra${hidden === 1 ? "" : "n"})`}
              </span>
            </Link>

            <div className="hidden -space-x-2 sm:flex">
              {items.slice(0, 5).map((p) => (
                <span key={p.id} className="rounded-xl ring-2 ring-white">
                  <ProductThumb product={p} size={36} />
                </span>
              ))}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => run(c.id, () => toggleCollectionAction(c.id))}
              className={`rounded-full px-3 py-1 text-xs font-bold ${c.active ? "bg-mint-soft text-mint" : "bg-ink/5 text-ink-soft"}`}
              title={c.active ? "Clic para ocultar del catálogo" : "Clic para publicar"}
            >
              {c.active ? "● Publicada" : "○ Oculta"}
            </button>

            <div className="whitespace-nowrap">
              <Link href={`/admin/colecciones/${c.id}`} className="text-sm font-bold text-brand hover:underline">Editar</Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm(`¿Eliminar la colección “${c.name}”? Los productos no se borran.`)) run(c.id, () => deleteCollectionAction(c.id));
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
  );
}
