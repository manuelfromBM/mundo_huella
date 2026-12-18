import "server-only";
import type { Badge, CategoryId, Collection, Product, Species, Stage, Tone, Variant } from "@/data/catalog";
import type { Offer, OfferKind, OfferScope } from "@/data/offers";
import type { Settings } from "@/data/settings";
import type { CustomerPhoto } from "@/data/showcase";
import { seedSettings } from "@/data/seed";
import { getDb, insertProducts, insertVariants, transaction, writeSettingsRows, type Queryable } from "@/server/db";

/**
 * Acceso a datos sobre Postgres (Neon). Es la única capa que conoce SQL:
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
  highlights: string[];
  badge: Badge | null;
  featured: boolean;
  active: boolean;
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
  highlights: r.highlights,
  ...(r.badge && { badge: r.badge }),
  featured: r.featured,
  active: r.active,
  ...(r.image && { image: r.image }),
  emoji: r.emoji,
  tone: r.tone,
  variants,
});

/* ───────────── Productos ───────────── */

export async function listProducts(): Promise<Product[]> {
  const db = await getDb();
  const [products, variants] = await Promise.all([
    db.query<ProductRow>("SELECT * FROM products ORDER BY position, created_at"),
    db.query<VariantRow>("SELECT * FROM variants ORDER BY product_id, position"),
  ]);

  const byProduct = new Map<string, Variant[]>();
  for (const v of variants.rows) {
    const list = byProduct.get(v.product_id) ?? [];
    list.push(toVariant(v));
    byProduct.set(v.product_id, list);
  }
  return products.rows.map((r) => toProduct(r, byProduct.get(r.id) ?? []));
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const db = await getDb();
  const [product, variants] = await Promise.all([
    db.query<ProductRow>("SELECT * FROM products WHERE id = $1", [id]),
    db.query<VariantRow>("SELECT * FROM variants WHERE product_id = $1 ORDER BY position", [id]),
  ]);
  const row = product.rows[0];
  return row && toProduct(row, variants.rows.map(toVariant));
}

/** Slug libre: agrega -2, -3… si ya existe. */
async function uniqueSlug(db: Queryable, base: string, exceptId?: string) {
  const root = base || "producto";
  const { rows } = await db.query<{ slug: string }>(
    "SELECT slug FROM products WHERE (slug = $1 OR slug LIKE $2) AND id IS DISTINCT FROM $3",
    [root, `${root}-%`, exceptId ?? null],
  );
  const taken = new Set(rows.map((r) => r.slug));
  let slug = root;
  for (let i = 2; taken.has(slug); i++) slug = `${root}-${i}`;
  return slug;
}

/** Crea el producto al inicio del listado. El slug se calcula dentro de la misma transacción. */
export async function createProduct(product: Omit<Product, "slug">, baseSlug: string): Promise<Product> {
  return transaction(async (db) => {
    // Serializa altas simultáneas: evita dos productos con el mismo slug o posición.
    await db.query("LOCK TABLE products IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query<{ min: number }>("SELECT COALESCE(MIN(position), 0)::int AS min FROM products");
    const created = { ...product, slug: await uniqueSlug(db, baseSlug) };
    await insertProducts(db, [created], rows[0].min - 1);
    return created;
  });
}

/**
 * Actualiza datos y reemplaza los formatos (los ids existentes se conservan).
 *
 * Stock: para los formatos que ya existían y vienen en `baseStocks` (el stock que mostraba el formulario
 * al abrirse), se guarda stock_actual + (stock_del_formulario - base). Así, si mientras editabas se
 * registró una venta, no se pierde: si no tocaste el stock queda el actual, y si sumaste 5 se suman 5.
 */
export async function updateProduct(product: Product, baseStocks = new Map<string, number>()) {
  await transaction(async (db) => {
    const { rowCount } = await db.query(
      `UPDATE products SET name=$2, brand=$3, species=$4, stage=$5, category=$6, description=$7, highlights=$8,
         badge=$9, featured=$10, active=$11, image=$12, emoji=$13, tone=$14, updated_at=now()
       WHERE id=$1`,
      [
        product.id,
        product.name,
        product.brand,
        product.species,
        product.stage,
        product.category,
        product.description,
        JSON.stringify(product.highlights),
        product.badge ?? null,
        !!product.featured,
        product.active,
        product.image ?? null,
        product.emoji,
        product.tone,
      ],
    );
    if (rowCount === 0) throw new Error("PRODUCT_NOT_FOUND");

    // FOR UPDATE: una venta simultánea de este producto espera a que termine este guardado (o al revés).
    const { rows: current } = await db.query<{ id: string; stock: number }>(
      "SELECT id, stock FROM variants WHERE product_id = $1 FOR UPDATE",
      [product.id],
    );
    const stockNow = new Map(current.map((r) => [r.id, r.stock]));
    const variants = product.variants.map((v) => {
      const now = stockNow.get(v.id);
      const base = baseStocks.get(v.id);
      if (now === undefined || base === undefined) return v;
      return { ...v, stock: Math.max(0, now + (v.stock - base)) };
    });

    await db.query("DELETE FROM variants WHERE product_id = $1", [product.id]);
    await insertVariants(db, product.id, variants);
  });
}

/** Elimina el producto (y sus formatos, por ON DELETE CASCADE). Devuelve la foto para borrarla. */
export async function deleteProduct(id: string): Promise<string | undefined> {
  const { rows } = await (await getDb()).query<{ image: string | null }>("DELETE FROM products WHERE id = $1 RETURNING image", [id]);
  return rows[0]?.image ?? undefined;
}

export async function toggleProductActive(id: string) {
  await (await getDb()).query("UPDATE products SET active = NOT active, updated_at = now() WHERE id = $1", [id]);
}

/** Suma (o resta) unidades al stock, sin bajar de 0. Devuelve el stock final, o undefined si el formato no existe. */
export async function adjustVariantStock(variantId: string, delta: number): Promise<number | undefined> {
  const { rows } = await (await getDb()).query<{ stock: number }>(
    "UPDATE variants SET stock = GREATEST(0, stock + $2) WHERE id = $1 RETURNING stock",
    [variantId, delta],
  );
  return rows[0]?.stock;
}

/* ───────────── Colecciones ───────────── */

type CollectionRow = { id: string; name: string; emoji: string; active: boolean };

export async function listCollections(): Promise<Collection[]> {
  const db = await getDb();
  const [collections, links] = await Promise.all([
    db.query<CollectionRow>("SELECT id, name, emoji, active FROM collections ORDER BY position, created_at"),
    db.query<{ collection_id: string; product_id: string }>(
      "SELECT collection_id, product_id FROM collection_products ORDER BY collection_id, position",
    ),
  ]);
  const byCollection = new Map<string, string[]>();
  for (const l of links.rows) {
    const list = byCollection.get(l.collection_id) ?? [];
    list.push(l.product_id);
    byCollection.set(l.collection_id, list);
  }
  return collections.rows.map((r) => ({ ...r, productIds: byCollection.get(r.id) ?? [] }));
}

export async function getCollectionById(id: string): Promise<Collection | undefined> {
  return (await listCollections()).find((c) => c.id === id);
}

async function writeCollectionProducts(db: Queryable, collectionId: string, productIds: string[]) {
  await db.query("DELETE FROM collection_products WHERE collection_id = $1", [collectionId]);
  // INSERT…SELECT con unnest: un solo viaje a la base, conserva el orden e ignora
  // ids de productos que ya no existen (borrados mientras se editaba).
  await db.query(
    `INSERT INTO collection_products (collection_id, product_id, position)
     SELECT $1, p.id, t.ord - 1
     FROM unnest($2::text[]) WITH ORDINALITY AS t(id, ord)
     JOIN products p ON p.id = t.id
     ON CONFLICT DO NOTHING`,
    [collectionId, productIds],
  );
}

/** Crea la colección al final del catálogo. */
export async function createCollection(collection: Collection) {
  await transaction(async (db) => {
    await db.query("LOCK TABLE collections IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query<{ max: number }>("SELECT COALESCE(MAX(position), -1)::int AS max FROM collections");
    await db.query("INSERT INTO collections (id, name, emoji, active, position) VALUES ($1, $2, $3, $4, $5)", [
      collection.id,
      collection.name,
      collection.emoji,
      collection.active,
      rows[0].max + 1,
    ]);
    await writeCollectionProducts(db, collection.id, collection.productIds);
  });
}

export async function updateCollection(collection: Collection) {
  await transaction(async (db) => {
    const { rowCount } = await db.query("UPDATE collections SET name = $2, emoji = $3, active = $4, updated_at = now() WHERE id = $1", [
      collection.id,
      collection.name,
      collection.emoji,
      collection.active,
    ]);
    if (rowCount === 0) throw new Error("COLLECTION_NOT_FOUND");
    await writeCollectionProducts(db, collection.id, collection.productIds);
  });
}

export async function deleteCollection(id: string) {
  await (await getDb()).query("DELETE FROM collections WHERE id = $1", [id]);
}

export async function toggleCollectionActive(id: string) {
  await (await getDb()).query("UPDATE collections SET active = NOT active, updated_at = now() WHERE id = $1", [id]);
}

/** Sube (-1) o baja (+1) una colección en el orden del catálogo. */
export async function moveCollection(id: string, direction: -1 | 1) {
  await transaction(async (db) => {
    await db.query("LOCK TABLE collections IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query<{ id: string }>("SELECT id FROM collections ORDER BY position, created_at");
    const ids = rows.map((r) => r.id);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await db.query(
      `UPDATE collections c SET position = t.ord - 1
       FROM unnest($1::text[]) WITH ORDINALITY AS t(id, ord)
       WHERE c.id = t.id`,
      [ids],
    );
  });
}

/* ───────────── Ofertas ───────────── */

type OfferRow = {
  id: string;
  name: string;
  kind: OfferKind;
  value: number;
  scope: OfferScope;
  targets: string[];
  active: boolean;
  starts_on: string | null;
  ends_on: string | null;
};

// Las fechas se leen como texto YYYY-MM-DD: así no se corren por zona horaria.
const OFFER_COLUMNS = "id, name, kind, value, scope, targets, active, starts_on::text AS starts_on, ends_on::text AS ends_on";

const toOffer = (r: OfferRow): Offer => ({
  id: r.id,
  name: r.name,
  kind: r.kind,
  value: r.value,
  scope: r.scope,
  targets: r.targets,
  active: r.active,
  ...(r.starts_on && { startsOn: r.starts_on }),
  ...(r.ends_on && { endsOn: r.ends_on }),
});

const offerParams = (o: Offer) => [
  o.id,
  o.name,
  o.kind,
  o.value,
  o.scope,
  JSON.stringify(o.targets),
  o.active,
  o.startsOn ?? null,
  o.endsOn ?? null,
];

export async function listOffers(): Promise<Offer[]> {
  const { rows } = await (await getDb()).query<OfferRow>(`SELECT ${OFFER_COLUMNS} FROM offers ORDER BY created_at DESC`);
  return rows.map(toOffer);
}

export async function getOfferById(id: string): Promise<Offer | undefined> {
  const { rows } = await (await getDb()).query<OfferRow>(`SELECT ${OFFER_COLUMNS} FROM offers WHERE id = $1`, [id]);
  return rows[0] && toOffer(rows[0]);
}

export async function createOffer(offer: Offer) {
  await (await getDb()).query(
    `INSERT INTO offers (id, name, kind, value, scope, targets, active, starts_on, ends_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    offerParams(offer),
  );
}

export async function updateOffer(offer: Offer) {
  const { rowCount } = await (await getDb()).query(
    `UPDATE offers SET name=$2, kind=$3, value=$4, scope=$5, targets=$6, active=$7, starts_on=$8, ends_on=$9, updated_at=now()
     WHERE id=$1`,
    offerParams(offer),
  );
  if (rowCount === 0) throw new Error("OFFER_NOT_FOUND");
}

export async function deleteOffer(id: string) {
  await (await getDb()).query("DELETE FROM offers WHERE id = $1", [id]);
}

export async function toggleOfferActive(id: string) {
  await (await getDb()).query("UPDATE offers SET active = NOT active, updated_at = now() WHERE id = $1", [id]);
}

/* ───────────── Ajustes ───────────── */

export async function readSettings(): Promise<Settings> {
  const { rows } = await (await getDb()).query<{ key: string; value: unknown }>("SELECT key, value FROM settings");
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  // Mezcla con los valores por defecto para tolerar campos nuevos.
  return { ...seedSettings, ...stored } as Settings;
}

/** Guarda solo las claves que vienen: las demás (ej. showcaseEnabled, que se cambia desde la Pasarela) se conservan. */
export async function saveSettings(settings: Partial<Settings>) {
  await transaction((db) => writeSettingsRows(db, settings));
}

/* ───────────── Ventas ───────────── */

export type Sale = {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  qty: number;
  unitPrice: number;
  note: string;
  createdAt: string;
};

type SaleRow = {
  id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_label: string;
  qty: number;
  unit_price: number;
  note: string;
  created_at: Date;
};

const toSale = (r: SaleRow): Sale => ({
  id: r.id,
  productId: r.product_id,
  variantId: r.variant_id,
  productName: r.product_name,
  variantLabel: r.variant_label,
  qty: r.qty,
  unitPrice: r.unit_price,
  note: r.note,
  createdAt: r.created_at.toISOString(),
});

/** Error de venta con un código que el panel traduce a un mensaje. */
export class SaleError extends Error {
  constructor(
    public code: "VARIANT_NOT_FOUND" | "INSUFFICIENT_STOCK",
    public stock = 0,
  ) {
    super(code);
  }
}

/**
 * Registra una venta y descuenta el stock en la misma transacción.
 * El descuento es condicional (stock >= qty): dos ventas simultáneas nunca dejan stock negativo.
 */
export async function registerSale(sale: { id: string; variantId: string; qty: number; unitPrice: number; note: string }) {
  return transaction(async (db) => {
    const { rows } = await db.query<{ product_id: string; label: string; brand: string; name: string; stock: number }>(
      `UPDATE variants v SET stock = v.stock - $2
       FROM products p
       WHERE v.id = $1 AND p.id = v.product_id AND v.stock >= $2
       RETURNING v.product_id, v.label, p.brand, p.name, v.stock`,
      [sale.variantId, sale.qty],
    );
    const updated = rows[0];
    if (!updated) {
      const { rows: current } = await db.query<{ stock: number }>("SELECT stock FROM variants WHERE id = $1", [sale.variantId]);
      if (!current[0]) throw new SaleError("VARIANT_NOT_FOUND");
      throw new SaleError("INSUFFICIENT_STOCK", current[0].stock);
    }
    await db.query(
      `INSERT INTO sales (id, product_id, variant_id, product_name, variant_label, qty, unit_price, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [sale.id, updated.product_id, sale.variantId, `${updated.brand} ${updated.name}`, updated.label, sale.qty, sale.unitPrice, sale.note],
    );
    return { remaining: updated.stock };
  });
}

/**
 * Anula una venta: la borra del historial y devuelve las unidades al stock.
 * Si el formato ya no existe (producto eliminado o formato quitado), solo se borra la venta.
 */
export async function voidSale(id: string) {
  return transaction(async (db) => {
    const { rows } = await db.query<{ variant_id: string; qty: number }>("DELETE FROM sales WHERE id = $1 RETURNING variant_id, qty", [id]);
    if (!rows[0]) return { found: false, restocked: false };
    const { rowCount } = await db.query("UPDATE variants SET stock = stock + $2 WHERE id = $1", [rows[0].variant_id, rows[0].qty]);
    return { found: true, restocked: (rowCount ?? 0) > 0 };
  });
}

export async function listSales(limit = 100): Promise<Sale[]> {
  const { rows } = await (await getDb()).query<SaleRow>("SELECT * FROM sales ORDER BY created_at DESC LIMIT $1", [limit]);
  return rows.map(toSale);
}

export type SalesSummary = { today: { total: number; units: number; count: number }; month: { total: number; units: number; count: number } };

/** Totales de hoy y del mes en curso, según la hora de Chile. */
export async function salesSummary(): Promise<SalesSummary> {
  const { rows } = await (await getDb()).query<{ period: "today" | "month"; total: number; units: number; count: number }>(
    `WITH bounds AS (
       SELECT date_trunc('day', now() AT TIME ZONE 'America/Santiago') AT TIME ZONE 'America/Santiago' AS day_start,
              date_trunc('month', now() AT TIME ZONE 'America/Santiago') AT TIME ZONE 'America/Santiago' AS month_start
     )
     SELECT p.period,
            COALESCE(SUM(s.qty * s.unit_price), 0)::int AS total,
            COALESCE(SUM(s.qty), 0)::int AS units,
            COUNT(s.id)::int AS count
     FROM bounds b
     CROSS JOIN (VALUES ('today'), ('month')) AS p(period)
     LEFT JOIN sales s ON s.created_at >= CASE p.period WHEN 'today' THEN b.day_start ELSE b.month_start END
     GROUP BY p.period`,
  );
  const empty = { total: 0, units: 0, count: 0 };
  const by = Object.fromEntries(rows.map((r) => [r.period, { total: r.total, units: r.units, count: r.count }]));
  return { today: by.today ?? empty, month: by.month ?? empty };
}

/* ───────────── Pasarela de clientes ───────────── */

type CustomerPhotoRow = {
  id: string;
  image: string;
  pet_name: string;
  owner_name: string;
  caption: string;
  product_id: string | null;
  active: boolean;
};

const toCustomerPhoto = (r: CustomerPhotoRow): CustomerPhoto => ({
  id: r.id,
  image: r.image,
  petName: r.pet_name,
  ownerName: r.owner_name,
  caption: r.caption,
  ...(r.product_id && { productId: r.product_id }),
  active: r.active,
});

const PHOTO_COLUMNS = "id, image, pet_name, owner_name, caption, product_id, active";

export async function listCustomerPhotos(): Promise<CustomerPhoto[]> {
  const { rows } = await (await getDb()).query<CustomerPhotoRow>(`SELECT ${PHOTO_COLUMNS} FROM customer_photos ORDER BY position, created_at`);
  return rows.map(toCustomerPhoto);
}

export async function getCustomerPhotoById(id: string): Promise<CustomerPhoto | undefined> {
  const { rows } = await (await getDb()).query<CustomerPhotoRow>(`SELECT ${PHOTO_COLUMNS} FROM customer_photos WHERE id = $1`, [id]);
  return rows[0] && toCustomerPhoto(rows[0]);
}

/** Crea la foto al inicio del carrusel (lo más nuevo, primero). */
export async function createCustomerPhoto(photo: CustomerPhoto) {
  await transaction(async (db) => {
    await db.query("LOCK TABLE customer_photos IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query<{ min: number }>("SELECT COALESCE(MIN(position), 0)::int AS min FROM customer_photos");
    await db.query(
      `INSERT INTO customer_photos (id, image, pet_name, owner_name, caption, product_id, active, position)
       VALUES ($1, $2, $3, $4, $5, (SELECT id FROM products WHERE id = $6), $7, $8)`,
      [photo.id, photo.image, photo.petName, photo.ownerName, photo.caption, photo.productId ?? null, photo.active, rows[0].min - 1],
    );
  });
}

export async function updateCustomerPhoto(photo: CustomerPhoto) {
  // El subselect deja el producto en NULL si se eliminó mientras se editaba.
  const { rowCount } = await (await getDb()).query(
    `UPDATE customer_photos SET image = $2, pet_name = $3, owner_name = $4, caption = $5,
       product_id = (SELECT id FROM products WHERE id = $6), active = $7, updated_at = now()
     WHERE id = $1`,
    [photo.id, photo.image, photo.petName, photo.ownerName, photo.caption, photo.productId ?? null, photo.active],
  );
  if (rowCount === 0) throw new Error("PHOTO_NOT_FOUND");
}

/** Elimina la foto. Devuelve la URL de la imagen para borrarla de Cloudinary. */
export async function deleteCustomerPhoto(id: string): Promise<string | undefined> {
  const { rows } = await (await getDb()).query<{ image: string }>("DELETE FROM customer_photos WHERE id = $1 RETURNING image", [id]);
  return rows[0]?.image;
}

export async function toggleCustomerPhotoActive(id: string) {
  await (await getDb()).query("UPDATE customer_photos SET active = NOT active, updated_at = now() WHERE id = $1", [id]);
}

/** Mueve una foto una posición antes (-1) o después (+1) en el carrusel. */
export async function moveCustomerPhoto(id: string, direction: -1 | 1) {
  await transaction(async (db) => {
    await db.query("LOCK TABLE customer_photos IN SHARE ROW EXCLUSIVE MODE");
    const { rows } = await db.query<{ id: string }>("SELECT id FROM customer_photos ORDER BY position, created_at");
    const ids = rows.map((r) => r.id);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await db.query(
      `UPDATE customer_photos c SET position = t.ord - 1
       FROM unnest($1::text[]) WITH ORDINALITY AS t(id, ord)
       WHERE c.id = t.id`,
      [ids],
    );
  });
}

/** Activa o desactiva la sección completa en la portada. */
export async function setShowcaseEnabled(enabled: boolean) {
  await writeSettingsRows(await getDb(), { showcaseEnabled: enabled });
}
