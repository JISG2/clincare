import "dotenv/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildSeed } from "@/lib/store/db";
import type { DemoDb } from "@/lib/store/types";

async function main() {
  const supabase = createSupabaseAdminClient();

  // 1. Asegurar que la tabla demo_state existe
  console.log("🔍 Verificando tabla demo_state...");
  let tableExists = false;
  try {
    const { error: selectErr } = await supabase
      .from("demo_state")
      .select("id")
      .limit(1);
    if (selectErr) {
      // Tabla no existe, créala
      await supabase.rpc("exec", {
        sql: `
        create table if not exists public.demo_state (
          key text primary key,
          value jsonb not null,
          updated_at timestamptz not null default now()
        );
        `,
      });
      tableExists = true;
      console.log("✅ Tabla demo_state creada");
    } else {
      tableExists = true;
      console.log("✅ Tabla demo_state ya existía");
    }
  } catch (err) {
    console.warn("⚠️ Error verificando tabla, intentando crear de todos modos:");
    await supabase.rpc("exec", {
      sql: `
      create table if not exists public.demo_state (
        key text primary key,
        value jsonb not null,
        updated_at timestamptz not null default now()
      );
      `,
    });
  }

  // 2. Sembrar los datos de demo
  console.log("🌱 Sembrando datos de demo...");
  const seed: DemoDb = buildSeed();

  // Insertar los datos (upsert para evitar conflictos de clave primaria)
  const { error: upsertError } = await supabase.from("demo_state").upsert(
    {
      key: "demo",
      value: JSON.stringify(seed),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (upsertError) {
    console.error("❌ Error insertando datos de demo:", upsertError);
    process.exit(1);
  }
  console.log("✅ Datos de demo insertados correctamente");

  // 3. Crear usuarios de demo en Supabase Auth
  console.log("👥 Creando usuarios de demo en Supabase Auth...");
  const demoEmails = ["admin@demo.mx", "recepcion@demo.mx"];

  try {
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) throw listError;

    const existingEmails = new Set(existingUsers.users.map((u) => u.email));

    if (!existingEmails.has("admin@demo.mx")) {
      await supabase.auth.admin.createUser({
        email: "admin@demo.mx",
        password: "demo123",
        user_metadata: { full_name: "Dra. Valentina Ríos", role: "admin" },
      });
      console.log("   ✅ Usuario admin creado");
    } else {
      console.log("   ℹ️ Usuario admin ya existía");
    }

    if (!existingEmails.has("recepcion@demo.mx")) {
      await supabase.auth.admin.createUser({
        email: "recepcion@demo.mx",
        password: "demo123",
        user_metadata: { full_name: "Ana Gómez", role: "reception" },
      });
      console.log("   ✅ Usuario recepción creado");
    } else {
      console.log("   ℹ️ Usuario recepción ya existía");
    }
  } catch (err) {
    console.warn("⚠️ Advertencia al crear usuarios de demo:", err);
  }

  console.log("\n🎉 Seed completado exitosamente");
}

main().catch((error) => {
  console.error("❌ Error fatal en seed:", error);
  process.exit(1);
});