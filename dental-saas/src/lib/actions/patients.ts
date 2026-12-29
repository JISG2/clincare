"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { mutateDb } from "@/lib/store/db";
import { audit, newId, nowISO, redirectTarget } from "@/lib/store/helpers";
import type {
  ClinicalNote,
  MedicalHistory,
  OdontogramEvent,
  Patient,
} from "@/lib/store/types";
import { normalizePhone } from "@/lib/format";
import { localDateTimeToISO } from "@/lib/dates";
import {
  appointmentSchema,
  firstError,
  formObject,
  noteSchema,
  odontogramEventSchema,
  patientSchema,
} from "@/lib/validations/schemas";

export async function createPatientAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = patientSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    redirect(`/pacientes/nuevo?error=${encodeURIComponent(firstError(parsed.error))}`);
  }
  const data = parsed.data;
  let patientId = "";

  await mutateDb((db) => {
    const patient: Patient = {
      id: newId(),
      clinicId: user.clinicId,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: normalizePhone(data.phone),
      email: data.email,
      birthDate: data.birthDate || null,
      sex: data.sex || null,
      address: data.address,
      notes: data.notes,
      consent: data.consent === "on",
      status: "active",
      createdAt: nowISO(),
    };
    db.patients.push(patient);
    const history: MedicalHistory = {
      patientId: patient.id,
      reason: "",
      medicalBackground: "",
      dentalBackground: "",
      allergies: "",
      medications: "",
      conditions: "",
      surgeries: "",
      habits: "",
      incomplete: true,
      updatedAt: nowISO(),
    };
    db.medicalHistories.push(history);
    audit(db, user, "patient.created", "patients", patient.id, {
      name: `${patient.firstName} ${patient.lastName}`,
    });
    patientId = patient.id;
  });

  revalidatePath("/pacientes");
  revalidatePath("/dashboard");
  redirect(`/pacientes/${patientId}?tab=datos&saved=1`);
}

export async function updatePatientAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const patientId = String(formData.get("patientId") ?? "");
  const parsed = patientSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    redirect(
      `/pacientes/${patientId}?tab=datos&error=${encodeURIComponent(firstError(parsed.error))}`,
    );
  }
  const data = parsed.data;

  await mutateDb((db) => {
    const patient = db.patients.find(
      (candidate) =>
        candidate.id === patientId && candidate.clinicId === user.clinicId,
    );
    if (!patient) return;
    patient.firstName = data.firstName;
    patient.lastName = data.lastName;
    patient.phone = normalizePhone(data.phone);
    patient.email = data.email;
    patient.birthDate = data.birthDate || null;
    patient.sex = data.sex || null;
    patient.address = data.address;
    patient.notes = data.notes;
    patient.consent = data.consent === "on";
    audit(db, user, "patient.updated", "patients", patient.id);
  });

  revalidatePath(`/pacientes/${patientId}`);
  revalidatePath("/pacientes");
  redirect(`/pacientes/${patientId}?tab=datos&saved=1`);
}

export async function updateMedicalHistoryAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const patientId = String(formData.get("patientId") ?? "");
  const fields = {
    reason: String(formData.get("reason") ?? "").trim(),
    medicalBackground: String(formData.get("medicalBackground") ?? "").trim(),
    dentalBackground: String(formData.get("dentalBackground") ?? "").trim(),
    allergies: String(formData.get("allergies") ?? "").trim(),
    medications: String(formData.get("medications") ?? "").trim(),
    conditions: String(formData.get("conditions") ?? "").trim(),
    surgeries: String(formData.get("surgeries") ?? "").trim(),
    habits: String(formData.get("habits") ?? "").trim(),
  };

  await mutateDb((db) => {
    let history = db.medicalHistories.find(
      (candidate) => candidate.patientId === patientId,
    );
    if (!history) {
      history = {
        patientId,
        ...fields,
        incomplete: false,
        updatedAt: nowISO(),
      };
      db.medicalHistories.push(history);
    } else {
      Object.assign(history, fields, {
        incomplete: false,
        updatedAt: nowISO(),
      });
    }
    audit(db, user, "history.updated", "medical_histories", patientId);
  });

  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/pacientes/${patientId}?tab=historia&saved=1`);
}

export async function createNoteAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const parsed = noteSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    const patientId = String(formData.get("patientId") ?? "");
    redirect(
      `/pacientes/${patientId}?tab=notas&error=${encodeURIComponent(firstError(parsed.error))}`,
    );
  }
  const data = parsed.data;

  await mutateDb((db) => {
    const note: ClinicalNote = {
      id: newId(),
      clinicId: user.clinicId,
      patientId: data.patientId,
      appointmentId: data.appointmentId || null,
      authorId: user.id,
      status: "draft",
      reason: data.reason,
      observations: data.observations,
      diagnosis: data.diagnosis,
      procedures: data.procedures,
      plan: data.plan,
      evolution: data.evolution,
      finalizedAt: null,
      createdAt: nowISO(),
    };
    db.clinicalNotes.push(note);
    audit(db, user, "note.created", "clinical_notes", note.id);
  });

  revalidatePath(`/pacientes/${data.patientId}`);
  redirect(`/pacientes/${data.patientId}?tab=notas&saved=1`);
}

export async function finalizeNoteAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const noteId = String(formData.get("noteId") ?? "");
  const patientId = String(formData.get("patientId") ?? "");
  const redirectTo = redirectTarget(
    formData.get("redirectTo"),
    `/pacientes/${patientId}?tab=notas`,
  );

  await mutateDb((db) => {
    const note = db.clinicalNotes.find(
      (candidate) =>
        candidate.id === noteId && candidate.clinicId === user.clinicId,
    );
    if (!note || note.status === "final") return;
    note.status = "final";
    note.finalizedAt = nowISO();
    audit(db, user, "note.finalized", "clinical_notes", note.id);
  });

  revalidatePath(`/pacientes/${patientId}`);
  redirect(redirectTo);
}

export async function registerOdontogramEventAction(
  formData: FormData,
): Promise<void> {
  const user = await requireAdmin();
  const parsed = odontogramEventSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    const patientId = String(formData.get("patientId") ?? "");
    redirect(
      `/pacientes/${patientId}?tab=odontograma&error=${encodeURIComponent(firstError(parsed.error))}`,
    );
  }
  const data = parsed.data;
  let missingPatient = false;

  await mutateDb((db) => {
    const patient = db.patients.find(
      (candidate) =>
        candidate.id === data.patientId && candidate.clinicId === user.clinicId,
    );
    if (!patient) {
      missingPatient = true;
      return;
    }
    const event: OdontogramEvent = {
      id: newId(),
      clinicId: user.clinicId,
      patientId: patient.id,
      tooth: data.tooth,
      condition: data.condition,
      stage: data.stage,
      note: data.note,
      authorId: user.id,
      createdAt: nowISO(),
    };
    db.odontogramEvents.push(event);
    audit(db, user, "odontogram.event_created", "odontogram_events", event.id, {
      tooth: event.tooth,
      condition: event.condition,
      stage: event.stage,
    });
  });

  if (missingPatient) {
    redirect("/pacientes?error=Paciente%20no%20encontrado");
  }

  revalidatePath(`/pacientes/${data.patientId}`);
  redirect(`/pacientes/${data.patientId}?tab=odontograma&saved=odontograma`);
}

export async function createAppointmentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = appointmentSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    redirect(
      `/agenda?date=${encodeURIComponent(String(formData.get("date") ?? ""))}&error=${encodeURIComponent(firstError(parsed.error))}`,
    );
  }
  const data = parsed.data;

  const startsAt = localDateTimeToISO(data.date, data.time);
  const endsAt = new Date(
    new Date(startsAt).getTime() + data.duration * 60_000,
  ).toISOString();

  let conflict = false;
  await mutateDb((db) => {
    const overlaps = db.appointments.some(
      (appointment) =>
        appointment.clinicId === user.clinicId &&
        appointment.practitionerId === user.id &&
        !["cancelled", "no_show"].includes(appointment.status) &&
        new Date(appointment.startsAt) < new Date(endsAt) &&
        new Date(appointment.endsAt) > new Date(startsAt),
    );
    if (overlaps) {
      conflict = true;
      return;
    }
    const appointmentId = newId();
    db.appointments.push({
      id: appointmentId,
      clinicId: user.clinicId,
      patientId: data.patientId,
      practitionerId: user.id,
      startsAt,
      endsAt,
      reason: data.reason,
      status: "scheduled",
      notes: data.notes ?? "",
      createdAt: nowISO(),
    });
    audit(db, user, "appointment.created", "appointments", appointmentId, {
      startsAt,
    });
  });

  if (conflict) {
    redirect(
      `/agenda?date=${data.date}&error=${encodeURIComponent("Ese horario se cruza con otra cita.")}`,
    );
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath(`/pacientes/${data.patientId}`);
  redirect(`/agenda?date=${data.date}&saved=1`);
}

export async function rescheduleAppointmentAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const duration = Number(formData.get("duration") ?? 30);
  const redirectTo = redirectTarget(
    formData.get("redirectTo"),
    `/agenda?date=${date}`,
  );

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    redirect(
      `${redirectTo}${redirectTo.includes("?") ? "&" : "?"}error=${encodeURIComponent("Fecha u hora inválida.")}`,
    );
  }

  const startsAt = localDateTimeToISO(date, time);
  const endsAt = new Date(
    new Date(startsAt).getTime() + duration * 60_000,
  ).toISOString();

  let conflict = false;
  await mutateDb((db) => {
    const appointment = db.appointments.find(
      (candidate) =>
        candidate.id === appointmentId &&
        candidate.clinicId === user.clinicId,
    );
    if (!appointment) return;

    conflict = db.appointments.some(
      (candidate) =>
        candidate.id !== appointmentId &&
        candidate.clinicId === user.clinicId &&
        candidate.practitionerId === appointment.practitionerId &&
        !["cancelled", "no_show"].includes(candidate.status) &&
        new Date(candidate.startsAt) < new Date(endsAt) &&
        new Date(candidate.endsAt) > new Date(startsAt),
    );
    if (conflict) return;

    appointment.startsAt = startsAt;
    appointment.endsAt = endsAt;
    appointment.status = "scheduled";
    audit(db, user, "appointment.rescheduled", "appointments", appointment.id, {
      startsAt,
    });
  });

  if (conflict) {
    redirect(
      `${redirectTo}${redirectTo.includes("?") ? "&" : "?"}error=${encodeURIComponent("Ese horario se cruza con otra cita.")}`,
    );
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  redirect(redirectTo);
}

export async function updateAppointmentStatusAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const status = String(formData.get("status") ?? "");
  const redirectTo = redirectTarget(formData.get("redirectTo"), "/agenda");
  const allowed = [
    "scheduled",
    "confirmed",
    "arrived",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
  ];
  if (!allowed.includes(status)) {
    redirect(redirectTo);
  }

  await mutateDb((db) => {
    const appointment = db.appointments.find(
      (candidate) =>
        candidate.id === appointmentId &&
        candidate.clinicId === user.clinicId,
    );
    if (!appointment) return;
    appointment.status = status as typeof appointment.status;
    audit(db, user, "appointment.status_changed", "appointments", appointment.id, {
      status,
    });
  });

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  redirect(redirectTo);
}
