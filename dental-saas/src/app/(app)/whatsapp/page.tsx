import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCheck,
  CircleAlert,
  MessageCircle,
  Send,
  Sparkles,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import {
  addDaysToDateStr,
  dateStrOf,
  formatDateStr,
  formatDateTime,
  formatTime,
  todayInTz,
} from "@/lib/dates";
import { TEMPLATE_LABELS } from "@/lib/labels";
import { sendWhatsAppAction } from "@/lib/actions/whatsapp";
import { activeProvider } from "@/lib/whatsapp/provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/page";
import { WhatsAppStatusBadge } from "@/components/status-badges";
import { WhatsAppBanner } from "@/components/whatsapp-banner";

const TEMPLATES = [
  {
    key: "confirmacion_cita",
    title: "Confirmación de cita",
    description:
      "Se envía al crear o mover una cita. Pide al paciente confirmar su asistencia.",
  },
  {
    key: "recordatorio_cita",
    title: "Recordatorio 24 h",
    description:
      "Lo dispara el cron cada tarde para las citas del día siguiente.",
  },
  {
    key: "seguimiento",
    title: "Seguimiento post-consulta",
    description:
      "Mensaje de cortesía 24 h después de la consulta para detectar molestias.",
  },
] as const;

export default async function WhatsAppPage({
  searchParams,
}: {
  searchParams: Promise<{
    sent?: string;
    wa?: string;
    wa_error?: string;
  }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const db = await readDb();
  const today = todayInTz();
  const tomorrow = addDaysToDateStr(today, 1);
  const provider = activeProvider();

  const patientsById = new Map(db.patients.map((patient) => [patient.id, patient]));
  const tomorrowAppointments = db.appointments
    .filter(
      (appointment) =>
        appointment.clinicId === user.clinicId &&
        dateStrOf(appointment.startsAt) === tomorrow &&
        !["cancelled", "no_show"].includes(appointment.status),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const messages = db.whatsappMessages
    .filter((message) => message.clinicId === user.clinicId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const outbound = messages.filter((message) => message.direction === "outbound");
  const delivered = outbound.filter((message) =>
    ["delivered", "read", "replied"].includes(message.status),
  ).length;
  const failed = outbound.filter((message) => message.status === "failed").length;
  const inbound = messages.filter((message) => message.direction === "inbound")
    .length;

  const patients = db.patients
    .filter((patient) => patient.clinicId === user.clinicId)
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Notificaciones"
        title="WhatsApp"
        subtitle="Confirmaciones, recordatorios y bitácora de mensajes."
        actions={
          <Badge tone={provider === "cloud_api" ? "green" : "amber"} className="px-3 py-1.5">
            {provider === "cloud_api" ? (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Cloud API conectada
              </>
            ) : (
              <>
                <MessageCircle className="h-3.5 w-3.5" /> Modo enlace directo
              </>
            )}
          </Badge>
        }
      />

      <WhatsAppBanner wa={params.wa} sent={params.sent} error={params.wa_error} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Mensajes enviados"
          value={outbound.length}
          hint="Confirmaciones y recordatorios"
          icon={Send}
          tone="brand"
        />
        <StatCard
          label="Entregados / leídos"
          value={delivered}
          hint={
            outbound.length > 0
              ? `${Math.round((delivered / outbound.length) * 100)}% del total`
              : "Sin mensajes aún"
          }
          icon={CheckCheck}
          tone="green"
        />
        <StatCard
          label="Respuestas"
          value={inbound}
          hint="Pacientes que contestaron"
          icon={ArrowDownLeft}
          tone="violet"
        />
        <StatCard
          label="Fallidos"
          value={failed}
          hint={
            provider === "deep_link"
              ? "El envío se completa desde el celular"
              : "Revisa la configuración de Meta"
          }
          icon={CircleAlert}
          tone={failed > 0 ? "rose" : "slate"}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-faint" /> Recordatorios
                para mañana
              </CardTitle>
              <p className="mt-1 text-xs text-muted capitalize">
                {formatDateStr(tomorrow)} · {tomorrowAppointments.length} citas
              </p>
            </div>
            <Link
              href="/agenda"
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Ver agenda
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {tomorrowAppointments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={CalendarClock}
                  title="Sin citas para mañana"
                  description="Cuando haya citas, podrás enviar el recordatorio 24 h desde aquí."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {tomorrowAppointments.map((appointment) => {
                  const patient = patientsById.get(appointment.patientId);
                  const reminderSent = messages.some(
                    (message) =>
                      message.appointmentId === appointment.id &&
                      message.template === "recordatorio_cita" &&
                      message.status !== "failed",
                  );
                  return (
                    <li
                      key={appointment.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="w-16 shrink-0">
                        <p className="text-sm font-semibold text-ink">
                          {formatTime(appointment.startsAt)}
                        </p>
                        <p className="text-[10px] text-faint">
                          {formatTime(appointment.endsAt)}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/pacientes/${appointment.patientId}?tab=citas`}
                          className="truncate text-sm font-medium text-ink hover:text-brand-700"
                        >
                          {patient
                            ? `${patient.firstName} ${patient.lastName}`
                            : "Paciente"}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {appointment.reason}
                          {patient?.consent === false
                            ? " · Sin consentimiento"
                            : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {reminderSent ? (
                          <Badge tone="green">Recordatorio enviado</Badge>
                        ) : (
                          <form action={sendWhatsAppAction}>
                            <input
                              type="hidden"
                              name="patientId"
                              value={appointment.patientId}
                            />
                            <input
                              type="hidden"
                              name="appointmentId"
                              value={appointment.id}
                            />
                            <input
                              type="hidden"
                              name="template"
                              value="recordatorio_cita"
                            />
                            <input
                              type="hidden"
                              name="redirectTo"
                              value="/whatsapp"
                            />
                            <SubmitButton
                              size="sm"
                              variant="outline"
                              pendingLabel="Generando…"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Recordar
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Enviar mensaje manual</CardTitle>
              <p className="mt-1 text-xs text-muted">
                Usa una plantilla con los datos del paciente.
              </p>
            </CardHeader>
            <CardContent>
              <form action={sendWhatsAppAction} className="space-y-3">
                <input type="hidden" name="redirectTo" value="/whatsapp" />
                <Field label="Paciente">
                  <Select name="patientId" required defaultValue="">
                    <option value="" disabled>
                      Selecciona un paciente
                    </option>
                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.lastName}, {patient.firstName}
                        {patient.consent ? "" : " (sin consentimiento)"}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Plantilla">
                  <Select name="template" defaultValue="seguimiento">
                    {TEMPLATES.map((template) => (
                      <option key={template.key} value={template.key}>
                        {template.title}
                      </option>
                    ))}
                  </Select>
                </Field>
                <SubmitButton className="w-full" pendingLabel="Generando…">
                  <Send className="h-4 w-4" /> Generar mensaje
                </SubmitButton>
                <p className="text-center text-[11px] leading-relaxed text-faint">
                  {provider === "deep_link"
                    ? "En modo demo se registra el mensaje y se abre WhatsApp Web para enviarlo."
                    : "Se envía por la Cloud API de Meta con la plantilla aprobada."}
                </p>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Plantillas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {TEMPLATES.map((template) => (
                <div
                  key={template.key}
                  className="rounded-lg border border-line bg-canvas/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-soft">
                      {template.title}
                    </p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-faint" />
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {template.description}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Bitácora de mensajes</CardTitle>
            <p className="mt-1 text-xs text-muted">
              Todo envío queda registrado, incluso los que fallan.
            </p>
          </div>
          <Badge tone="gray">{messages.length} registros</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {messages.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={MessageCircle}
                title="Sin mensajes"
                description="Envía el primer recordatorio desde una cita."
              />
            </div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead className="border-b border-line text-left text-[11px] uppercase tracking-wide text-faint">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Paciente</th>
                    <th className="px-3 py-2.5 font-semibold">Plantilla</th>
                    <th className="px-3 py-2.5 font-semibold">Estado</th>
                    <th className="px-3 py-2.5 font-semibold">Canal</th>
                    <th className="px-3 py-2.5 font-semibold">Fecha</th>
                    <th className="px-5 py-2.5 font-semibold">Mensaje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {messages.slice(0, 40).map((message) => {
                    const patient = patientsById.get(message.patientId);
                    return (
                      <tr key={message.id}>
                        <td className="px-5 py-3">
                          <p className="text-sm font-medium text-ink-soft">
                            {patient
                              ? `${patient.firstName} ${patient.lastName}`
                              : "Paciente"}
                          </p>
                          <p className="text-[11px] text-faint">
                            {message.to}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-xs text-ink-soft">
                          {TEMPLATE_LABELS[message.template] ?? message.template}
                          <span className="mt-0.5 flex items-center gap-1 text-[10px] text-faint">
                            {message.direction === "inbound" ? (
                              <>
                                <ArrowDownLeft className="h-3 w-3" /> Entrante
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="h-3 w-3" /> Saliente
                              </>
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <WhatsAppStatusBadge status={message.status} />
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {message.provider === "cloud_api" ? "API Meta" : "Enlace directo"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                          {formatDateTime(message.createdAt)}
                        </td>
                        <td className="max-w-[320px] px-5 py-3">
                          <p className="line-clamp-2 text-xs text-ink-soft">
                            {message.body}
                          </p>
                          {message.error ? (
                            <p className="mt-0.5 text-[10px] text-rose-500">
                              {message.error}
                            </p>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-[11px] text-faint">
        Los estados entregado/leído se actualizan con el webhook de Meta. En
        demo se muestran datos de ejemplo.
      </p>
    </div>
  );
}
