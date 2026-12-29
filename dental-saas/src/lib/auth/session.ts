import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readDb } from "@/lib/store/db";
import type { Role, SessionUser } from "@/lib/store/types";

const COOKIE_NAME = "dentalia_session";
const SESSION_DAYS = 7;
const SECRET = process.env.AUTH_SECRET ?? "dentalia-demo-secret-change-me";

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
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
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, signature] = parts;
  const payload = `${userId}.${expires}`;
  if (!safeEqual(sign(payload), signature)) return null;
  if (Number(expires) < Date.now()) return null;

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
