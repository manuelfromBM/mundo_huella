import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { listProducts, readSettings } from "@/server/store";

export const CATALOG_TAG = "catalog";
export const SETTINGS_TAG = "settings";

/**
 * Lecturas cacheadas de la TIENDA: se prerenderiza con estos datos y el panel
 * invalida los tags con updateTag() al guardar, así esos cambios se ven al instante.
 *
 * cacheLife("minutes") es la red de seguridad para cambios hechos fuera del panel
 * (base distinta a la del build, respaldo restaurado, edición manual): aparecen en ~1 minuto.
 *
 * El panel NO usa estas funciones: lee directo de src/server/store.ts, siempre fresco.
 */
export async function getAllProducts() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  return listProducts();
}

/** Solo productos activos: lo que ve el público. */
export async function getShopProducts() {
  return (await getAllProducts()).filter((p) => p.active);
}

export async function getShopProduct(slug: string) {
  return (await getShopProducts()).find((p) => p.slug === slug);
}

export async function getSettings() {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("minutes");
  return readSettings();
}
