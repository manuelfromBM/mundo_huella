import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { applyOffers } from "@/data/offers";
import { listCollections, listOffers, listProducts, readSettings } from "@/server/store";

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

/**
 * Solo productos activos, con las ofertas vigentes ya aplicadas: lo que ve (y paga) el público.
 * Las fechas de inicio/fin se evalúan al regenerar la caché, así que una oferta programada
 * aparece o termina con unos minutos de margen.
 */
export async function getShopProducts() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const products = (await getAllProducts()).filter((p) => p.active);
  const [offers, collections] = await Promise.all([listOffers(), listCollections()]);
  return applyOffers(products, offers, collections);
}

export async function getShopProduct(slug: string) {
  return (await getShopProducts()).find((p) => p.slug === slug);
}

/**
 * Colecciones visibles con sus productos ya resueltos (solo productos activos).
 * Usa el mismo tag que el catálogo: borrar u ocultar un producto también cambia las colecciones.
 */
export async function getShopCollections() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const [shop, collections] = await Promise.all([getShopProducts(), listCollections()]);
  const products = new Map(shop.map((p) => [p.id, p]));
  return collections
    .filter((c) => c.active)
    .map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, products: c.productIds.flatMap((id) => products.get(id) ?? []) }))
    .filter((c) => c.products.length > 0);
}

export type ShopCollection = Awaited<ReturnType<typeof getShopCollections>>[number];

export async function getSettings() {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("minutes");
  return readSettings();
}
