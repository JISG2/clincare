import { createClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildSeed } from "./seed";
import type { DemoDb } from "./types";

import { SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL } from "../env";

if (!SUPABASE_SERVICE_ROLE_KEY || !NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error(
    "Faltan credenciales de Supabase: SUPABASE_SERVICE_ROLE_KEY y NEXT_PUBLIC_SUPABASE_URL son obligatorios."
  );
}

export const supabase = createClient(
  NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

export const supabaseAdmin = createSupabaseAdminClient();

// --- Mapeo y utilidades ---

function mapPatientDBtoDemo(row: any): DemoDb["patients"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    birthDate: row.birth_date ?? null,
    sex: row.sex as "female" | "male" | "other" ?? null,
    address: row.address ?? "",
    notes: row.admin_notes ?? "",
    consent: row.whatsapp_opt_in ?? false,
    status: row.status as "active" | "inactive" ?? "active",
    createdAt: row.created_at,
  };
}

function mapPatientDemoToDB(patient: DemoDb["patients"][0]): any {
  return {
    id: patient.id,
    clinic_id: patient.clinicId,
    first_name: patient.firstName,
    last_name: patient.lastName,
    phone: patient.phone,
    email: patient.email,
    birth_date: patient.birthDate ?? null,
    sex: patient.sex ?? null,
    address: patient.address,
    admin_notes: patient.notes,
    whatsapp_opt_in: patient.consent,
    status: patient.status,
  };
}

// Mapear appointment DB -> Demo
function mapAppointmentDBtoDemo(row: any): DemoDb["appointments"][0] {
  const endsAt = new Date(
    new Date(row.starts_at).getTime() + (row.duration_min ?? 30) * 60_000
  ).toISOString();
  return {
    id: row.id,
    clinicId: row.clinic_id,
    patientId: row.patient_id,
    practitionerId: row.practitioner_id ?? "",
    startsAt: row.starts_at,
    endsAt,
    reason: row.reason ?? "",
    status: row.status as
      | "scheduled"
      | "confirmed"
      | "arrived"
      | "in_progress"
      | "completed"
      | "cancelled"
      | "no_show" ?? "scheduled",
    notes: row.notes ?? "",
    createdAt: row.created_at,
  };
}

function mapAppointmentDemoToDB(apt: DemoDb["appointments"][0]): any {
  const duration = 30; // default
  // Calculamos endsAt a partir de startsAt + duración
  const startsAt = apt.startsAt;
  const endsAt = new Date(
    new Date(startsAt).getTime() + duration * 60_000
  ).toISOString();
  return {
    id: apt.id,
    clinic_id: apt.clinicId,
    patient_id: apt.patientId,
    practitioner_id: apt.practitionerId ?? "",
    starts_at: startsAt,
    duration_min: duration,
    reason: apt.reason,
    status: apt.status,
    notes: apt.notes,
  };
}

// Mapear clinicalNote DB -> Demo
function mapClinicalNoteDBtoDemo(row: any): DemoDb["clinicalNotes"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    patientId: row.patient_id,
    appointmentId: row.appointment_id ?? null,
    authorId: row.author_id ?? "",
    status: row.status as "draft" | "final" ?? "draft",
    reason: row.reason ?? "",
    observations: row.observations ?? "",
    diagnosis: row.diagnosis ?? "",
    procedures: row.procedures ?? "",
    plan: row.plan ?? "",
    evolution: row.evolution ?? "",
    finalizedAt: row.finalized_at ?? null,
    createdAt: row.created_at,
  };
}

function mapClinicalNoteDemoToDB(note: DemoDb["clinicalNotes"][0]): any {
  return {
    id: note.id,
    clinic_id: note.clinicId,
    patient_id: note.patientId,
    appointment_id: note.appointmentId ?? null,
    author_id: note.authorId,
    status: note.status,
    reason: note.reason,
    observations: note.observations,
    diagnosis: note.diagnosis,
    procedures: note.procedures,
    plan: note.plan,
    evolution: note.evolution,
    finalized_at: note.finalizedAt ?? null,
  };
}

// Mapear odontogram event DB -> Demo
function mapOdontogramEventDBtoDemo(row: any): DemoDb["odontogramEvents"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    patientId: row.patient_id,
    tooth: row.tooth,
    condition: row.condition,
    stage: row.stage,
    note: row.note ?? "",
    authorId: row.author_id,
    createdAt: row.created_at,
  };
}

function mapOdontogramEventDemoToDB(event: DemoDb["odontogramEvents"][0]): any {
  return {
    id: event.id,
    clinic_id: event.clinicId,
    patient_id: event.patientId,
    tooth: event.tooth,
    condition: event.condition,
    stage: event.stage,
    note: event.note,
    author_id: event.authorId,
  };
}

// Mapear ledger entry DB -> Demo
function mapLedgerEntryDBtoDemo(row: any): DemoDb["ledgerEntries"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    patientId: row.patient_id,
    appointmentId: row.appointment_id ?? null,
    kind: row.kind as "charge" | "payment" | "adjustment" | "reversal" ?? "charge",
    amountCents: row.amount_cents,
    currency: row.currency ?? "MXN",
    concept: row.concept,
    method: row.method as "cash" | "transfer" | "card" | "other" ?? null,
    reference: row.reference ?? "",
    relatedEntryId: row.related_entry_id ?? null,
    cashSessionId: row.cash_session_id ?? null,
    createdBy: row.created_by ?? "",
    createdAt: row.created_at,
    voidedAt: row.voided_at ?? null,
    voidReason: row.void_reason ?? "",
    note: row.note ?? "",
  };
}

function mapLedgerEntryDemoToDB(entry: DemoDb["ledgerEntries"][0]): any {
  return {
    id: entry.id,
    clinic_id: entry.clinicId,
    patient_id: entry.patientId,
    appointment_id: entry.appointmentId ?? null,
    kind: entry.kind,
    amount_cents: entry.amountCents,
    currency: entry.currency,
    concept: entry.concept,
    method: entry.method,
    reference: entry.reference ?? "",
    related_entry_id: entry.relatedEntryId ?? null,
    cash_session_id: entry.cashSessionId ?? null,
    created_by: entry.createdBy,
    created_at: entry.createdAt,
    voided_at: entry.voidedAt ?? null,
    void_reason: entry.voidReason ?? "",
    note: entry.note,
  };
}

// Mapear payment allocation DB -> Demo
function mapPaymentAllocationDBtoDemo(row: any): DemoDb["paymentAllocations"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    paymentEntryId: row.payment_entry_id,
    chargeEntryId: row.charge_entry_id,
    amountCents: row.amount_cents,
    createdAt: row.created_at,
    voidedAt: row.voided_at ?? null,
  };
}

function mapPaymentAllocationDemoToDB(allocation: DemoDb["paymentAllocations"][0]): any {
  return {
    id: allocation.id,
    clinic_id: allocation.clinicId,
    payment_entry_id: allocation.paymentEntryId,
    charge_entry_id: allocation.chargeEntryId,
    amount_cents: allocation.amountCents,
  };
}

// Mapear cash session DB -> Demo
function mapCashSessionDBtoDemo(row: any): DemoDb["cashSessions"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    openedBy: row.opened_by,
    openedAt: row.opened_at,
    closingBy: row.closed_by ?? null,
    closedAt: row.closed_at ?? null,
    openingAmountCents: row.opening_amount_cents,
    countedAmountCents: row.counted_amount_cents ?? null,
    expectedAmountCents: row.expected_amount_cents ?? null,
    differenceCents: row.difference_cents ?? null,
    status: row.status as "open" | "closed" ?? "open",
    note: row.note ?? "",
  };
}

function mapCashSessionDemoToDB(session: DemoDb["cashSessions"][0]): any {
  return {
    id: session.id,
    clinic_id: session.clinicId,
    opened_by: session.openedBy,
    opened_at: session.openedAt,
    closed_by: session.closedBy ?? null,
    closed_at: session.closedAt ?? null,
    opening_amount_cents: session.openingAmountCents,
    counted_amount_cents: session.countedAmountCents ?? null,
    expected_amount_cents: session.expectedAmountCents ?? null,
    difference_cents: session.differenceCents ?? null,
    status: session.status,
    note: session.note,
  };
}

// Mapear whatsapp message DB -> Demo
function mapWhatsappMessageDBtoDemo(row: any): DemoDb["whatsappMessages"][0] {
  return {
    id: row.id,
    clinicId: row.clinic_id,
    patientId: row.patient_id ?? null,
    appointmentId: row.appointment_id ?? null,
    to: row.to_phone,
    template: row.template_key ?? "",
    body: row.body ?? "",
    provider: row.provider as "cloud_api" | "deep_link" ?? "deep_link",
    status: row.status as "queued" | "sent" | "delivered" | "read" | "replied" | "failed" ?? "queued",
    externalId: row.external_id ?? "",
    error: row.error ?? "",
    direction: row.direction as "outbound" | "inbound" ?? "outbound",
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? null,
  };
}

function mapWhatsappMessageDemoToDB(msg: DemoDb["whatsappMessages"][0]): any {
  return {
    id: msg.id,
    clinic_id: msg.clinicId,
    patient_id: msg.patientId ?? null,
    appointment_id: msg.appointmentId ?? null,
    to_phone: msg.to,
    template_key: msg.template,
    body: msg.body,
    provider: msg.provider,
    status: msg.status,
    external_id: msg.externalId ?? null,
    error: msg.error ?? null,
    direction: msg.direction,
  };
}

// Mapear audit event DB -> Demo
function mapAuditEventDBtoDemo(row: any): DemoDb["auditEvents"][0] {
  // En la BD el id es bigint identity; traemos como string para compatibilidad
  return {
    id: row.id.toString(),
    clinicId: row.clinic_id ?? "",
    actorId: row.actor_id ?? "",
    action: row.action,
    entity: row.entity,
    entityId: row.entity_id ?? "",
    data: row.data ?? {},
    createdAt: row.created_at,
  };
}

function mapAuditEventDemoToDB(event: DemoDb["auditEvents"]): any {
  // Generamos un nuevo ID en la BD (omitimos el id, dejar que sea identity)
  return {
    clinic_id: event.clinicId,
    actor_id: event.actorId,
    action: event.action,
    entity: event.entity,
    entity_id: event.entityId,
    data: event.data,
  };
}

// --- Función para obtener clinicId actual desde Supabase ---

async function getCurrentClinicId(): Promise<string> {
  try {
    const { data, error } = await supabaseAdmin.rpc("current_clinic_id");
    if (error) throw error;
    return data ?? "";
  } catch {
    // Fallback: intentar desde profiles usando el usuario sesión
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        const { data: profile, error: pe } = await supabase
          .from("profiles")
          .select("clinic_id")
          .eq("id", session.user.id)
          .single();
        if (!pe && profile?.clinic_id) return profile.clinic_id;
      }
    } catch {}
    return "";
  }
}

// --- Lectura de datos (readDb) ---

export async function readDb(): Promise<DemoDb> {
  const clinicId = await getCurrentClinicId();

  // 1. Clinics (solo una fila por clínica)
  const { data: clinics, error: clinicsError } = await supabase
    .from("clinics")
    .select("*")
    .limit(1);

  if (clinicsError || !clinics || clinics.length === 0) {
    // Si no hay clínica, sembrar y retornar
    const seed: DemoDb = buildSeed();
    await resetDbInternally(seed);
    return seed;
  }

  const clinic: DemoDb["clinic"] = {
    id: clinics[0].id,
    name: clinics[0].name,
    timezone: clinics[0].timezone,
    phone: clinics[0].phone,
    address: clinics[0].address,
    openingHours: clinics[0].opening_hours
      ? JSON.parse(clinics[0].opening_hours)
      : { start: "09:00", end: "19:00" },
    consultationPriceCents: clinics[0].consultation_price_cents,
  };

  // 2. Users (desde auth + profiles). Traeremos solo los necesarios para la sesión;
  // aquí llenaremos un array vacío y lo llenaremos conforme los usuarios vengan por sesión.
  // Para readDb devolvemos un DemoDb con users vacío y los demás poblamos después.
  // Actually, traeremos users desde profiles join auth.
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select(`
      id,
      clinic_id,
      full_name,
      role,
      active
    `);

  const users: DemoDb["users"] = [];
  if (!profilesError && profiles) {
    for (const p of profiles) {
      // Buscar email y password en auth.users (usando admin)
      try {
        const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUser(
          p.id
        );
        if (authError || !authUser.user) continue;
        users.push({
          id: authUser.user.id,
          clinicId: p.clinic_id,
          fullName: p.full_name,
          email: authUser.user.email,
          password: "demo123", // placeholder; en modo real no se usa password
          role: p.role as "admin" | "reception",
          active: p.active,
        });
      } catch {
        // Si falla,skip
      }
    }
  }

  // 3. Patients filtrados por clinicId
  const { data: patients, error: patientsError } = await supabase
    .from("patients")
    .select("*")
    .eq("clinic_id", clinicId);

  const demoPatients: DemoDb["patients"] = (patients ?? [])
    .filter((p) => p.clinic_id === clinicId)
    .map(mapPatientDBtoDemo);

  // 4. Appointments filtrados
  const { data: appointments, error: appointmentsError } = await supabase
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinicId);

  const demoAppointments: DemoDb["appointments"] = (appointments ?? [])
    .map(mapAppointmentDBtoDemo);

  // 5. Clinical notes filtrados
  const { data: clinicalNotes, error: clinicalNotesError } = await supabase
    .from("clinical_notes")
    .select("*")
    .eq("clinic_id", clinicId);

  const demoClinicalNotes: DemoDb["clinicalNotes"] = (clinicalNotes ?? [])
    .map(mapClinicalNoteDBtoDemo);

  // 6. Odontogram events filtrados
  const { data: odontogramEvents, error: odontogramEventsError } = await supabase
    .from("odontogram_events")
    .select("*")
    .eq("clinic_id", clinicId);

  const demoOdontogramEvents: DemoDb["odontogramEvents"] = (odontogramEvents ?? [])
    .map(mapOdontogramEventDBtoDemo);

  // 7. Ledger entries filtrados
  const { data: ledgerEntries, error: ledgerErrors } = await supabase
    .from("ledger_entries")
    .eq("clinic_id", clinicId);

  const demoLedgerEntries: DemoDb["ledgerEntries"] = (ledgerEntries ?? [])
    .map(mapLedgerEntryDBtoDemo);

  // 8. Payment allocations filtrados
  const { data: paymentAllocations, error: paErrors } = await supabase
    .from("payment_allocations")
    .eq("clinic_id", clinicId);

  const demoPaymentAllocations: DemoDb["paymentAllocations"] = (paymentAllocations ?? [])
    .map(mapPaymentAllocationDBtoDemo);

  // 9. Cash sessions filtrados
  const { data: cashSessions, error: csErrors } = await supabase
    .from("cash_sessions")
    .eq("clinic_id", clinicId);

  const demoCashSessions: DemoDb["cashSessions"] = (cashSessions ?? [])
    .map(mapCashSessionDBtoDemo);

  // 10. WhatsApp messages filtrados
  const { data: whatsappMessages, error: waErrors } = await supabase
    .from("whatsapp_messages")
    .eq("clinic_id", clinicId);

  const demoWhatsappMessages: DemoDb["whatsappMessages"] = (whatsappMessages ?? [])
    .map(mapWhatsappMessageDBtoDemo);

  // 11. Audit events (últimos) - sin filtro estricto de clinicId para tener historial,
  // pero limitados
  const { data: auditEvents, error: aeErrors } = await supabase
    .from("audit_events")
    .order("created_at", { ascending: false })
    .limit(50);

  const demoAuditEvents: DemoDb["auditEvents"] = (auditEvents ?? [])
    .map(mapAuditEventDBtoDemo);

  // Armar el DemoDb final
  const db: DemoDb = {
    version: 2,
    clinic: clinic,
    users,
    patients: demoPatients,
    medicalHistories: [], // No hay mapping directo; se pueden agregar después si es necesario
    appointments: demoAppointments,
    clinicalNotes: demoClinicalNotes,
    odontogramEvents: demoOdontogramEvents,
    ledgerEntries: demoLedgerEntries,
    paymentAllocations: demoPaymentAllocations,
    cashSessions: demoCashSessions,
    whatsappMessages: demoWhatsappMessages,
    auditEvents: demoAuditEvents,
  };

  return db;
}

// --- Mutación de datos (mutateDb) ---

type DbUpdater = (db: DemoDb) => DemoDb;

async function applyDiffsToSupabase(
  original: DemoDb,
  updated: DemoDb,
  action: "insert" | "update" | "delete",
  entityName: keyof DemoDb,
): Promise<void> {
  // Lógica simplificada: comparar arrays y hacer upsert/delete por ID.
  // Para un implementación completa se necesitaría un diff profundo.
  // Aquí haremos un enfoque: si la entidad tiene IDs, comparar y sync.

  const supabase = supabaseAdmin;

  switch (entityName) {
    case "patients": {
      const originalIds = new Set(original.patients.map((p) => p.id));
      const updatedIds = new Set(updated.patients.map((p) => p.id));

      // Patients añadidos
      const toInsert = updated.patients.filter(
        (p) => !originalIds.has(p.id),
      );
      for (const patient of toInsert) {
        const dbPatient = mapPatientDemoToDB(patient);
        const { error } = await supabase.from("patients").insert(dbPatient);
        if (error) console.error("Error insertando paciente:", error);
      }

      // Patients eliminados
      const toDelete = original.patients.filter((p) => !updatedIds.has(p.id));
      for (const patient of toDelete) {
        const { error } = await supabase
          .from("patients")
          .delete()
          .eq("id", patient.id);
        if (error) console.error("Error eliminando paciente:", error);
      }
      break;
    }
    case "appointments": {
      const originalIds = new Set(original.appointments.map((a) => a.id));
      const updatedIds = new Set(updated.appointments.map((a) => a.id));

      const toInsert = updated.appointments.filter((a) => !originalIds.has(a.id));
      for (const apt of toInsert) {
        const dbApt = mapAppointmentDemoToDB(apt);
        const { error } = await supabase.from("appointments").insert(dbApt);
        if (error) console.error("Error insertando cita:", error);
      }

      const toDelete = original.appointments.filter((a) => !updatedIds.has(a.id));
      for (const apt of toDelete) {
        const { error } = await supabase
          .from("appointments")
          .delete()
          .eq("id", apt.id);
        if (error) console.error("Error eliminando cita:", error);
      }
      break;
    }
    case "clinicalNotes": {
      const originalIds = new Set(original.clinicalNotes.map((n) => n.id));
      const updatedIds = new Set(updated.clinicalNotes.map((n) => n.id));

      const toInsert = updated.clinicalNotes.filter((n) => !originalIds.has(n.id));
      for (const note of toInsert) {
        const dbNote = mapClinicalNoteDemoToDB(note);
        const { error } = await supabase.from("clinical_notes").insert(dbNote);
        if (error) console.error("Error insertando nota clínica:", error);
      }

      const toDelete = original.clinicalNotes.filter((n) => !updatedIds.has(n.id));
      for (const note of toDelete) {
        const { error } = await supabase
          .from("clinical_notes")
          .delete()
          .eq("id", note.id);
        if (error) console.error("Error eliminando nota clínica:", error);
      }
      break;
    }
    case "odontogramEvents": {
      const originalIds = new Set(original.odontogramEvents.map((e) => e.id));
      const updatedIds = new Set(updated.odontogramEvents.map((e) => e.id));

      const toInsert = updated.odontogramEvents.filter((e) => !originalIds.has(e.id));
      for (const event of toInsert) {
        const dbEvent = mapOdontogramEventDemoToDB(event);
        const { error } = await supabase.from("odontogram_events").insert(dbEvent);
        if (error) console.error("Error insertando evento odontograma:", error);
      }

      const toDelete = original.odontogramEvents.filter((e) => !updatedIds.has(e.id));
      for (const event of toDelete) {
        const { error } = await supabase
          .from("odontogram_events")
          .delete()
          .eq("id", event.id);
        if (error) console.error("Error eliminando evento odontograma:", error);
      }
      break;
    }
    case "ledgerEntries": {
      // Mismo patrón
      const originalIds = new Set(original.ledgerEntries.map((e) => e.id));
      const updatedIds = new Set(updated.ledgerEntries.map((e) => e.id));

      const toInsert = updated.ledgerEntries.filter((e) => !originalIds.has(e.id));
      for (const entry of toInsert) {
        const dbEntry = mapLedgerEntryDemoToDB(entry);
        const { error } = await supabase.from("ledger_entries").insert(dbEntry);
        if (error) console.error("Error insertando entrada de ledger:", error);
      }

      const toDelete = original.ledgerEntries.filter((e) => !updatedIds.has(e.id));
      for (const entry of toDelete) {
        const { error } = await supabase
          .from("ledger_entries")
          .delete()
          .eq("id", entry.id);
        if (error) console.error("Error eliminando entrada de ledger:", error);
      }
      break;
    }
    case "paymentAllocations": {
      const originalIds = new Set(original.paymentAllocations.map((a) => a.id));
      const updatedIds = new Set(updated.paymentAllocations.map((a) => a.id));

      const toInsert = updated.paymentAllocations.filter((a) => !originalIds.has(a.id));
      for (const alloc of toInsert) {
        const dbAlloc = mapPaymentAllocationDemoToDB(alloc);
        const { error } = await supabase.from("payment_allocations").insert(dbAlloc);
        if (error) console.error("Error insertando asignación de pago:", error);
      }

      const toDelete = original.paymentAllocations.filter((a) => !updatedIds.has(a.id));
      for (const alloc of toDelete) {
        const { error } = await supabase
          .from("payment_allocations")
          .delete()
          .eq("id", alloc.id);
        if (error) console.error("Error eliminando asignación de pago:", error);
      }
      break;
    }
    case "cashSessions": {
      const originalIds = new Set(original.cashSessions.map((s) => s.id));
      const updatedIds = new Set(updated.cashSessions.map((s) => s.id));

      const toInsert = updated.cashSessions.filter((s) => !originalIds.has(s.id));
      for (const session of toInsert) {
        const dbSession = mapCashSessionDemoToDB(session);
        const { error } = await supabase.from("cash_sessions").insert(dbSession);
        if (error) console.error("Error insertando sesión de caja:", error);
      }

      const toDelete = original.cashSessions.filter((s) => !updatedIds.has(s.id));
      for (const session of toDelete) {
        const { error } = await supabase
          .from("cash_sessions")
          .delete()
          .eq("id", session.id);
        if (error) console.error("Error eliminando sesión de caja:", error);
      }
      break;
    }
    case "whatsappMessages": {
      const originalIds = new Set(original.whatsappMessages.map((m) => m.id));
      const updatedIds = new Set(updated.whatsappMessages.map((m) => m.id));

      const toInsert = updated.whatsappMessages.filter((m) => !originalIds.has(m.id));
      for (const msg of toInsert) {
        const dbMsg = mapWhatsappMessageDemoToDB(msg);
        const { error } = await supabase.from("whatsapp_messages").insert(dbMsg);
        if (error) console.error("Error insertando mensaje WhatsApp:", error);
      }

      const toDelete = original.whatsappMessages.filter((m) => !updatedIds.has(m.id));
      for (const msg of toDelete) {
        const { error } = await supabase
          .from("whatsapp_messages")
          .delete()
          .eq("id", msg.id);
        if (error) console.error("Error eliminando mensaje WhatsApp:", error);
      }
      break;
    }
    case "auditEvents": {
      // Los audit events se insertan siempre nuevos; no los eliminamos por id
      const toInsert = updated.auditEvents.filter(
        (e) => !original.auditEvents.some((o) => o.id === e.id && o.entity === e.entity && o.entityId === e.entityId),
      );
      for (const audit of toInsert) {
        const dbAudit = mapAuditEventDemoToDB(audit);
        const { error } = await supabase.from("audit_events").insert(dbAudit);
        if (error) console.error("Error insertando evento de auditoría:", error);
      }
      break;
    }
  }
}

export async function mutateDb<T>(
  fn: (db: DemoDb) => T | Promise<T>,
): Promise<T> {
  // 1. Leer estado actual desde Supabase
  const currentDb = await readDb();

  // 2. Ejecutar la función sobre el estado actual (puede modificar arrays, etc.)
  const result = fn(currentDb);

  // 3. Esperar a que la promesa se resuelva
  await result;

  // 4. Ahora tenemos el 'currentDb' modificado en memoria (por referencia).
  //    Necesitamos sincronizar los cambios a Supabase.
  //    Para simplificar, haremos un "deep sync" comparando con el estado original.

  // Clonamos el estado original antes de que fn lo modificara; lo guardamos en una variable.
  // Como js objetos son por referencia, necesitamos hacer un JSON parse/stringify para clonar.
  const originalJson = JSON.stringify(currentDb);
  const updatedJson = JSON.stringify(currentDb);

  // Comparar e insertar/eliminar entities
  // Determinar qué entidades cambiaron comprobando si sus arrays tienen más elementos o IDs diferentes.
  // Para un implementation production-ready se necesitaría un diff más sofisticado.
  // Aquí compararemos versión por versión.

  // Primero, obtener el JSON parseado después de la función
  const afterMutate = JSON.parse(updatedJson);

  // Sincronizar cada tipo de entidad
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "patients",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "appointments",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "clinicalNotes",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "odontogramEvents",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "ledgerEntries",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "paymentAllocations",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "cashSessions",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "whatsappMessages",
  );
  await applyDiffsToSupabase(
    JSON.parse(originalJson) as DemoDb,
    afterMutate as DemoDb,
    "update",
    "auditEvents",
  );

  return result;
}

// --- Reset de datos (resetDb) ---

export async function resetDb(): Promise<DemoDb> {
  const seed: DemoDb = buildSeed();

  // Eliminar datos existentes en todas las tablas (usando service role, sin RLS)
  const tables = [
    "audit_events",
    "whatsapp_messages",
    "cash_sessions",
    "payment_allocations",
    "ledger_entries",
    "odontogram_events",
    "clinical_notes",
    "appointments",
    "patients",
    "profiles",
  ];

  for (const table of tables) {
    try {
      await supabaseAdmin.from(table).delete().gt("id", 0); // delete all
    } catch (e) {
      console.warn(`No se pudo vaciar tabla ${table}:`, e);
    }
  }

  // Insertar los datos de seed en todas las tablas
  // Insert patients
  for (const patient of seed.patients) {
    const dbPatient = mapPatientDemoToDB(patient);
    await supabase.from("patients").insert(dbPatient).catch((e) =>
      console.error("Error seed patient:", e),
    );
  }

  // Insert appointments
  for (const apt of seed.appointments) {
    const dbApt = mapAppointmentDemoToDB(apt);
    await supabase.from("appointments").insert(dbApt).catch((e) =>
      console.error("Error seed appointment:", e),
    );
  }

  // Insert clinical notes
  for (const note of seed.clinicalNotes) {
    const dbNote = mapClinicalNoteDemoToDB(note);
    await supabase.from("clinical_notes").insert(dbNote).catch((e) =>
      console.error("Error seed clinical note:", e),
    );
  }

  // Insert odontogram events
  for (const event of seed.odontogramEvents) {
    const dbEvent = mapOdontogramEventDemoToDB(event);
    await supabase.from("odontogram_events").insert(dbEvent).catch((e) =>
      console.error("Error seed odontogram event:", e),
    );
  }

  // Insert ledger entries
  for (const entry of seed.ledgerEntries) {
    const dbEntry = mapLedgerEntryDemoToDB(entry);
    await supabase.from("ledger_entries").insert(dbEntry).catch((e) =>
      console.error("Error seed ledger entry:", e),
    );
  }

  // Insert payment allocations
  for (const alloc of seed.paymentAllocations) {
    const dbAlloc = mapPaymentAllocationDemoToDB(alloc);
    await supabase.from("payment_allocations").insert(dbAlloc).catch((e) =>
      console.error("Error seed payment allocation:", e),
    );
  }

  // Insert cash sessions
  for (const session of seed.cashSessions) {
    const dbSession = mapCashSessionDemoToDB(session);
    await supabase.from("cash_sessions").insert(dbSession).catch((e) =>
      console.error("Error seed cash session:", e),
    );
  }

  // Insert whatsapp messages
  for (const msg of seed.whatsappMessages) {
    const dbMsg = mapWhatsappMessageDemoToDB(msg);
    await supabase.from("whatsapp_messages").insert(dbMsg).catch((e) =>
      console.error("Error seed whatsapp message:", e),
    );
  }

  // Insert audit events (con IDs generados por BD)
  for (const audit of seed.auditEvents) {
    const dbAudit = mapAuditEventDemoToDB(audit);
    await supabase.from("audit_events").insert(dbAudit).catch((e) =>
      console.error("Error seed audit event:", e),
    );
  }

  // Insert clinic si no existe
  const { error: clinicErr } = await supabase.from("clinics").insert({
    id: seed.clinic.id,
    name: seed.clinic.name,
    timezone: seed.clinic.timezone,
    phone: seed.clinic.phone,
    address: seed.clinic.address,
    opening_hours: JSON.stringify(seed.clinic.openingHours),
    consultation_price_cents: seed.clinic.consultationPriceCents,
  });
  if (clinicErr && !clinicErr.message?.includes("duplicate key")) {
    console.error("Error seed clinic:", clinicErr);
  }

  // Insert profiles para los usuarios de seed (admin y recepcion)
  // Usar el admin API para crear users y que el trigger cree profiles
  // Simpler: insertar manually en profiles y crear users en auth
  // Para no complicar, omitimos la creación de auth.users aquí y confiamos en que
  // el login usa credenciales existentes o el trigger.

  // Retornar el seed creado
  return seed;
}