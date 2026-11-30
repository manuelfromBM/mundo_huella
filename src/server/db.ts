import "server-only";
import Database from "better-sqlite3";
import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import path from "node:path";
import type { Product } from "@/data/catalog";
import type { Settings } from "@/data/settings";
import { seedProducts, seedSettings } from "@/data/seed";

// Carpeta de datos en runtime: no forma parte del bundle (turbopackIgnore evita trazar todo el proyecto).
export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? "storage");
export const DB_FILE = path.join(DATA_DIR, "mundo-huella.db");
/** Archivo del almacenamiento anterior (JSON). Si existe, se importa una vez. */
const LEGACY_JSON = path.join(DATA_DIR, "db.json");

/**
 * Migraciones en orden. Cada una corre una sola vez (PRAGMA user_version).
 * Para cambiar el esquema: agrega una nueva entrada al final, nunca edites una existente.
 */
const migrations: ((db: Database.Database) => void)[] = [
  // v1: esquema inicial
  (db) => {
    db.exec(`
      CREATE TABLE products (
        id          TEXT PRIMARY KEY,
        slug        TEXT NOT NULL UNIQUE,
        name        TEXT NOT NULL,
        brand       TEXT NOT NULL,
        species     TEXT NOT NULL,
        stage       TEXT NOT NULL,
        category    TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        highlights  TEXT NOT NULL DEFAULT '[]',   -- JSON: string[]
        badge       TEXT,
        featured    INTEGER NOT NULL DEFAULT 0,
        active      INTEGER NOT NULL DEFAULT 1,
        image       TEXT,
        emoji       TEXT NOT NULL,
        tone        TEXT NOT NULL,
        position    INTEGER NOT NULL DEFAULT 0,   -- orden en el panel (menor = primero)
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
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
        value TEXT NOT NULL
      );
    `);

    // Datos iniciales: los del JSON anterior si existe; si no, la semilla.
    const legacy = readLegacyJson();
    insertProducts(db, legacy?.products ?? seedProducts);
    writeSettingsRows(db, { ...seedSettings, ...legacy?.settings });
    if (legacy) renameSync(LEGACY_JSON, `${LEGACY_JSON}.migrado`);
  },
];

function readLegacyJson(): { products?: Product[]; settings?: Partial<Settings> } | null {
  if (!existsSync(LEGACY_JSON)) return null;
  return JSON.parse(readFileSync(LEGACY_JSON, "utf8"));
}

export function insertProducts(db: Database.Database, products: Product[], startPosition = 0) {
  const insertProduct = db.prepare(`
    INSERT INTO products (id, slug, name, brand, species, stage, category, description, highlights,
                          badge, featured, active, image, emoji, tone, position)
    VALUES (@id, @slug, @name, @brand, @species, @stage, @category, @description, @highlights,
            @badge, @featured, @active, @image, @emoji, @tone, @position)
  `);
  const insertVariant = db.prepare(`
    INSERT INTO variants (id, product_id, label, price, compare_at, stock, position)
    VALUES (@id, @productId, @label, @price, @compareAt, @stock, @position)
  `);
  products.forEach((p, i) => {
    insertProduct.run({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      species: p.species,
      stage: p.stage,
      category: p.category,
      description: p.description,
      highlights: JSON.stringify(p.highlights),
      badge: p.badge ?? null,
      featured: p.featured ? 1 : 0,
      active: p.active === false ? 0 : 1,
      image: p.image ?? null,
      emoji: p.emoji,
      tone: p.tone,
      position: startPosition + i,
    });
    p.variants.forEach((v, j) =>
      insertVariant.run({ id: v.id, productId: p.id, label: v.label, price: v.price, compareAt: v.compareAt ?? null, stock: v.stock, position: j }),
    );
  });
}

export function writeSettingsRows(db: Database.Database, settings: Settings) {
  const upsert = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  for (const [key, value] of Object.entries(settings)) upsert.run(key, JSON.stringify(value));
}

function migrate(db: Database.Database) {
  // IMMEDIATE toma el lock de escritura antes de leer la versión: si varios procesos
  // abren la base a la vez (ej. workers del build), solo uno migra y los demás esperan.
  db.transaction(() => {
    const current = db.pragma("user_version", { simple: true }) as number;
    for (let v = current; v < migrations.length; v++) migrations[v](db);
    if (current < migrations.length) db.pragma(`user_version = ${migrations.length}`);
  }).immediate();
}

function open() {
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_FILE);
  db.pragma("busy_timeout = 5000");
  db.pragma("journal_mode = WAL"); // lecturas concurrentes con una escritura
  db.pragma("synchronous = NORMAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

// Una sola conexión por proceso (también sobrevive al hot reload en desarrollo).
const globalForDb = globalThis as unknown as { __mhDb?: Database.Database };

export function getDb() {
  return (globalForDb.__mhDb ??= open());
}
