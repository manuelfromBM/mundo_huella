/**
 * Tipos y taxonomía del catálogo. Sin dependencias de servidor: se puede importar desde el cliente.
 * Los productos en sí viven en la base de datos (ver src/server/store.ts).
 */

export const SPECIES = ["perro", "gato", "otros"] as const;
export const STAGES = ["cachorro", "adulto", "senior", "todas"] as const;
export const CATEGORIES = ["alimento-seco", "alimento-humedo", "snacks", "accesorios", "higiene"] as const;
export const BADGES = ["Más vendido", "Oferta", "Nuevo", "Premium"] as const;
/** Etiquetas que se ponen a mano. "Oferta" no: la pone sola una oferta vigente del panel de Ofertas. */
export const MANUAL_BADGES = ["Más vendido", "Nuevo", "Premium"] as const;
export const TONES = ["orange", "mint", "sun", "sky", "rose"] as const;

export type Species = (typeof SPECIES)[number];
export type Stage = (typeof STAGES)[number];
export type CategoryId = (typeof CATEGORIES)[number];
export type Badge = (typeof BADGES)[number];
export type Tone = (typeof TONES)[number];

export type Variant = {
  id: string;
  label: string;
  price: number;
  /** Precio "antes", para mostrar descuento. */
  compareAt?: number;
  stock: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  species: Species;
  stage: Stage;
  category: CategoryId;
  description: string;
  highlights: string[];
  variants: Variant[];
  badge?: Badge;
  /** Oferta del panel aplicada en la tienda (la calcula applyOffers, no se guarda en el producto). */
  offer?: { id: string; name: string; label: string };
  featured?: boolean;
  /** Si es false, no aparece en la tienda. */
  active: boolean;
  /** URL de la foto subida desde el panel (Cloudinary). */
  image?: string;
  /** Placeholder visual cuando no hay foto. */
  emoji: string;
  tone: Tone;
};

/** Fila del catálogo armada a mano desde el panel (ej. "Todo para gatos"). */
export type Collection = {
  id: string;
  name: string;
  emoji: string;
  /** Si es false, no aparece en la tienda. */
  active: boolean;
  /** Productos en el orden en que se muestran. */
  productIds: string[];
};

export const categories:{ id: CategoryId; name: string; emoji: string; blurb: string }[] = [
  { id: "alimento-seco", name: "Alimento seco", emoji: "🥣", blurb: "Sacos de 1 a 20 kg" },
  { id: "alimento-humedo", name: "Alimento húmedo", emoji: "🥫", blurb: "Latas y sobres" },
  { id: "snacks", name: "Snacks y premios", emoji: "🦴", blurb: "Para entrenar y regalonear" },
  { id: "higiene", name: "Higiene", emoji: "🧼", blurb: "Arena, shampoo y más" },
  { id: "accesorios", name: "Accesorios", emoji: "🎾", blurb: "Platos, juguetes, correas" },
];

export const speciesList: { id: Species; name: string; emoji: string }[] = [
  { id: "perro", name: "Perros", emoji: "🐶" },
  { id: "gato", name: "Gatos", emoji: "🐱" },
  { id: "otros", name: "Otras mascotas", emoji: "🐰" },
];

export const stages: { id: Stage; name: string }[] = [
  { id: "cachorro", name: "Cachorro" },
  { id: "adulto", name: "Adulto" },
  { id: "senior", name: "Senior" },
  { id: "todas", name: "Todas las edades" },
];

export const toneNames: Record<Tone, string> = {
  orange: "Naranjo",
  mint: "Menta",
  sun: "Amarillo",
  sky: "Celeste",
  rose: "Rosado",
};

export function minPrice(product: Product) {
  return Math.min(...product.variants.map((v) => v.price));
}

export function findVariant(products: Product[], variantId: string) {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return undefined;
}

export function brandsOf(products: Product[]) {
  return Array.from(new Set(products.map((p) => p.brand))).sort((a, b) => a.localeCompare(b, "es"));
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
