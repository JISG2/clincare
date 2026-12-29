"use server";

import { redirect } from "next/navigation";
import { readDb } from "@/lib/store/db";
import { clearSession, setSession } from "@/lib/auth/session";

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y contraseña." };
  }

  const db = await readDb();
  const user = db.users.find(
    (candidate) =>
      candidate.email.toLowerCase() === email &&
      candidate.password === password &&
      candidate.active,
  );

  if (!user) {
    return { error: "Correo o contraseña incorrectos." };
  }

  await setSession(user.id);
  redirect("/dashboard");
}

export async function quickLoginAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const db = await readDb();
  const user = db.users.find(
    (candidate) => candidate.email.toLowerCase() === email && candidate.active,
  );
  if (!user) {
    redirect("/login?error=1");
  }
  await setSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}
