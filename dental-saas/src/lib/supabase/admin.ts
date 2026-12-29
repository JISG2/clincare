import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con service role: solo para tareas de servidor que no dependen de RLS
 * (cron de recordatorios, webhook de WhatsApp, jobs administrativos).
 * Nunca debe importarse desde un Client Component.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
