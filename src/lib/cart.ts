"use client";

import { useSyncExternalStore } from "react";
import { findVariant, type Product, type Variant } from "@/data/catalog";
import { useCatalog } from "@/components/catalog-provider";
import { track } from "@/lib/track";

export type CartItem = { variantId: string; qty: number };

const KEY = "mh-cart-v1";
const EMPTY: CartItem[] = [];

let items: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
    items = Array.isArray(parsed) ? parsed.filter((i) => typeof i.variantId === "string" && i.qty > 0) : EMPTY;
  } catch {
    items = EMPTY;
  }
}

function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* modo privado o storage bloqueado: el carrito sigue en memoria */
  }
  listeners.forEach((l) => l());
}

export const cart = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    load();
    return items;
  },
  getServerSnapshot() {
    return EMPTY;
  },
  add(product: Product, variant: Variant, qty = 1) {
    load();
    const existing = items.find((i) => i.variantId === variant.id);
    const next = existing
      ? items.map((i) => (i.variantId === variant.id ? { ...i, qty: i.qty + qty } : i))
      : [...items, { variantId: variant.id, qty }];
    commit(next);
    track("add_to_cart", {
      currency: "CLP",
      value: variant.price * qty,
      items: [{ item_id: variant.id, item_name: product.name, item_brand: product.brand, item_variant: variant.label, quantity: qty }],
    });
  },
  setQty(variantId: string, qty: number) {
    if (qty <= 0) return cart.remove(variantId);
    commit(items.map((i) => (i.variantId === variantId ? { ...i, qty } : i)));
  },
  remove(variantId: string) {
    commit(items.filter((i) => i.variantId !== variantId));
    track("remove_from_cart", { item_id: variantId });
  },
  clear() {
    commit(EMPTY);
  },
};

export type CartLine = { product: Product; variant: Variant; qty: number; subtotal: number };

/** Carrito resuelto contra el catálogo actual: si un producto se desactiva o elimina, desaparece del carrito. */
export function useCart() {
  const { products } = useCatalog();
  const raw = useSyncExternalStore(cart.subscribe, cart.getSnapshot, cart.getServerSnapshot);
  const lines: CartLine[] = raw.flatMap((item) => {
    const found = findVariant(products, item.variantId);
    return found ? [{ ...found, qty: item.qty, subtotal: found.variant.price * item.qty }] : [];
  });
  const count = lines.reduce((acc, l) => acc + l.qty, 0);
  const total = lines.reduce((acc, l) => acc + l.subtotal, 0);
  return { lines, count, total };
}
