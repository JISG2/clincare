import { readDb, mutateDb } from "@/lib/store/db";
import { newId, nowISO } from "@/lib/store/helpers";
import { addDaysToDateStr, dateStrOf, todayInTz } from "@/lib/dates";
import type { WhatsAppMessage } from "@/lib/store/types";
import {
  activeProvider,
  buildAppointmentContext,
  buildBody,
  sendCloudApiTemplate,
} from "@/lib/whatsapp/provider";
import { templateVariables } from "@/lib/whatsapp/templates";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Cron diario: envía el recordatorio 24 h a las citas de mañana.
 * Vercel Cron llama este endpoint con Authorization: Bearer CRON_SECRET.
 */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return Response.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  const provider = activeProvider();
  if (provider !== "cloud_api") {
    return Response.json({
      ok: true,
      provider,
      sent: 0,
      skipped: 0,
      note: "Modo enlace directo: los recordatorios se envían manualmente desde la app.",
    });
  }

  const db = await readDb();
  const tomorrow = addDaysToDateStr(todayInTz(), 1);
  const patientsById = new Map(db.patients.map((patient) => [patient.id, patient]));

  const due = db.appointments.filter(
    (appointment) =>
      dateStrOf(appointment.startsAt) === tomorrow &&
      !["cancelled", "no_show", "completed"].includes(appointment.status),
  );

  const pending = due.filter((appointment) => {
    const patient = patientsById.get(appointment.patientId);
    if (!patient?.consent) return false;
    return !db.whatsappMessages.some(
      (message) =>
        message.appointmentId === appointment.id &&
        message.template === "recordatorio_cita" &&
        message.status !== "failed",
    );
  });

  const outgoing: WhatsAppMessage[] = [];
  const errors: { appointmentId: string; error: string }[] = [];

  for (const appointment of pending) {
    const patient = patientsById.get(appointment.patientId);
    if (!patient) continue;
    const context = buildAppointmentContext(db, patient.id, appointment.id);
    const body = buildBody("recordatorio_cita", context);

    try {
      const response = await sendCloudApiTemplate({
        to: patient.phone,
        template: "recordatorio_cita",
        variables: templateVariables(context),
      });
      const now = nowISO();
      outgoing.push({
        id: newId(),
        clinicId: appointment.clinicId,
        patientId: patient.id,
        appointmentId: appointment.id,
        to: patient.phone,
        template: "recordatorio_cita",
        body,
        provider: "cloud_api",
        status: "sent",
        externalId: response.id,
        error: "",
        direction: "outbound",
        createdAt: now,
        updatedAt: now,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Error desconocido";
      errors.push({ appointmentId: appointment.id, error: message });
    }
  }

  if (outgoing.length > 0) {
    await mutateDb((mutable) => {
      mutable.whatsappMessages.push(...outgoing);
    });
  }

  return Response.json({
    ok: true,
    provider,
    date: tomorrow,
    candidates: due.length,
    sent: outgoing.length,
    skipped: due.length - pending.length,
    errors,
  });
}
