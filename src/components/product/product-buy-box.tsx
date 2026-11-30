"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/data/catalog";
import { cart } from "@/lib/cart";
import { discountPercent, formatCLP } from "@/lib/format";
import { track } from "@/lib/track";
import { waLink } from "@/lib/whatsapp";
import { useUI } from "@/components/ui-state";
import { useCatalog } from "@/components/catalog-provider";

export function ProductBuyBox({ product }: { product: Product }) {
  const [variantId, setVariantId] = useState(product.variants[0].id);
  const [qty, setQty] = useState(1);
  const { openCart } = useUI();
  const { settings } = useCatalog();
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const pct = discountPercent(variant.price, variant.compareAt);
  const lowStock = variant.stock > 0 && variant.stock <= 5;

  useEffect(() => {
    track("view_item", { currency: "CLP", value: product.variants[0].price, items: [{ item_id: product.id, item_name: product.name }] });
  }, [product]);

  const directMessage = `¡Hola! 🐾 Me interesa ${qty} x ${product.brand} ${product.name} (${variant.label}). ¿Está disponible?`;

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3">
        <span className="text-4xl font-extrabold text-ink">{formatCLP(variant.price)}</span>
        {variant.compareAt && (
          <>
            <span className="pb-1 text-lg text-ink-soft line-through">{formatCLP(variant.compareAt)}</span>
            <span className="mb-1 rounded-full bg-rose px-2 py-0.5 text-xs font-bold text-white">-{pct}%</span>
          </>
        )}
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-bold text-ink">Formato</legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariantId(v.id)}
              className={`chip ${v.id === variantId ? "chip-active" : ""}`}
              aria-pressed={v.id === variantId}
            >
              {v.label}
            </button>
          ))}
        </div>
      </fieldset>

      <p className={`text-sm font-semibold ${lowStock ? "text-brand" : "text-mint"}`}>
        {variant.stock === 0 ? "Sin stock por ahora" : lowStock ? `🔥 ¡Quedan solo ${variant.stock}!` : "✓ Disponible para entrega hoy"}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex items-center justify-between rounded-full border border-line bg-white px-2 sm:w-36">
          <button type="button" className="size-10 text-xl font-bold" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Restar">
            −
          </button>
          <span className="font-bold" aria-live="polite">{qty}</span>
          <button type="button" className="size-10 text-xl font-bold" onClick={() => setQty((q) => q + 1)} aria-label="Sumar">
            +
          </button>
        </div>
        <button
          type="button"
          className="btn-primary flex-1"
          disabled={variant.stock === 0}
          onClick={() => {
            cart.add(product, variant, qty);
            openCart();
          }}
        >
          Agregar al carrito · {formatCLP(variant.price * qty)}
        </button>
      </div>

      <a
        href={waLink(settings.whatsapp, directMessage)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("whatsapp_contact", { source: "product", item_id: product.id })}
        className="btn-whatsapp w-full"
      >
        Consultar por WhatsApp
      </a>
    </div>
  );
}
