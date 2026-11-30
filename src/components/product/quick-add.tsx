"use client";

import Link from "next/link";
import type { Product } from "@/data/catalog";
import { cart } from "@/lib/cart";
import { useUI } from "@/components/ui-state";

/** Agregar directo si hay un solo formato; si hay varios, lleva a la ficha para elegir. */
export function QuickAdd({ product }: { product: Product }) {
  const { openCart } = useUI();

  if (product.variants.length > 1) {
    return (
      <Link
        href={`/producto/${product.slug}`}
        className="rounded-full bg-ink/5 px-4 py-2 text-xs font-bold text-ink transition hover:bg-ink hover:text-white"
      >
        Elegir formato
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        cart.add(product, product.variants[0]);
        openCart();
      }}
      className="grid size-10 place-items-center rounded-full bg-brand text-xl font-bold text-white shadow-md shadow-brand/30 transition hover:bg-brand-dark"
      aria-label={`Agregar ${product.name} al carrito`}
    >
      +
    </button>
  );
}
