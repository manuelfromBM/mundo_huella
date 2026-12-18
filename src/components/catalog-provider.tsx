"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Settings } from "@/data/settings";

type Catalog = { settings: Settings };

const Ctx = createContext<Catalog | null>(null);

/** Entrega a los componentes cliente los ajustes del negocio leídos en el servidor. */
export function CatalogProvider({ settings, children }: Catalog & { children: ReactNode }) {
  return <Ctx.Provider value={{ settings }}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCatalog debe usarse dentro de <CatalogProvider>");
  return ctx;
}
