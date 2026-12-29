export type TemplateKey =
  | "confirmacion_cita"
  | "recordatorio_cita"
  | "seguimiento";

export interface TemplateContext {
  patientName: string;
  clinicName: string;
  dateLabel: string;
  time: string;
}

export function buildTemplateBody(
  key: TemplateKey,
  context: TemplateContext,
): string {
  const firstName = context.patientName.split(" ")[0];
  switch (key) {
    case "confirmacion_cita":
      return `Hola ${firstName}, su cita en ${context.clinicName} es el ${context.dateLabel} a las ${context.time}. ¿Nos confirma su asistencia?`;
    case "recordatorio_cita":
      return `Hola ${firstName}, le recordamos su cita de mañana ${context.dateLabel} a las ${context.time} en ${context.clinicName}. Si necesita reprogramar, responda a este mensaje.`;
    case "seguimiento":
      return `Hola ${firstName}, esperamos que se sienta bien después de su visita a ${context.clinicName}. ¿Tiene alguna molestia o duda? Estamos para ayudarle.`;
  }
}

export function templateVariables(context: TemplateContext): string[] {
  return [
    context.patientName.split(" ")[0],
    context.clinicName,
    context.dateLabel,
    context.time,
  ];
}

export function buildDeepLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const international = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
}
