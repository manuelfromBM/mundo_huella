import "server-only";
import { Pool, type PoolClient } from "pg";
import type { Product } from "@/data/catalog";
import type { Settings } from "@/data/settings";
import { seedProducts, seedSettings } from "@/data/seed";

/**
 * Conexión a Postgres (Neon). Usa DATABASE_URL: en Neon, la cadena "pooled" (host con -pooler),
 * que aguanta muchas conexiones cortas como las de un despliegue serverless.
 */

/** Cualquier cosa que pueda ejecutar SQL: el pool o un cliente dentro de una transacción. */
export type Queryable = Pick<Pool, "query"> | PoolClient;

/**
 * Migraciones en orden. Cada una corre una sola vez (tabla schema_migrations).
 * Para cambiar el esquema: agrega una nueva entrada al final, nunca edites una existente.
 */
const migrations: ((db: PoolClient) => Promise<void>)[] = [
  // v1: esquema completo (productos, colecciones, ofertas y ajustes)
  async (db) => {
    await db.query(`
      CREATE TABLE products (
        id          TEXT PRIMARY KEY,
        slug        TEXT NOT NULL UNIQUE,
        name        TEXT NOT NULL,
        brand       TEXT NOT NULL,
        species     TEXT NOT NULL,
        stage       TEXT NOT NULL,
        category    TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        highlights  JSONB NOT NULL DEFAULT '[]',
        badge       TEXT,
        featured    BOOLEAN NOT NULL DEFAULT false,
        active      BOOLEAN NOT NULL DEFAULT true,
        image       TEXT,
        emoji       TEXT NOT NULL,
        tone        TEXT NOT NULL,
        position    INTEGER NOT NULL DEFAULT 0,   -- orden en el panel (menor = primero)
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX products_position ON products(position);

      CREATE TABLE variants (
        id          TEXT PRIMARY KEY,
        product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        label       TEXT NOT NULL,
        price       INTEGER NOT NULL CHECK (price >= 0),
        compare_at  INTEGER CHECK (compare_at IS NULL OR compare_at > price),
        stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
        position    INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX variants_product ON variants(product_id, position);

      -- Ajustes del negocio: una fila por clave, valor en JSON.
      CREATE TABLE settings (
        key   TEXT PRIMARY KEY,
        value JSONB NOT NULL
      );

      -- Colecciones: filas/carruseles del catálogo armadas desde el panel.
      CREATE TABLE collections (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        emoji       TEXT NOT NULL DEFAULT '',
        active      BOOLEAN NOT NULL DEFAULT true,
        position    INTEGER NOT NULL DEFAULT 0,   -- orden en el catálogo (menor = primero)
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX collections_position ON collections(position);

      CREATE TABLE collection_products (
        collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
        product_id    TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        position      INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (collection_id, product_id)
      );
      CREATE INDEX collection_products_product ON collection_products(product_id);

      -- Ofertas manejadas desde el panel.
      CREATE TABLE offers (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        kind        TEXT NOT NULL CHECK (kind IN ('percent', 'amount')),
        value       INTEGER NOT NULL CHECK (value > 0),
        scope       TEXT NOT NULL,
        targets     JSONB NOT NULL DEFAULT '[]',
        active      BOOLEAN NOT NULL DEFAULT true,
        starts_on   DATE,                         -- hora de Chile, opcional
        ends_on     DATE,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    // Base nueva: datos de ejemplo para partir. (Para traer los datos de SQLite: npm run db:import-sqlite)
    await insertProducts(db, seedProducts);
    await writeSettingsRows(db, seedSettings);
  },

  // v2: ventas registradas a mano desde el panel (descuentan stock).
  async (db) => {
    await db.query(`
      -- Sin FK a variants/products: al editar un producto sus formatos se reinsertan, y si el producto
      -- se elimina la venta igual debe quedar en el historial. Por eso se guarda una copia de los nombres.
      CREATE TABLE sales (
        id            TEXT PRIMARY KEY,
        product_id    TEXT NOT NULL,
        variant_id    TEXT NOT NULL,
        product_name  TEXT NOT NULL,
        variant_label TEXT NOT NULL,
        qty           INTEGER NOT NULL CHECK (qty > 0),
        unit_price    INTEGER NOT NULL CHECK (unit_price >= 0),
        note          TEXT NOT NULL DEFAULT '',
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX sales_created_at ON sales(created_at DESC);
    `);
  },

  // v3: Pasarela de clientes (fotos de mascotas usando productos de la tienda).
  async (db) => {
    await db.query(`
      CREATE TABLE customer_photos (
        id          TEXT PRIMARY KEY,
        image       TEXT NOT NULL,
        pet_name    TEXT NOT NULL,
        owner_name  TEXT NOT NULL DEFAULT '',
        caption     TEXT NOT NULL DEFAULT '',
        product_id  TEXT REFERENCES products(id) ON DELETE SET NULL,
        active      BOOLEAN NOT NULL DEFAULT true,
        position    INTEGER NOT NULL DEFAULT 0,   -- orden en el carrusel (menor = primero)
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX customer_photos_position ON customer_photos(position);
    `);
  },
];

export async function insertProducts(db: Queryable, products: Product[], startPosition = 0) {
  for (const [i, p] of products.entries()) {
    await db.query(
      `INSERT INTO products (id, slug, name, brand, species, stage, category, description, highlights,
                             badge, featured, active, image, emoji, tone, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        p.id,
        p.slug,
        p.name,
        p.brand,
        p.species,
        p.stage,
        p.category,
        p.description,
        JSON.stringify(p.highlights),
        p.badge ?? null,
        !!p.featured,
        p.active !== false,
        p.image ?? null,
        p.emoji,
        p.tone,
        startPosition + i,
      ],
    );
    await insertVariants(db, p.id, p.variants);
  }
}

export async function insertVariants(db: Queryable, productId: string, variants: Product["variants"]) {
  for (const [j, v] of variants.entries()) {
    await db.query(
      "INSERT INTO variants (id, product_id, label, price, compare_at, stock, position) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [v.id, productId, v.label, v.price, v.compareAt ?? null, v.stock, j],
    );
  }
}

export async function writeSettingsRows(db: Queryable, settings: Partial<Settings>) {
  for (const [key, value] of Object.entries(settings)) {
    await db.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
      [key, JSON.stringify(value)],
    );
  }
}

/** Ejecuta fn dentro de una transacción: si algo falla, no queda nada a medias. */
export async function transaction<T>(fn: (db: PoolClient) => Promise<T>): Promise<T> {
  const client = await (await getDb()).connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function migrate(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Lock de la transacción: si varios procesos arrancan a la vez (ej. workers del build), solo uno migra.
    await client.query("SELECT pg_advisory_xact_lock(727274)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    const { rows } = await client.query<{ v: number }>("SELECT COALESCE(MAX(version), 0)::int AS v FROM schema_migrations");
    for (let v = rows[0].v; v < migrations.length; v++) {
      await migrations[v](client);
      await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [v + 1]);
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

function open() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta DATABASE_URL en las variables de entorno (cadena de conexión de Neon).");
  // Pocas conexiones por instancia: en serverless hay muchas instancias y el pooler de Neon reparte.
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
  pool.on("error", (e) => console.error("[db] error en conexión inactiva", e));
  return pool;
}

// Un solo pool por proceso (también sobrevive al hot reload en desarrollo).
// OJO: aquí NO se guardan promesas. Las funciones "use cache" no pueden esperar una promesa
// creada fuera de su propio ámbito (Next lo marca como error), así que guardamos el Pool
// (objeto síncrono) y cuántas migraciones se aplicaron (así, si se agrega una nueva con el
// servidor de desarrollo andando, corre sin reiniciar). Si varias llamadas llegan antes de terminar la primera
// migración, cada una corre migrate() por su cuenta: el advisory lock las serializa y,
// como ya ven la versión aplicada, las siguientes no hacen nada.
const globalForDb = globalThis as unknown as { __mhPool?: Pool; __mhMigrated?: number | boolean };

export async function getDb(): Promise<Pool> {
  const pool = (globalForDb.__mhPool ??= open());
  if (globalForDb.__mhMigrated !== migrations.length) {
    await migrate(pool);
    globalForDb.__mhMigrated = migrations.length;
  }
  return pool;
}
