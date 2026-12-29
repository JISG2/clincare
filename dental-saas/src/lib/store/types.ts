export type Role = "admin" | "reception";

export type PaymentMethod = "cash" | "transfer" | "card" | "other";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "arrived"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type LedgerKind = "charge" | "payment" | "adjustment" | "reversal";

export type WhatsAppStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "replied"
  | "failed";

export interface Clinic {
  id: string;
  name: string;
  timezone: string;
  phone: string;
  address: string;
  openingHours: { start: string; end: string };
  /** Monto sugerido al cobrar una cita, en centavos MXN. */
  consultationPriceCents: number;
}

export interface User {
  id: string;
  clinicId: string;
  fullName: string;
  email: string;
  /** Solo demo local. En Supabase Auth la contraseña nunca se guarda aquí. */
  password: string;
  role: Role;
  active: boolean;
}

export interface Patient {
  id: string;
  clinicId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  birthDate: string | null;
  sex: "female" | "male" | "other" | null;
  address: string;
  notes: string;
  consent: boolean;
  status: "active" | "inactive";
  createdAt: string;
}

export interface MedicalHistory {
  patientId: string;
  reason: string;
  medicalBackground: string;
  dentalBackground: string;
  allergies: string;
  medications: string;
  conditions: string;
  surgeries: string;
  habits: string;
  incomplete: boolean;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  clinicId: string;
  patientId: string;
  practitionerId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
  status: AppointmentStatus;
  notes: string;
  createdAt: string;
}

export interface ClinicalNote {
  id: string;
  clinicId: string;
  patientId: string;
  appointmentId: string | null;
  authorId: string;
  status: "draft" | "final";
  reason: string;
  observations: string;
  diagnosis: string;
  procedures: string;
  plan: string;
  evolution: string;
  finalizedAt: string | null;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  clinicId: string;
  patientId: string;
  appointmentId: string | null;
  kind: LedgerKind;
  amountCents: number;
  currency: "MXN";
  concept: string;
  method: PaymentMethod | null;
  reference: string;
  relatedEntryId: string | null;
  cashSessionId: string | null;
  createdBy: string;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string;
  note: string;
}

export interface PaymentAllocation {
  id: string;
  clinicId: string;
  paymentEntryId: string;
  chargeEntryId: string;
  amountCents: number;
  createdAt: string;
  voidedAt: string | null;
}

export interface CashSession {
  id: string;
  clinicId: string;
  openedBy: string;
  openedAt: string;
  openingAmountCents: number;
  closedBy: string | null;
  closedAt: string | null;
  countedAmountCents: number | null;
  expectedAmountCents: number | null;
  differenceCents: number | null;
  status: "open" | "closed";
  note: string;
}

export interface WhatsAppMessage {
  id: string;
  clinicId: string;
  patientId: string;
  appointmentId: string | null;
  to: string;
  template: string;
  body: string;
  provider: "cloud_api" | "deep_link";
  status: WhatsAppStatus;
  externalId: string;
  error: string;
  direction: "outbound" | "inbound";
  createdAt: string;
  updatedAt: string;
}

export type OdontogramCondition =
  | "healthy"
  | "caries"
  | "restoration"
  | "missing"
  | "endodontics"
  | "crown"
  | "implant"
  | "extraction_indicated"
  | "sealant"
  | "other";

export type OdontogramStage = "observed" | "planned" | "performed";

/** Evento append-only: el estado actual del diente es el último evento. */
export interface OdontogramEvent {
  id: string;
  clinicId: string;
  patientId: string;
  /** Numeración FDI de dentición permanente (11–48). */
  tooth: string;
  condition: OdontogramCondition;
  stage: OdontogramStage;
  note: string;
  authorId: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  clinicId: string;
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  data: Record<string, unknown>;
  createdAt: string;
}

export interface DemoDb {
  version: number;
  clinic: Clinic;
  users: User[];
  patients: Patient[];
  medicalHistories: MedicalHistory[];
  appointments: Appointment[];
  clinicalNotes: ClinicalNote[];
  odontogramEvents: OdontogramEvent[];
  ledgerEntries: LedgerEntry[];
  paymentAllocations: PaymentAllocation[];
  cashSessions: CashSession[];
  whatsappMessages: WhatsAppMessage[];
  auditEvents: AuditEvent[];
}

export interface SessionUser {
  id: string;
  clinicId: string;
  fullName: string;
  email: string;
  role: Role;
}

export type ActionResult = { ok: true } | { ok: false; error: string };
