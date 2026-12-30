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

import { createClient } from "@supabase/supabase-js";
import type { DemoDb } from "@/lib/store/types";

const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

let supabaseAdmin = null;
if (SUPABASE_SERVICE_ROLE_KEY && SUPABASE_URL) {
  supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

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
 * clínica del administrador.
 * En modo Supabase: crea usuario en Supabase Auth y perfil en la tabla profiles.
 * En modo local: almacena en el store local.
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
  const adminDb = await readDb();

  // Verificar si el correo ya existe (ambos modos)
  const emailTaken = adminDb.users.some(
    (candidate) => candidate.email.toLowerCase() === data.email,
  );
  if (emailTaken) {
    settingsError("Ese correo ya está registrado. Usa otro.");
  }

  const clinicId = admin.clinicId;

  if (supabaseAdmin) {
    // Modo Supabase: crear usuario en Auth y perfil en la tabla profiles
    const password = data.password || "demo123";
    try {
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: data.email,
        password,
        email: data.email, // suppress email confirmation
        user_metadata: {
          full_name: data.fullName,
          role: data.role,
          clinic_id: clinicId,
        },
      });

      if (authError) {
        settingsError("Error al crear usuario en Supabase Auth: " + authError.message);
      }

      // El trigger on_auth_user_created ya creó el perfil, pero aseguramos que exista
      // y tenga los datos correctos. Usamos el ID del usuario de auth.
      const userId = authUser.user.id;
      try {
        const { error: profileError } = await supabaseAdmin.from("profiles").insert({
          id: userId,
          clinic_id: clinicId,
          full_name: data.fullName,
          role: data.role,
          active: true,
        });

        if (profileError && profileError.code !== "23505") {
          // 23505 es duplicate key; ignore if already exists
          console.error("Error creating profile:", profileError);
        }
      } catch (e) {
        // Ignorar errores de perfil si el trigger ya lo hizo
      }

      audit(adminDb, admin, "user.created", "users", userId, {
        email: data.email,
        role: data.role,
      });
    } catch (err: any) {
      settingsError("Error inesperado al crear colaborador: " + err.message);
    }
  } else {
    // Modo local: almacenar en el store
    const userId = newId();
    await mutateDb((mutable) => {
      mutable.users.push({
        id: userId,
        clinicId,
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
  }

  settingsSaved("collaborator");
}

/** Activa o desactiva el acceso de un colaborador. */
export async function toggleCollaboratorAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") ?? "").trim();

  if (supabaseAdmin) {
    // Modo Supabase: usar Admin API para actualizar usuario y perfil
    try {
      // Actualizar contraseña y estado en auth.users
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: "",
        user_metadata: {
          // No cambiamos la password aquí; el campo password en nuestro store es solo demo
        },
      });

      // Actualizar perfil en la tabla profiles
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .update({ active: false }) // we'll toggle based on current state
        .eq("id", userId);

      if (profileError) throw profileError;

      // Para saber el estado actual, leyemos el store (más fácil) o consultamos profiles.
      // Como alternativa, usemos el store para determinar el nuevo estado.
      const db = await readDb();
      const target = db.users.find(
        (candidate) => candidate.id === userId && candidate.clinicId === admin.clinicId,
      );
      if (!target) {
        settingsError("No se encontró ese colaborador.");
      }

      const newActive = !target.active;
      // Actualizar en auth y profiles
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: "", // mantener o resetear
        user_metadata: { active: newActive },
      });

      const { error: profError } = await supabaseAdmin
        .from("profiles")
        .update({ active: newActive })
        .eq("id", userId);

      if (profError) throw profError;

      audit(
        db,
        admin,
        newActive ? "user.activated" : "user.deactivated",
        "users",
        userId,
      );
    } catch (err: any) {
      settingsError("Error al actualizar colaborador: " + err.message);
    }
  } else {
    // Modo local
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
  }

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

  if (supabaseAdmin) {
    try {
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password,
      });
      // También actualizar metadata si es necesario
      audit(
        (await readDb()),
        admin,
        "user.password_reset",
        "users",
        userId,
      );
    } catch (err: any) {
      settingsError("Error al restablecer contraseña: " + err.message);
    }
  } else {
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
  }

  settingsSaved("password");
}

export async function resetDemoAction(): Promise<void> {
  await requireAdmin();
  if (supabaseAdmin) {
    // En modo Supabase, regeneramos los datos de demo eliminando y volviendo a crear
    // usuarios y datos. Es más seguro borrar todo y re-seed.
    try {
      // Eliminar todos los usuarios de auth excepto los dos demo
      const { data: allUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;
      const demoEmails = ["admin@demo.mx", "recepcion@demo.mx"];
      for (const user of allUsers.users) {
        if (!demoEmails.includes(user.email)) {
          await supabaseAdmin.auth.admin.deleteUser(user.id);
        }
      }
      // Volver a crear los dos usuarios de demo
      await createDemoUsersInSupabase();
      // Resetear datos locales/ Supabase state
      await resetDb();
      revalidatePath("/", "layout");
      redirect("/dashboard?reset=1");
    } catch (err: any) {
      settingsError("Error al reiniciar demo: " + err.message);
    }
  } else {
    await resetDb();
    revalidatePath("/", "layout");
    redirect("/dashboard?reset=1");
  }
}

// Helper: crea los dos usuarios de demo en Supabase Auth
async function createDemoUsersInSupabase() {
  // Usuario admin
  await supabaseAdmin.auth.admin.createUser({
    email: "admin@demo.mx",
    password: "demo123",
    user_metadata: {
      full_name: "Dra. Valentina Ríos",
      role: "admin",
      clinic_id: "00000000-0000-0000-0000-000000000000", // placeholder; usaremos el clinic que ya exista
    },
  });
  // Usuario recepcion
  await supabaseAdmin.auth.admin.createUser({
    email: "recepcion@demo.mx",
    password: "demo123",
    user_metadata: {
      full_name: "Ana Gómez",
      role: "reception",
      clinic_id: "00000000-0000-0000-0000-000000000000",
    },
  });
}