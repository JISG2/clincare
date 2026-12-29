import type { DemoDb } from "@/lib/store/types";
import { formatDate, formatTime, localDateTimeToISO, addDaysToDateStr, todayInTz } from "@/lib/dates";
import { buildTemplateBody, type TemplateKey } from "./templates";

export type WhatsAppProviderName = "cloud_api" | "deep_link";

export function activeProvider(): WhatsAppProviderName {
  const configured = process.env.WHATSAPP_PROVIDER ?? "deep_link";
  if (
    configured === "cloud_api" &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_TOKEN
  ) {
    return "cloud_api";
  }
  return "deep_link";
}

export async function sendCloudApiTemplate(input: {
  to: string;
  template: string;
  variables: string[];
}): Promise<{ id: string }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!phoneNumberId || !token) {
    throw new Error("Faltan WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_TOKEN.");
  }

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: input.to.replace(/\D/g, ""),
        type: "template",
        template: {
          name: input.template,
          language: { code: "es_MX" },
          components: [
            {
              type: "body",
              parameters: input.variables.map((value) => ({
                type: "text",
                text: value,
              })),
            },
          ],
        },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Meta Graph API ${response.status}: ${detail.slice(0, 240)}`);
  }

  const data = (await response.json()) as {
    messages?: { id: string }[];
  };
  return { id: data.messages?.[0]?.id ?? "" };
}

export function buildAppointmentContext(
  db: DemoDb,
  patientId: string,
  appointmentId?: string | null,
): {
  patientName: string;
  clinicName: string;
  dateLabel: string;
  time: string;
} {
  const patient = db.patients.find((candidate) => candidate.id === patientId);
  const appointment = appointmentId
    ? db.appointments.find((candidate) => candidate.id === appointmentId)
    : undefined;
  const when = appointment?.startsAt ?? localDateTimeToISO(todayInTz(), "09:00");
  return {
    patientName: patient
      ? `${patient.firstName} ${patient.lastName}`
      : "Paciente",
    clinicName: db.clinic.name,
    dateLabel: formatDate(when),
    time: formatTime(when),
  };
}

export function buildBody(
  template: TemplateKey,
  context: ReturnType<typeof buildAppointmentContext>,
): string {
  return buildTemplateBody(template, context);
}

export function tomorrowDateStr(): string {
  return addDaysToDateStr(todayInTz(), 1);
}
