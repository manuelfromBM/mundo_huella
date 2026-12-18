"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { categories, minPrice, type Product } from "@/data/catalog";
import { formatCLP } from "@/lib/format";
import { deleteProductAction, toggleProductAction } from "@/app/admin/actions";
import { ProductThumb } from "@/components/admin/product-thumb";

type Tab = "todos" | "activos" | "ocultos" | "stock-bajo";

const tabs: { id: Tab; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Publicados" },
  { id: "ocultos", label: "Ocultos" },
  { id: "stock-bajo", label: "Stock bajo" },
];

const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;
const totalStock = (p: Product) => p.variants.reduce((acc, v) => acc + v.stock, 0);

export function ProductsTable({ products }: { products: Product[] }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("todos");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (query && !`${p.brand} ${p.name}`.toLowerCase().includes(query)) return false;
      if (tab === "activos") return p.active;
      if (tab === "ocultos") return !p.active;
      if (tab === "stock-bajo") return p.variants.some((v) => v.stock <= 5);
      return true;
    });
  }, [products, q, tab]);

  const run = (id: string, fn: () => Promise<void>) => {
    setPendingId(id);
    startTransition(async () => {
      await fn();
      setPendingId(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`chip shrink-0 !px-4 !py-1.5 ${tab === t.id ? "chip-active" : ""}`}>
              {t.label}
            </button>
          ))}
        </div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o marca…" className="input sm:max-w-xs" aria-label="Buscar productos" />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-line text-xs tracking-wider text-ink-soft uppercase">
            <tr>
              <th className="p-4">Producto</th>
              <th className="p-4">Categoría</th>
              <th className="p-4">Precio</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((p) => {
              const stock = totalStock(p);
              const busy = pendingId === p.id;
              return (
                <tr key={p.id} className={busy ? "opacity-50" : ""}>
                  <td className="p-4">
                    <Link href={`/admin/productos/${p.id}`} className="flex items-center gap-3 hover:text-brand">
                      <ProductThumb product={p} />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.name}</span>
                        <span className="text-xs text-ink-soft">{p.brand} · {p.variants.length} formato{p.variants.length > 1 ? "s" : ""}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="p-4 text-ink-soft">{categoryName(p.category)}</td>
                  <td className="p-4 font-semibold">{formatCLP(minPrice(p))}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${stock === 0 ? "bg-rose-soft text-rose" : p.variants.some((v) => v.stock <= 5) ? "bg-sun-soft text-ink" : "bg-mint-soft text-mint"}`}>
                      {stock}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(p.id, () => toggleProductAction(p.id))}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${p.active ? "bg-mint-soft text-mint" : "bg-ink/5 text-ink-soft"}`}
                      title={p.active ? "Clic para ocultar de la tienda" : "Clic para publicar"}
                    >
                      {p.active ? "● Publicado" : "○ Oculto"}
                    </button>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    {stock > 0 && (
                      <Link href={`/admin/ventas?producto=${p.id}`} className="mr-4 font-bold text-mint hover:underline">Vender</Link>
                    )}
                    <Link href={`/admin/productos/${p.id}`} className="font-bold text-brand hover:underline">Editar</Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (confirm(`¿Eliminar “${p.brand} ${p.name}”? Esta acción no se puede deshacer.`)) {
                          run(p.id, () => deleteProductAction(p.id));
                        }
                      }}
                      className="ml-4 font-semibold text-ink-soft hover:text-rose"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-10 text-center text-sm text-ink-soft">No hay productos que coincidan.</p>}
      </div>
    </div>
  );
}
