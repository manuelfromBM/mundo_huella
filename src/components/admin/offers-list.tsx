"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Collection, Product } from "@/data/catalog";
import { applyOffers, offerLabel, offerStatus, scopeLabels, targetName, todayInChile, type Offer, type OfferStatus } from "@/data/offers";
import { deleteOfferAction, toggleOfferAction } from "@/app/admin/actions";

export const statusStyles: Record<OfferStatus, { label: string; className: string }> = {
  vigente: { label: "● Vigente", className: "bg-mint-soft text-mint" },
  programada: { label: "◷ Programada", className: "bg-sky-soft text-sky" },
  vencida: { label: "✕ Vencida", className: "bg-ink/5 text-ink-soft" },
  pausada: { label: "○ Pausada", className: "bg-ink/5 text-ink-soft" },
};

const formatDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });

export function OffersList({ offers, products, collections }: { offers: Offer[]; products: Product[]; collections: Collection[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const today = todayInChile();
  const shop = products.filter((p) => p.active);

  const run = (id: string, fn: () => Promise<void>) => {
    setPendingId(id);
    startTransition(async () => {
      await fn();
      setPendingId(null);
    });
  };

  if (offers.length === 0) {
    return (
      <div className="card grid place-items-center gap-3 p-14 text-center">
        <span className="text-5xl">🏷️</span>
        <p className="font-display text-xl">Aún no tienes ofertas</p>
        <p className="max-w-md text-sm text-ink-soft">Crea una, por ejemplo “-15% en todo para gatos”, y actívala o páusala cuando quieras.</p>
        <Link href="/admin/ofertas/nueva" className="btn-primary mt-2">+ Crear oferta</Link>
      </div>
    );
  }

  return (
    <ul className="card divide-y divide-line">
      {offers.map((o) => {
        const busy = pendingId === o.id;
        const status = offerStatus(o, today);
        // Cuántos productos publicados toca (ignorando fechas y pausa, para mostrar el alcance).
        const affected = applyOffers(shop, [{ ...o, active: true, startsOn: undefined, endsOn: undefined }], collections, today).filter(
          (p) => p.offer?.id === o.id,
        ).length;
        const targets = o.scope === "all" ? "" : o.targets.map((t) => (o.scope === "products" ? products.find((p) => p.id === t)?.name ?? "—" : targetName(o.scope, t, collections)));
        return (
          <li key={o.id} className={`flex flex-wrap items-center gap-4 p-4 ${busy ? "opacity-50" : ""}`}>
            <span className="grid h-12 min-w-16 place-items-center rounded-2xl bg-rose-soft px-2 text-sm font-extrabold text-rose">{offerLabel(o)}</span>

            <Link href={`/admin/ofertas/${o.id}`} className="min-w-0 flex-1 hover:text-brand">
              <span className="block truncate font-semibold">{o.name}</span>
              <span className="block truncate text-xs text-ink-soft">
                {scopeLabels[o.scope]}
                {targets && `: ${targets.slice(0, 3).join(", ")}${targets.length > 3 ? ` y ${targets.length - 3} más` : ""}`} · {affected} producto{affected === 1 ? "" : "s"}
              </span>
              {(o.startsOn || o.endsOn) && (
                <span className="block text-xs text-ink-soft">
                  {o.startsOn ? `Desde ${formatDay(o.startsOn)}` : "Desde ya"} {o.endsOn ? `hasta ${formatDay(o.endsOn)}` : "sin fecha de término"}
                </span>
              )}
            </Link>

            <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[status].className}`}>{statusStyles[status].label}</span>

            <button
              type="button"
              disabled={busy}
              onClick={() => run(o.id, () => toggleOfferAction(o.id))}
              className={o.active ? "btn-ghost !px-4 !py-1.5 !text-xs" : "btn-primary !px-4 !py-1.5 !text-xs"}
            >
              {o.active ? "Pausar" : "Activar"}
            </button>

            <div className="whitespace-nowrap">
              <Link href={`/admin/ofertas/${o.id}`} className="text-sm font-bold text-brand hover:underline">Editar</Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm(`¿Eliminar la oferta “${o.name}”? Los precios vuelven a la normalidad.`)) run(o.id, () => deleteOfferAction(o.id));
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
