import type {
  AppointmentStatus,
  LedgerKind,
  PaymentMethod,
  Role,
  WhatsAppStatus,
} from "@/lib/store/types";
import type { BadgeTone } from "@/components/ui/badge";

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Agendada",
  confirmed: "Confirmada",
  arrived: "En sala",
  in_progress: "En consulta",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No asistió",
};

export const APPOINTMENT_STATUS_TONE: Record<AppointmentStatus, BadgeTone> = {
  scheduled: "gray",
  confirmed: "teal",
  arrived: "blue",
  in_progress: "violet",
  completed: "green",
  cancelled: "red",
  no_show: "amber",
};

export const WHATSAPP_STATUS_LABELS: Record<WhatsAppStatus, string> = {
  queued: "En cola",
  sent: "Enviado",
  delivered: "Entregado",
  read: "Leído",
  replied: "Respondió",
  failed: "Falló",
};

export const WHATSAPP_STATUS_TONE: Record<WhatsAppStatus, BadgeTone> = {
  queued: "gray",
  sent: "blue",
  delivered: "teal",
  read: "green",
  replied: "violet",
  failed: "red",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
  other: "Otro",
};

export const LEDGER_KIND_LABELS: Record<LedgerKind, string> = {
  charge: "Cargo",
  payment: "Pago",
  adjustment: "Ajuste",
  reversal: "Reverso",
};

export const LEDGER_KIND_TONE: Record<LedgerKind, BadgeTone> = {
  charge: "slate",
  payment: "green",
  adjustment: "amber",
  reversal: "red",
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Odontólogo / Admin",
  reception: "Recepción",
};

export const TEMPLATE_LABELS: Record<string, string> = {
  confirmacion_cita: "Confirmación de cita",
  recordatorio_cita: "Recordatorio 24 h",
  seguimiento: "Seguimiento",
  respuesta_paciente: "Respuesta del paciente",
};

export const APPOINTMENT_STATUS_ORDER: AppointmentStatus[] = [
  "scheduled",
  "confirmed",
  "arrived",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
];
