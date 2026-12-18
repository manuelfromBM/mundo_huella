// Copia los datos de la base SQLite anterior (storage/mundo-huella.db) a Neon.
// Las fotos locales (/uploads/...) se suben a Cloudinary y se actualiza su URL.
//
// Uso:
//   1. Pon DATABASE_URL y CLOUDINARY_URL en .env.local
//   2. Corre la app una vez (npm run dev y abre el sitio): crea las tablas en Neon
//   3. npm run db:import-sqlite -- --yes
//
// REEMPLAZA todo el contenido de Neon (productos, colecciones, ofertas y ajustes) por el de SQLite.
import Database from "better-sqlite3";
import { v2 as cloudinary } from "cloudinary";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const dataDir = path.resolve(process.env.DATA_DIR ?? "storage");
const sqliteFile = path.join(dataDir, "mundo-huella.db");
const folder = process.env.CLOUDINARY_FOLDER || "mundo-huella/productos";

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

if (!process.argv.includes("--yes")) {
  fail("Esto reemplaza TODO el contenido de Neon por el de SQLite. Si estás seguro, corre: npm run db:import-sqlite -- --yes");
}
if (!process.env.DATABASE_URL) fail("Falta DATABASE_URL (en .env.local).");
if (!existsSync(sqliteFile)) fail(`No existe ${sqliteFile}`);

const lite = new Database(sqliteFile, { readonly: true });
const hasTable = (name) => !!lite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
const all = (sql) => lite.prepare(sql).all();

const products = all("SELECT * FROM products ORDER BY position");
const variants = all("SELECT * FROM variants ORDER BY product_id, position");
const settings = all("SELECT key, value FROM settings");
const collections = hasTable("collections") ? all("SELECT * FROM collections") : [];
const links = hasTable("collection_products") ? all("SELECT * FROM collection_products") : [];
const offers = hasTable("offers") ? all("SELECT * FROM offers") : [];
lite.close();

console.log(
  `SQLite: ${products.length} productos, ${variants.length} formatos, ${collections.length} colecciones, ${offers.length} ofertas, ${settings.length} ajustes`,
);

// Fotos guardadas en disco → Cloudinary.
async function migrateImage(image) {
  if (!image || !image.startsWith("/uploads/")) return image;
  const file = path.join(dataDir, "uploads", image.slice("/uploads/".length));
  if (!existsSync(file)) {
    console.warn(`  ⚠ No se encontró ${file}: el producto queda sin foto`);
    return null;
  }
  if (!process.env.CLOUDINARY_URL) fail("Hay fotos locales para subir y falta CLOUDINARY_URL (en .env.local).");
  cloudinary.config({ secure: true });
  const res = await new Promise((resolve, reject) =>
    cloudinary.uploader
      .upload_stream({ folder, resource_type: "image" }, (err, r) => (err ? reject(err) : resolve(r)))
      .end(readFileSync(file)),
  );
  console.log(`  ↑ ${image} → ${res.secure_url}`);
  return res.secure_url;
}

for (const p of products) p.image = await migrateImage(p.image);

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query("SELECT to_regclass('public.products') AS t");
  if (!rows[0].t) fail("Las tablas aún no existen en Neon. Corre la app una vez (npm run dev y abre el sitio) y vuelve a intentar.");

  await client.query("BEGIN");
  await client.query("TRUNCATE collection_products, collections, offers, variants, products, settings");

  for (const p of products) {
    await client.query(
      `INSERT INTO products (id, slug, name, brand, species, stage, category, description, highlights, badge,
                             featured, active, image, emoji, tone, position, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        p.id, p.slug, p.name, p.brand, p.species, p.stage, p.category, p.description, p.highlights, p.badge,
        p.featured === 1, p.active === 1, p.image, p.emoji, p.tone, p.position, `${p.created_at}Z`, `${p.updated_at}Z`,
      ],
    );
  }
  for (const v of variants) {
    await client.query(
      "INSERT INTO variants (id, product_id, label, price, compare_at, stock, position) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [v.id, v.product_id, v.label, v.price, v.compare_at, v.stock, v.position],
    );
  }
  for (const s of settings) {
    await client.query("INSERT INTO settings (key, value) VALUES ($1, $2)", [s.key, s.value]);
  }
  for (const c of collections) {
    await client.query(
      "INSERT INTO collections (id, name, emoji, active, position, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [c.id, c.name, c.emoji, c.active === 1, c.position, `${c.created_at}Z`, `${c.updated_at}Z`],
    );
  }
  for (const l of links) {
    await client.query("INSERT INTO collection_products (collection_id, product_id, position) VALUES ($1,$2,$3)", [
      l.collection_id, l.product_id, l.position,
    ]);
  }
  for (const o of offers) {
    await client.query(
      `INSERT INTO offers (id, name, kind, value, scope, targets, active, starts_on, ends_on, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [o.id, o.name, o.kind, o.value, o.scope, o.targets, o.active === 1, o.starts_on, o.ends_on, `${o.created_at}Z`, `${o.updated_at}Z`],
    );
  }

  await client.query("COMMIT");
  console.log("✓ Datos copiados a Neon. La tienda los muestra en ~1 minuto (o al guardar algo en el panel).");
} catch (e) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("✗ No se copió nada (se deshizo la importación):", e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
