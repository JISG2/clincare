import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { readDb } from "@/lib/store/db";
import type { Role, SessionUser } from "@/lib/store/types";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const COOKIE_NAME = "dentalia_session";
const SESSION_DAYS = 7;

let supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>;

try {
  supabaseAdmin = createSupabaseAdminClient();
} catch (err) {
  // Supabase credentials not configured; will throw on session operations
  supabaseAdmin = null as any;
}

const AUTH_SECRET = process.env.AUTH_SECRET ?? "dentalia-demo-secret-change-me";

function sign(payload: string): string {
  return createHmac("sha256", AUTH_SECRET).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function setSession(userId: string): Promise<void> {
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  const payload = `${userId}.${expires}`;
  const token = `${payload}.${sign(payload)}`;
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  // Always try Supabase Auth first
  if (supabaseAdmin) {
    try {
      const { data: { session }, error } = await supabaseAdmin.auth.getSession();
      if (error || !session?.user?.id) {
        // No valid session from Supabase; fall through to cookie check below
      } else {
        // We have a session from Supabase; build our SessionUser from user metadata
        const { data: profile, error: profileError } = await supabaseAdmin
          .from("profiles")
          .select("clinic_id, full_name, role")
          .eq("id", session.user.id)
          .single();

        if (profileError || !profile) {
          // Profile missing; cannot continue with Supabase auth
          // Fall through to cookie-based local session
        } else {
          const user = db.users.find(
            (candidate) => candidate.id === session.user.id && candidate.active,
          );
          if (user) {
            return {
              id: user.id,
              clinicId: user.clinicId,
              fullName: user.fullName,
              email: user.email,
              role: user.role,
            };
          }
          // User not in local store; return session user from profiles
          return {
            id: session.user.id,
            clinicId: profile.clinic_id,
            fullName: profile.full_name,
            email: session.user.email,
            role: profile.role as Role,
          };
        }
      }
    } catch (err) {
      // Error calling Supabase; fall through
    }
  }

  // Fallback: check local HMAC cookie (for backward compatibility if Supabase session expired)
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, signature] = parts;
  const payload = `${userId}.${expires}`;
  if (!safeEqual(sign(payload), signature)) return null;
  if (Number(expires) < Date.now()) {
    // Expired, but we could clear it; for now just return null
    return null;
  }

  const db = await readDb();
  const user = db.users.find(
    (candidate) => candidate.id === userId && candidate.active,
  );
  if (!user) return null;

  return {
    id: user.id,
    clinicId: user.clinicId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard?denied=1");
  return user;
}

export function isAdmin(user: Pick<SessionUser, "role">): boolean {
  return user.role === "admin";
}

export function roleLabel(role: Role): string {
  return role === "admin" ? "Odontólogo / Admin" : "Recepción";
}

export async function loginAction(
  _prevState: any,
  formData: FormData,
): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y contraseña." };
  }

  if (!supabaseAdmin) {
    return { error: "Credenciales de Supabase no configuradas. Contacta al administrador." };
  }

  try {
    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error: "Correo o contraseña incorrectos." };

    // Obtener perfil de la tabla profiles (creada por trigger on_auth_user_created)
    const { data: profile, error: pe } = await supabaseAdmin
      .from("profiles")
      .select("clinic_id, full_name, role")
      .eq("id", data.user.id)
      .single();

    if (pe || !profile) {
      return { error: "Error al obtener perfil de usuario." };
    }

    // Crear sesión local HMAC con los datos del usuario
    await setSession(data.user.id);

    return { error: undefined }; // éxito, redirección la llama
  } catch (err: any) {
    return { error: "Error en la autenticación: " + err.message };
  }
}

export async function quickLoginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) {
    redirect("/login?error=1");
  }

  if (!supabaseAdmin) {
    redirect("/login?error=Credenciales de Supabase no configuradas.");
  }

  try {
    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password: "demo123",
    });
    if (error) redirect("/login?error=1");

    // Obtener perfil
    const { data: profile, error: pe } = await supabaseAdmin
      .from("profiles")
      .select("clinic_id, full_name, role")
      .eq("id", data.user.id)
      .single();

    if (pe || !profile) redirect("/login?error=1");

    // Crear sesión local
    await setSession(data.user.id);

    redirect("/dashboard");
  } catch (err: any) {
    redirect("/login?error=1");
  }
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}