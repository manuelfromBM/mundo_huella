"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Product } from "@/data/catalog";
import type { Settings } from "@/data/settings";

type Catalog = { products: Product[]; settings: Settings };

const Ctx = createContext<Catalog | null>(null);

/** Entrega a los componentes cliente (carrito, checkout) el catálogo y los ajustes leídos en el servidor. */
export function CatalogProvider({ products, settings, children }: Catalog & { children: ReactNode }) {
  return <Ctx.Provider value={{ products, settings }}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCatalog debe usarse dentro de <CatalogProvider>");
  return ctx;
}
