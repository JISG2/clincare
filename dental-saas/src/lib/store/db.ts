import { promises as fs } from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import type { DemoDb } from "./types";

const DATA_DIR =
  process.env.DEMO_DATA_DIR ?? path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "demo.json");

let writeQueue: Promise<unknown> = Promise.resolve();
let cache: { mtimeMs: number; db: DemoDb } | null = null;

async function writeRaw(db: DemoDb): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DATA_FILE);
  cache = null;
}

async function seedIfMissing(): Promise<void> {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await writeRaw(buildSeed());
  }
}

export async function readDb(): Promise<DemoDb> {
  await seedIfMissing();
  const stat = await fs.stat(DATA_FILE);
  if (cache && cache.mtimeMs === stat.mtimeMs) {
    return structuredClone(cache.db);
  }
  const raw = await fs.readFile(DATA_FILE, "utf8");
  const db = JSON.parse(raw) as DemoDb;
  // Migración ligera para archivos demo creados antes del odontograma.
  if (!Array.isArray(db.odontogramEvents)) db.odontogramEvents = [];
  cache = { mtimeMs: stat.mtimeMs, db };
  return structuredClone(db);
}

/**
 * Lee, transforma y escribe el archivo de demo de forma serializada.
 * Suficiente para un demo de un solo proceso; en producción se usa Postgres.
 */
export async function mutateDb<T>(
  fn: (db: DemoDb) => T | Promise<T>,
): Promise<T> {
  const run = async () => {
    const db = await readDb();
    const result = await fn(db);
    await writeRaw(db);
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function resetDb(): Promise<DemoDb> {
  const db = buildSeed();
  await writeRaw(db);
  return db;
}
