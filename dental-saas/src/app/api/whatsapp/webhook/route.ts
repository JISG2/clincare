import { createHmac, timingSafeEqual } from "node:crypto";
import { mutateDb } from "@/lib/store/db";
import { audit, newId, nowISO } from "@/lib/store/helpers";
import type {
  Appointment,
  SessionUser,
  WhatsAppMessage,
  WhatsAppStatus,
} from "@/lib/store/types";

interface MetaMessage {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
}

interface MetaStatus {
  id?: string;
  status?: string;
  timestamp?: string;
  errors?: { title?: string; message?: string; error_data?: { details?: string } }[];
}

interface MetaValue {
  metadata?: { phone_number_id?: string };
  messages?: MetaMessage[];
  statuses?: MetaStatus[];
}

interface MetaPayload {
  entry?: { changes?: { value?: MetaValue }[] }[];
}

const STATUS_MAP: Record<string, WhatsAppStatus> = {
  sent: "sent",
  delivered: "delivered",
  read: "read",
  failed: "failed",
};

function verifySignature(raw: string, signature: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true; // demo sin app secret configurado
  if (!signature) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Normaliza a los últimos 10 dígitos para comparar con los teléfonos del demo. */
function phoneKey(value: string): string {
  return value.replace(/\D/g, "").slice(-10);
}

function isConfirmation(body: string): boolean {
  return /\b(confirmo|confirmado|confirmada|asistir[eé]|s[ií]|claro|de acuerdo)\b/i.test(
    body,
  );
}

function systemActor(clinicId: string): SessionUser {
  return {
    id: "whatsapp-webhook",
    clinicId,
    fullName: "Webhook WhatsApp",
    email: "webhook@dentalia.local",
    role: "reception",
  };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");

  if (
    mode === "subscribe" &&
    token &&
    process.env.WHATSAPP_VERIFY_TOKEN &&
    token === process.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new Response(challenge ?? "", {
      status: 200,
      headers: { "content-type": "text/plain" },
    });
  }

  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"))) {
    return Response.json({ ok: false, error: "Firma inválida" }, { status: 401 });
  }

  let payload: MetaPayload;
  try {
    payload = JSON.parse(raw) as MetaPayload;
  } catch {
    return Response.json({ ok: false, error: "JSON inválido" }, { status: 400 });
  }

  let inbound = 0;
  let statusUpdates = 0;
  let confirmed = 0;

  await mutateDb((db) => {
    const patients = db.patients;
    const now = nowISO();

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (!value) continue;

        for (const message of value.messages ?? []) {
          const text = message.text?.body ?? message.button?.text ?? "";
          const from = message.from ?? "";
          if (!from || !text) continue;

          const key = phoneKey(from);
          const patient = patients.find(
            (candidate) => phoneKey(candidate.phone) === key,
          );
          if (!patient) continue;

          const related = db.appointments
            .filter(
              (appointment: Appointment) =>
                appointment.patientId === patient.id &&
                new Date(appointment.startsAt).getTime() > Date.now() - 86_400_000,
            )
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

          const record: WhatsAppMessage = {
            id: newId(),
            clinicId: patient.clinicId,
            patientId: patient.id,
            appointmentId: related?.id ?? null,
            to: from,
            template: "respuesta_paciente",
            body: text,
            provider: "cloud_api",
            status: "replied",
            externalId: message.id ?? "",
            error: "",
            direction: "inbound",
            createdAt: now,
            updatedAt: now,
          };
          db.whatsappMessages.push(record);
          inbound += 1;

          if (related && isConfirmation(text) && related.status === "scheduled") {
            related.status = "confirmed";
            confirmed += 1;
          }

          const actor = systemActor(patient.clinicId);
          audit(db, actor, "whatsapp.received", "whatsapp_messages", record.id, {
            from,
            text,
          });
        }

        for (const status of value.statuses ?? []) {
          if (!status.id || !status.status) continue;
          const target = db.whatsappMessages.find(
            (message) => message.externalId === status.id,
          );
          if (!target) continue;

          target.status = STATUS_MAP[status.status] ?? target.status;
          target.updatedAt = now;
          if (status.status === "failed") {
            const error = status.errors?.[0];
            target.error =
              error?.error_data?.details ??
              error?.message ??
              error?.title ??
              "Error de entrega";
          }
          statusUpdates += 1;
        }
      }
    }
  });

  return Response.json({ ok: true, inbound, statusUpdates, confirmed });
}
