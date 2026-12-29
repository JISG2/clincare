"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { mutateDb, readDb, resetDb } from "@/lib/store/db";
import { audit, newId } from "@/lib/store/helpers";
import { parseMoneyToCents } from "@/lib/format";
import {
  collaboratorSchema,
  firstError,
  formObject,
  passwordResetSchema,
} from "@/lib/validations/schemas";

function settingsError(message: string): never {
  redirect(`/configuracion?error=${encodeURIComponent(message)}`);
}

function settingsSaved(value: string): never {
  revalidatePath("/configuracion");
  redirect(`/configuracion?saved=${value}`);
}

export async function updateClinicAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const start = String(formData.get("start") ?? "09:00");
  const end = String(formData.get("end") ?? "19:00");
  const consultationPriceCents = parseMoneyToCents(
    formData.get("consultationPrice"),
  );

  if (!name) {
    settingsError("El nombre de la clínica es obligatorio.");
  }
  if (consultationPriceCents === null || consultationPriceCents < 0) {
    settingsError("El precio de consulta no es válido.");
  }

  await mutateDb((db) => {
    db.clinic.name = name;
    db.clinic.phone = phone;
    db.clinic.address = address;
    db.clinic.openingHours = { start, end };
    db.clinic.consultationPriceCents = consultationPriceCents;
    audit(db, user, "clinic.updated", "clinics", db.clinic.id, {
      consultationPriceCents,
    });
  });

  settingsSaved("clinic");
}

/**
 * Da de alta a un colaborador (recepción u odontólogo/admin) dentro de la
 * clínica del administrador. En el demo la contraseña vive en el store local;
 * en producción el alta se replica con Supabase Auth Admin API.
 */
export async function createCollaboratorAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  const parsed = collaboratorSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    settingsError(firstError(parsed.error));
  }

  const data = parsed.data;
  const db = await readDb();
  const emailTaken = db.users.some(
    (candidate) => candidate.email.toLowerCase() === data.email,
  );
  if (emailTaken) {
    settingsError("Ese correo ya está registrado. Usa otro.");
  }

  const userId = newId();
  await mutateDb((mutable) => {
    mutable.users.push({
      id: userId,
      clinicId: admin.clinicId,
      fullName: data.fullName,
      email: data.email,
      password: data.password,
      role: data.role,
      active: true,
    });
    audit(mutable, admin, "user.created", "users", userId, {
      email: data.email,
      role: data.role,
    });
  });

  settingsSaved("collaborator");
}

/** Activa o desactiva el acceso de un colaborador. */
export async function toggleCollaboratorAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") ?? "").trim();

  const db = await readDb();
  const target = db.users.find(
    (candidate) =>
      candidate.id === userId && candidate.clinicId === admin.clinicId,
  );
  if (!target) {
    settingsError("No se encontró ese colaborador.");
  }
  if (target.id === admin.id) {
    settingsError("No puedes desactivar tu propia cuenta.");
  }
  if (target.active && target.role === "admin") {
    const otherAdmins = db.users.filter(
      (candidate) =>
        candidate.clinicId === admin.clinicId &&
        candidate.id !== target.id &&
        candidate.role === "admin" &&
        candidate.active,
    );
    if (otherAdmins.length === 0) {
      settingsError("Debe quedar al menos un administrador activo.");
    }
  }

  await mutateDb((mutable) => {
    const user = mutable.users.find(
      (candidate) =>
        candidate.id === userId && candidate.clinicId === admin.clinicId,
    );
    if (!user) return;
    user.active = !user.active;
    audit(
      mutable,
      admin,
      user.active ? "user.activated" : "user.deactivated",
      "users",
      user.id,
    );
  });

  settingsSaved("updated");
}

/** Restablece la contraseña de un colaborador de la misma clínica. */
export async function resetCollaboratorPasswordAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  const parsed = passwordResetSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    settingsError(firstError(parsed.error));
  }

  const { userId, password } = parsed.data;
  const db = await readDb();
  const target = db.users.find(
    (candidate) =>
      candidate.id === userId && candidate.clinicId === admin.clinicId,
  );
  if (!target) {
    settingsError("No se encontró ese colaborador.");
  }

  await mutateDb((mutable) => {
    const user = mutable.users.find(
      (candidate) =>
        candidate.id === userId && candidate.clinicId === admin.clinicId,
    );
    if (!user) return;
    user.password = password;
    audit(mutable, admin, "user.password_reset", "users", user.id);
  });

  settingsSaved("password");
}

export async function resetDemoAction(): Promise<void> {
  await requireAdmin();
  await resetDb();
  revalidatePath("/", "layout");
  redirect("/dashboard?reset=1");
}
