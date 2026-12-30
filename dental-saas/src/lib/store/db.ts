import "dotenv/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildSeed } from "./seed";
import type { DemoDb } from "./types";

const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

if (!SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_URL) {
  throw new Error(
    "Faltan credenciales de Supabase: SUPABASE_SERVICE_ROLE_KEY y NEXT_PUBLIC_SUPABASE_URL son obligatorios."
  );
}

export const supabase = createSupabaseAdminClient();
export { buildSeed };

const SUPPABASE_DEMO_KEY = "demo";

async function readSupabaseDb(): Promise<DemoDb> {
  const { data, error } = await supabase
    .from("demo_state")
    .select("value")
    .eq("key", SUPPABASE_DEMO_KEY)
    .single();

  if (error || !data?.value) {
    const seed: DemoDb = buildSeed();
    await upsertSupabaseDb(seed);
    return seed;
  }

  return data.value as DemoDb;
}

async function upsertSupabaseDb(db: DemoDb): Promise<void> {
  await supabase.from("demo_state").upsert(
    {
      key: SUPPABASE_DEMO_KEY,
      value: JSON.stringify(db),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
}

export async function readDb(): Promise<DemoDb> {
  return readSupabaseDb();
}

export async function mutateDb<T>(
  fn: (db: DemoDb) => T | Promise<T>,
): Promise<T> {
  const run = async () => {
    const db = await readDb();
    const result = await fn(db);
    await upsertSupabaseDb(db);
    return result;
  };
  return run();
}

export async function resetDb(): Promise<DemoDb> {
  const db = buildSeed();
  await upsertSupabaseDb(db);
  return db;
}