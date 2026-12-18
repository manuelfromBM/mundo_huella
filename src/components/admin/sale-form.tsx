"use client";

import { useActionState, useMemo, useState } from "react";
import type { Product, Variant } from "@/data/catalog";
import { registerSaleAction } from "@/app/admin/actions";
import { formatCLP } from "@/lib/format";
import { Field, FormMessage } from "@/components/admin/form-ui";
import { ProductThumb } from "@/components/admin/product-thumb";
import type { FormState } from "@/server/schemas";

/**
 * Registrar una venta hecha fuera de la web (local, WhatsApp, etc.): descuenta stock y queda en el historial.
 * `products` llega con las ofertas vigentes aplicadas, así el precio sugerido es el que ve el cliente.
 */
export function SaleForm({ products, initialProductId }: { products: Product[]; initialProductId?: string }) {
  const initialProduct = products.find((p) => p.id === initialProductId);
  const initialVariant = initialProduct && autoVariant(initialProduct);

  const [productId, setProductId] = useState(initialProduct?.id ?? "");
  const [variantId, setVariantId] = useState(initialVariant?.id ?? "");
  const [qty, setQty] = useState("1");
  const [unitPrice, setUnitPrice] = useState(initialVariant ? String(initialVariant.price) : "");
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");

  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await registerSaleAction(prev, fd);
    if (res.ok) {
      setQty("1");
      setNote("");
    }
    return res;
  }, {});
  const err = state.errors ?? {};

  const product = products.find((p) => p.id === productId);
  const variant = product?.variants.find((v) => v.id === variantId);

  const matches = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => !query || `${p.brand} ${p.name}`.toLowerCase().includes(query)).slice(0, 8);
  }, [products, q]);

  const selectVariant = (v: Variant) => {
    setVariantId(v.id);
    setUnitPrice(String(v.price));
  };

  const selectProduct = (p: Product) => {
    setProductId(p.id);
    const auto = autoVariant(p);
    if (auto) selectVariant(auto);
    else {
      setVariantId("");
      setUnitPrice("");
    }
  };

  const clearProduct = () => {
    setProductId("");
    setVariantId("");
    setUnitPrice("");
    setQ("");
  };

  const qtyNum = Number(qty);
  const priceNum = Number(unitPrice);
  const total = Number.isInteger(qtyNum) && qtyNum > 0 && unitPrice !== "" && priceNum >= 0 ? qtyNum * priceNum : null;
  const overStock = variant ? qtyNum > variant.stock : false;

  return (
    <form action={action} className="card space-y-5 p-5 sm:p-6">
      <input type="hidden" name="variantId" value={variantId} />

      {/* 1. Producto */}
      {product ? (
        <div className="flex items-center gap-3 rounded-2xl bg-cream p-3">
          <ProductThumb product={product} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{product.name}</p>
            <p className="text-xs text-ink-soft">{product.brand}{!product.active && " · oculto en la tienda"}</p>
          </div>
          <button type="button" onClick={clearProduct} className="text-sm font-semibold text-ink-soft hover:text-ink">
            Cambiar
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <Field label="Producto vendido" error={err.variantId}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre o marca…" className="input" autoFocus />
          </Field>
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {matches.map((p) => {
              const stock = p.variants.reduce((acc, v) => acc + v.stock, 0);
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => selectProduct(p)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-cream">
                    <ProductThumb product={p} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.name}</span>
                      <span className="text-xs text-ink-soft">{p.brand}</span>
                    </span>
                    <span className={`text-xs font-bold ${stock === 0 ? "text-rose" : "text-ink-soft"}`}>{stock} en stock</span>
                  </button>
                </li>
              );
            })}
            {matches.length === 0 && <li className="p-4 text-center text-sm text-ink-soft">No hay productos que coincidan.</li>}
          </ul>
        </div>
      )}

      {/* 2. Formato */}
      {product && (
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-ink">Formato</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => selectVariant(v)}
                disabled={v.stock === 0}
                aria-pressed={v.id === variantId}
                className={`chip disabled:opacity-40 ${v.id === variantId ? "chip-active" : ""}`}
              >
                {v.label} · {v.stock === 0 ? "sin stock" : `${v.stock} disp.`}
              </button>
            ))}
          </div>
          {err.variantId && <p className="mt-1 text-xs font-semibold text-rose">{err.variantId}</p>}
        </fieldset>
      )}

      {/* 3. Cantidad, precio y nota */}
      {variant && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cantidad" error={err.qty ?? (overStock ? `Solo hay ${variant.stock}` : undefined)}>
              <div className="flex items-center gap-2">
                <button type="button" className="btn-ghost !px-4" onClick={() => setQty(String(Math.max(1, (qtyNum || 1) - 1)))} aria-label="Restar">−</button>
                <input name="qty" type="number" min={1} max={variant.stock} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} className="input text-center" />
                <button type="button" className="btn-ghost !px-4" onClick={() => setQty(String((qtyNum || 0) + 1))} aria-label="Sumar">+</button>
              </div>
            </Field>
            <Field label="Precio unitario" error={err.unitPrice} hint="Precio actual de la tienda. Cámbialo si hiciste descuento.">
              <input name="unitPrice" type="number" min={0} inputMode="numeric" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="input" />
            </Field>
          </div>
          <Field label="Nota (opcional)" error={err.note} hint="Ej.: cliente, medio de pago, venta en local…">
            <input name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className="input" />
          </Field>
        </>
      )}

      <FormMessage state={state} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-sm text-ink-soft">
          Total: <strong className="text-lg text-ink">{total !== null ? formatCLP(total) : "—"}</strong>
        </p>
        <button type="submit" disabled={pending || !variant || overStock || total === null} className="btn-primary">
          {pending ? "Registrando…" : "Registrar venta"}
        </button>
      </div>
    </form>
  );
}

/** Si el producto tiene un solo formato (o uno solo con stock), se elige de inmediato. */
function autoVariant(p: Product): Variant | undefined {
  const withStock = p.variants.filter((v) => v.stock > 0);
  return p.variants.length === 1 ? p.variants[0] : withStock.length === 1 ? withStock[0] : undefined;
}
