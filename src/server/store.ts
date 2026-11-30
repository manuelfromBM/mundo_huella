import "server-only";
import type { Badge, CategoryId, Product, Species, Stage, Tone, Variant } from "@/data/catalog";
import type { Settings } from "@/data/settings";
import { seedSettings } from "@/data/seed";
import { getDb, insertProducts, writeSettingsRows } from "@/server/db";

/**
 * Acceso a datos sobre SQLite. Es la única capa que conoce SQL:
 * las páginas y Server Actions trabajan con los tipos Product / Settings.
 */

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  species: Species;
  stage: Stage;
  category: CategoryId;
  description: string;
  highlights: string;
  badge: Badge | null;
  featured: 0 | 1;
  active: 0 | 1;
  image: string | null;
  emoji: string;
  tone: Tone;
};

type VariantRow = { id: string; product_id: string; label: string; price: number; compare_at: number | null; stock: number };

const toVariant = (r: VariantRow): Variant => ({
  id: r.id,
  label: r.label,
  price: r.price,
  ...(r.compare_at != null && { compareAt: r.compare_at }),
  stock: r.stock,
});

const toProduct = (r: ProductRow, variants: Variant[]): Product => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  brand: r.brand,
  species: r.species,
  stage: r.stage,
  category: r.category,
  description: r.description,
  highlights: JSON.parse(r.highlights) as string[],
  ...(r.badge && { badge: r.badge }),
  featured: r.featured === 1,
  active: r.active === 1,
  ...(r.image && { image: r.image }),
  emoji: r.emoji,
  tone: r.tone,
  variants,
});

/* ───────────── Productos ───────────── */

export function listProducts(): Product[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM products ORDER BY position, created_at").all() as ProductRow[];
  const variants = db.prepare("SELECT * FROM variants ORDER BY product_id, position").all() as VariantRow[];

  const byProduct = new Map<string, Variant[]>();
  for (const v of variants) {
    const list = byProduct.get(v.product_id) ?? [];
    list.push(toVariant(v));
    byProduct.set(v.product_id, list);
  }
  return rows.map((r) => toProduct(r, byProduct.get(r.id) ?? []));
}

export function getProductById(id: string): Product | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as ProductRow | undefined;
  if (!row) return undefined;
  const variants = db.prepare("SELECT * FROM variants WHERE product_id = ? ORDER BY position").all(id) as VariantRow[];
  return toProduct(row, variants.map(toVariant));
}

/** Slug libre: agrega -2, -3… si ya existe. */
function uniqueSlug(base: string, exceptId?: string) {
  const taken = getDb().prepare("SELECT 1 FROM products WHERE slug = ? AND id IS NOT ?");
  const root = base || "producto";
  let slug = root;
  for (let i = 2; taken.get(slug, exceptId ?? null); i++) slug = `${root}-${i}`;
  return slug;
}

/** Crea el producto al inicio del listado. El slug se calcula dentro de la misma transacción. */
export function createProduct(product: Omit<Product, "slug">, baseSlug: string): Product {
  const db = getDb();
  return db
    .transaction(() => {
      const { min } = db.prepare("SELECT COALESCE(MIN(position), 0) AS min FROM products").get() as { min: number };
      const created = { ...product, slug: uniqueSlug(baseSlug) };
      insertProducts(db, [created], min - 1);
      return created;
    })
    .immediate();
}

/** Actualiza datos y reemplaza los formatos (los ids existentes se conservan: los carritos los usan). */
export function updateProduct(product: Product) {
  const db = getDb();
  db.transaction(() => {
    const { changes } = db
      .prepare(
        `UPDATE products SET name=@name, brand=@brand, species=@species, stage=@stage, category=@category,
           description=@description, highlights=@highlights, badge=@badge, featured=@featured, active=@active,
           image=@image, emoji=@emoji, tone=@tone, updated_at=datetime('now')
         WHERE id=@id`,
      )
      .run({
        ...product,
        highlights: JSON.stringify(product.highlights),
        badge: product.badge ?? null,
        featured: product.featured ? 1 : 0,
        active: product.active ? 1 : 0,
        image: product.image ?? null,
      });
    if (changes === 0) throw new Error("PRODUCT_NOT_FOUND");

    db.prepare("DELETE FROM variants WHERE product_id = ?").run(product.id);
    const insert = db.prepare(
      "INSERT INTO variants (id, product_id, label, price, compare_at, stock, position) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    product.variants.forEach((v, i) => insert.run(v.id, product.id, v.label, v.price, v.compareAt ?? null, v.stock, i));
  })();
}

/** Elimina el producto (y sus formatos, por ON DELETE CASCADE). Devuelve la foto para borrarla del disco. */
export function deleteProduct(id: string): string | undefined {
  const row = getDb().prepare("DELETE FROM products WHERE id = ? RETURNING image").get(id) as { image: string | null } | undefined;
  return row?.image ?? undefined;
}

export function toggleProductActive(id: string) {
  getDb().prepare("UPDATE products SET active = 1 - active, updated_at = datetime('now') WHERE id = ?").run(id);
}

export function setVariantStock(variantId: string, stock: number) {
  return getDb().prepare("UPDATE variants SET stock = ? WHERE id = ?").run(stock, variantId).changes > 0;
}

/* ───────────── Ajustes ───────────── */

export function readSettings(): Settings {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const stored = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
  // Mezcla con los valores por defecto para tolerar campos nuevos.
  return { ...seedSettings, ...stored } as Settings;
}

export function saveSettings(settings: Settings) {
  const db = getDb();
  db.transaction(() => writeSettingsRows(db, settings))();
}
