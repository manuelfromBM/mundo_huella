"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart, cart } from "@/lib/cart";
import { formatCLP } from "@/lib/format";
import { track } from "@/lib/track";
import { useUI } from "@/components/ui-state";
import { useCatalog } from "@/components/catalog-provider";
import { CartLines, FreeShippingProgress } from "@/components/cart/cart-lines";

export function CartDrawer() {
  const { cartOpen, closeCart } = useUI();
  const { lines, total, count } = useCart();
  const { products, settings } = useCatalog();

  useEffect(() => {
    if (!cartOpen) return;
    track("view_cart", { currency: "CLP", value: total });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // Solo al abrir/cerrar; no queremos re-trackear con cada cambio de total.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartOpen, closeCart]);

  // Venta cruzada: un snack de una especie que ya está en el carrito.
  const inCart = new Set(lines.map((l) => l.product.id));
  const species = new Set(lines.map((l) => l.product.species));
  const upsell = products.find((p) => p.category === "snacks" && species.has(p.species) && !inCart.has(p.id) && p.variants.length === 1);

  return (
    <div className={`fixed inset-0 z-50 ${cartOpen ? "" : "pointer-events-none"}`} inert={!cartOpen}>
      <div
        className={`absolute inset-0 bg-ink/40 transition-opacity ${cartOpen ? "opacity-100" : "opacity-0"}`}
        onClick={closeCart}
      />
      <aside
        role="dialog"
        aria-label="Carrito"
        className={`absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${
          cartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-2xl font-semibold">Tu carrito {count > 0 && <span className="text-ink-soft">({count})</span>}</h2>
          <button type="button" onClick={closeCart} className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-line" aria-label="Cerrar carrito">
            ✕
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="text-6xl">🐾</span>
            <p className="font-display text-xl">Tu carrito está vacío</p>
            <p className="text-sm text-ink-soft">Explora el catálogo y encuentra lo favorito de tu regalón.</p>
            <Link href="/catalogo" onClick={closeCart} className="btn-primary">Ver productos</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              <FreeShippingProgress total={total} threshold={settings.freeShippingFrom} />
              <CartLines lines={lines} onNavigate={closeCart} />
              {upsell && (
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-brand/40 bg-white p-3">
                  <span className="text-3xl">{upsell.emoji}</span>
                  <div className="flex-1 text-sm">
                    <p className="font-semibold">¿Un premio para tu regalón?</p>
                    <p className="text-ink-soft">{upsell.name} · {formatCLP(upsell.variants[0].price)}</p>
                  </div>
                  <button type="button" onClick={() => cart.add(upsell, upsell.variants[0])} className="rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white">
                    Agregar
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-3 border-t border-line bg-white px-6 py-5">
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>{formatCLP(total)}</span>
              </div>
              <p className="text-xs text-ink-soft">El costo de despacho se calcula en el siguiente paso.</p>
              <Link href="/carrito" onClick={closeCart} className="btn-whatsapp w-full">
                Continuar pedido por WhatsApp
              </Link>
              <button type="button" onClick={closeCart} className="w-full text-sm font-semibold text-ink-soft hover:text-ink">
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
