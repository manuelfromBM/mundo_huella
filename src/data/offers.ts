/**
 * Ofertas creadas desde el panel. Sin dependencias de servidor: se puede importar desde el cliente.
 * applyOffers() es la única regla de precios: la tienda y el pedido por WhatsApp
 * usan los productos que devuelve.
 */
import { categories, speciesList, type Collection, type Product } from "@/data/catalog";

export const OFFER_KINDS = ["percent", "amount"] as const;
export const OFFER_SCOPES = ["all", "products", "collections", "categories", "brands", "species"] as const;

export type OfferKind = (typeof OFFER_KINDS)[number];
export type OfferScope = (typeof OFFER_SCOPES)[number];

export type Offer = {
  id: string;
  name: string;
  kind: OfferKind;
  /** % de descuento (1–90) o monto en pesos a descontar por unidad. */
  value: number;
  scope: OfferScope;
  /** Ids según el alcance: productos, colecciones, categorías, marcas o especies. Vacío si scope = "all". */
  targets: string[];
  /** Interruptor manual. */
  active: boolean;
  /** Fechas opcionales (YYYY-MM-DD, hora de Chile, ambas inclusive). */
  startsOn?: string;
  endsOn?: string;
};

export const scopeLabels: Record<OfferScope, string> = {
  all: "Toda la tienda",
  products: "Productos específicos",
  collections: "Colecciones",
  categories: "Categorías",
  brands: "Marcas",
  species: "Tipo de mascota",
};

/** Fecha de hoy en Chile como YYYY-MM-DD. */
export function todayInChile(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(now);
}

export type OfferStatus = "vigente" | "programada" | "vencida" | "pausada";

export function offerStatus(offer: Offer, today = todayInChile()): OfferStatus {
  if (!offer.active) return "pausada";
  if (offer.endsOn && today > offer.endsOn) return "vencida";
  if (offer.startsOn && today < offer.startsOn) return "programada";
  return "vigente";
}

export function offerLabel(offer: Pick<Offer, "kind" | "value">) {
  return offer.kind === "percent" ? `-${offer.value}%` : `-$${offer.value.toLocaleString("es-CL")}`;
}

/** Nombre legible de un destino según el alcance (para el panel). */
export function targetName(scope: OfferScope, id: string, collections: Pick<Collection, "id" | "name">[] = []) {
  if (scope === "categories") return categories.find((c) => c.id === id)?.name ?? id;
  if (scope === "species") return speciesList.find((s) => s.id === id)?.name ?? id;
  if (scope === "collections") return collections.find((c) => c.id === id)?.name ?? "(colección eliminada)";
  return id;
}

function appliesTo(offer: Offer, product: Product, collectionsOf: Map<string, Set<string>>) {
  const t = offer.targets;
  switch (offer.scope) {
    case "all":
      return true;
    case "products":
      return t.includes(product.id);
    case "categories":
      return t.includes(product.category);
    case "brands":
      return t.includes(product.brand);
    case "species":
      return t.includes(product.species);
    case "collections":
      return t.some((cid) => collectionsOf.get(cid)?.has(product.id));
  }
}

function discounted(price: number, offer: Offer) {
  const next = offer.kind === "percent" ? Math.round((price * (100 - offer.value)) / 100) : price - offer.value;
  // Un descuento que deja el precio en 0 o menos no se aplica (sería un error de carga).
  return next > 0 && next < price ? next : price;
}

/**
 * Aplica a cada producto la oferta vigente que más le descuenta (no se acumulan).
 * El precio original pasa a ser el precio "antes" (compareAt) y el producto lleva el badge "Oferta".
 */
export function applyOffers(products: Product[], offers: Offer[], collections: Collection[], today = todayInChile()): Product[] {
  const live = offers.filter((o) => offerStatus(o, today) === "vigente");
  if (live.length === 0) return products;

  const collectionsOf = new Map(collections.map((c) => [c.id, new Set(c.productIds)]));

  return products.map((product) => {
    let best: { offer: Offer; saving: number } | undefined;
    for (const offer of live) {
      if (!appliesTo(offer, product, collectionsOf)) continue;
      const saving = product.variants.reduce((acc, v) => acc + v.price - discounted(v.price, offer), 0);
      if (saving > 0 && (!best || saving > best.saving)) best = { offer, saving };
    }
    if (!best) return product;

    const { offer } = best;
    return {
      ...product,
      badge: "Oferta",
      offer: { id: offer.id, name: offer.name, label: offerLabel(offer) },
      variants: product.variants.map((v) => {
        const price = discounted(v.price, offer);
        if (price === v.price) return v;
        return { ...v, price, compareAt: Math.max(v.compareAt ?? 0, v.price) };
      }),
    };
  });
}
