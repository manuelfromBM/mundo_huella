"use client";

import Link from "next/link";
import { cart, type CartLine } from "@/lib/cart";
import { formatCLP } from "@/lib/format";

export function CartLines({ lines, onNavigate }: { lines: CartLine[]; onNavigate?: () => void }) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((l) => (
        <li key={l.variant.id} className="flex gap-4 py-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-soft text-3xl" aria-hidden>
            {l.product.emoji}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Link href={`/producto/${l.product.slug}`} onClick={onNavigate} className="truncate font-semibold text-ink hover:text-brand">
              {l.product.brand} {l.product.name}
            </Link>
            <span className="text-xs text-ink-soft">{l.variant.label} · {formatCLP(l.variant.price)} c/u</span>
            <div className="mt-1 flex items-center justify-between">
              <div className="flex items-center gap-1 rounded-full border border-line bg-white">
                <button type="button" className="size-8 font-bold" onClick={() => cart.setQty(l.variant.id, l.qty - 1)} aria-label="Restar">−</button>
                <span className="w-6 text-center text-sm font-bold">{l.qty}</span>
                <button type="button" className="size-8 font-bold" onClick={() => cart.setQty(l.variant.id, l.qty + 1)} aria-label="Sumar">+</button>
              </div>
              <span className="font-bold">{formatCLP(l.subtotal)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => cart.remove(l.variant.id)}
            className="self-start text-sm text-ink-soft hover:text-brand"
            aria-label={`Quitar ${l.product.name}`}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Barra de progreso hacia el despacho gratis: incentivo clásico para subir el ticket promedio. */
export function FreeShippingProgress({ total, threshold }: { total: number; threshold: number }) {
  const missing = Math.max(0, threshold - total);
  const pct = Math.min(100, Math.round((total / threshold) * 100));
  return (
    <div className="rounded-2xl bg-mint-soft p-4">
      <p className="text-sm font-semibold text-ink">
        {missing > 0 ? (
          <>Te faltan <strong className="text-mint">{formatCLP(missing)}</strong> para despacho gratis 🚚</>
        ) : (
          <>¡Tienes <strong className="text-mint">despacho gratis</strong>! 🎉</>
        )}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
