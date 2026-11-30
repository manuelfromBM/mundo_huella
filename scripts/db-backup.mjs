// Respaldo en caliente de la base SQLite (no hay que detener la tienda).
// Uso: npm run db:backup   → storage/backups/mundo-huella-AAAA-MM-DD-HHMMSS.db
import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const dataDir = path.resolve(process.env.DATA_DIR ?? "storage");
const source = path.join(dataDir, "mundo-huella.db");
if (!existsSync(source)) {
  console.error(`No existe la base de datos en ${source}`);
  process.exit(1);
}

const dir = path.join(dataDir, "backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
const target = path.join(dir, `mundo-huella-${stamp}.db`);

const db = new Database(source, { readonly: true });
await db.backup(target);
db.close();
console.log(`Respaldo creado: ${target}`);
console.log("Las fotos están en", path.join(dataDir, "uploads"), "(respáldalas junto con la base).");
