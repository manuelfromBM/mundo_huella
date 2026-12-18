"use client";

import { useState, useTransition } from "react";
import { voidSaleAction } from "@/app/admin/actions";
import { formatCLP } from "@/lib/format";
import type { Sale } from "@/server/store";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("es-CL", { timeZone: "America/Santiago", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function SalesList({ sales }: { sales: Sale[] }) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const voidSale = (s: Sale) => {
    if (!confirm(`¿Anular la venta de ${s.qty} x ${s.productName} (${s.variantLabel})? Las unidades vuelven al stock.`)) return;
    setPendingId(s.id);
    startTransition(async () => {
      await voidSaleAction(s.id);
      setPendingId(null);
    });
  };

  if (sales.length === 0) {
    return (
      <div className="card grid place-items-center gap-2 p-12 text-center">
        <span className="text-4xl">🧾</span>
        <p className="font-display text-lg">Aún no registras ventas</p>
        <p className="text-sm text-ink-soft">Cuando vendas algo, regístralo arriba y el stock se descuenta solo.</p>
      </div>
    );
  }

  return (
    <ul className="card divide-y divide-line">
      {sales.map((s) => (
        <li key={s.id} className={`flex flex-wrap items-center gap-x-4 gap-y-1 p-4 ${pendingId === s.id ? "opacity-50" : ""}`}>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              {s.qty} x {s.productName} <span className="font-normal text-ink-soft">· {s.variantLabel}</span>
            </p>
            <p className="truncate text-xs text-ink-soft">
              {formatDate(s.createdAt)} · {formatCLP(s.unitPrice)} c/u{s.note && ` · ${s.note}`}
            </p>
          </div>
          <span className="font-bold">{formatCLP(s.qty * s.unitPrice)}</span>
          <button type="button" disabled={pendingId === s.id} onClick={() => voidSale(s)} className="text-sm font-semibold text-ink-soft hover:text-rose">
            Anular
          </button>
        </li>
      ))}
    </ul>
  );
}
