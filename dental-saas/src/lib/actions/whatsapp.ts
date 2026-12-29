"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { mutateDb, readDb } from "@/lib/store/db";
import { audit, newId, nowISO, redirectTarget } from "@/lib/store/helpers";
import type { WhatsAppMessage } from "@/lib/store/types";
import { buildDeepLink } from "@/lib/whatsapp/templates";
import {
  activeProvider,
  buildAppointmentContext,
  buildBody,
  sendCloudApiTemplate,
} from "@/lib/whatsapp/provider";
import { templateVariables, type TemplateKey } from "@/lib/whatsapp/templates";

const TEMPLATES: TemplateKey[] = [
  "confirmacion_cita",
  "recordatorio_cita",
  "seguimiento",
];

function withParams(path: string, params: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${params}`;
}

export async function sendWhatsAppAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const patientId = String(formData.get("patientId") ?? "");
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const template = String(formData.get("template") ?? "") as TemplateKey;
  const redirectTo = redirectTarget(formData.get("redirectTo"), "/whatsapp");

  if (!TEMPLATES.includes(template)) {
    redirect(withParams(redirectTo, "wa_error=Plantilla+inv%C3%A1lida"));
  }

  const db = await readDb();
  const patient = db.patients.find(
    (candidate) =>
      candidate.id === patientId && candidate.clinicId === user.clinicId,
  );
  if (!patient) {
    redirect(withParams(redirectTo, "wa_error=Paciente+no+encontrado"));
  }

  const context = buildAppointmentContext(
    db,
    patientId,
    appointmentId || null,
  );
  const body = buildBody(template, context);
  const provider = activeProvider();

  let externalId = "";
  let status: WhatsAppMessage["status"] = "sent";
  let error = "";

  if (provider === "cloud_api") {
    try {
      const response = await sendCloudApiTemplate({
        to: patient.phone,
        template,
        variables: templateVariables(context),
      });
      externalId = response.id;
    } catch (cause) {
      status = "failed";
      error = cause instanceof Error ? cause.message : "Error desconocido";
    }
  }

  const deepLink =
    provider === "deep_link" ? buildDeepLink(patient.phone, body) : "";

  await mutateDb((mutable) => {
    const message: WhatsAppMessage = {
      id: newId(),
      clinicId: user.clinicId,
      patientId,
      appointmentId: appointmentId || null,
      to: patient.phone,
      template,
      body,
      provider,
      status,
      externalId,
      error,
      direction: "outbound",
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    mutable.whatsappMessages.push(message);
    audit(mutable, user, "whatsapp.sent", "whatsapp_messages", message.id, {
      template,
      provider,
      status,
    });
  });

  revalidatePath("/whatsapp");
  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath(`/pacientes/${patientId}`);

  if (status === "failed") {
    redirect(
      withParams(redirectTo, `wa_error=${encodeURIComponent(error.slice(0, 160))}`),
    );
  }

  if (deepLink) {
    redirect(
      withParams(redirectTo, `sent=1&wa=${encodeURIComponent(deepLink)}`),
    );
  }

  redirect(withParams(redirectTo, "sent=1"));
}
