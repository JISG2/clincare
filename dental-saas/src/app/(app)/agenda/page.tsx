import Link from "next/link";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  ReceiptText,
  Settings2,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import {
  addDaysToDateStr,
  dateStrOf,
  dayNumber,
  formatDateStr,
  formatTime,
  todayInTz,
  weekdayShort,
} from "@/lib/dates";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_ORDER,
} from "@/lib/labels";
import {
  createAppointmentAction,
  rescheduleAppointmentAction,
  updateAppointmentStatusAction,
} from "@/lib/actions/patients";
import { sendWhatsAppAction } from "@/lib/actions/whatsapp";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState, LinkButton, PageHeader } from "@/components/ui/page";
import { AppointmentStatusBadge } from "@/components/status-badges";
import { WhatsAppBanner } from "@/components/whatsapp-banner";
import { cn } from "@/lib/utils";

const NEXT_STATUS: Record<
  string,
  { status: string; label: string } | undefined
> = {
  scheduled: { status: "confirmed", label: "Confirmar" },
  confirmed: { status: "arrived", label: "Llegó" },
  arrived: { status: "in_progress", label: "A consulta" },
  in_progress: { status: "completed", label: "Completar" },
};

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    patient?: string;
    saved?: string;
    error?: string;
    wa?: string;
    sent?: string;
    wa_error?: string;
  }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayInTz();
  const selectedDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : today;
  const db = await readDb();

  const patients = db.patients
    .filter((patient) => patient.clinicId === user.clinicId)
    .sort((a, b) => a.lastName.localeCompare(b.lastName));
  const patientsById = new Map(patients.map((patient) => [patient.id, patient]));

  const appointments = db.appointments
    .filter(
      (appointment) =>
        appointment.clinicId === user.clinicId &&
        dateStrOf(appointment.startsAt) === selectedDate,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const chargedAppointmentIds = new Set(
    db.ledgerEntries
      .filter(
        (entry) =>
          entry.kind === "charge" && entry.appointmentId && !entry.voidedAt,
      )
      .map((entry) => entry.appointmentId as string),
  );

  const weekDays = Array.from({ length: 7 }, (_, index) =>
    addDaysToDateStr(selectedDate, index - 3),
  );
  const countByDay = new Map<string, number>();
  for (const appointment of db.appointments) {
    if (appointment.clinicId !== user.clinicId) continue;
    const key = dateStrOf(appointment.startsAt);
    countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
  }

  const statusCounts = APPOINTMENT_STATUS_ORDER.map((status) => ({
    status,
    count: appointments.filter(
      (appointment) => appointment.status === status,
    ).length,
  })).filter((item) => item.count > 0);

  const redirectTo = `/agenda?date=${selectedDate}`;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Agenda"
        title="Citas del día"
        subtitle={
          <span className="capitalize">{formatDateStr(selectedDate)}</span>
        }
        actions={
          <>
            <Link
              href={`/agenda?date=${addDaysToDateStr(selectedDate, -1)}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-soft shadow-sm hover:bg-canvas"
              aria-label="Día anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/agenda"
              className="inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft shadow-sm hover:bg-canvas"
            >
              Hoy
            </Link>
            <Link
              href={`/agenda?date=${addDaysToDateStr(selectedDate, 1)}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-soft shadow-sm hover:bg-canvas"
              aria-label="Día siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-7 gap-1.5">
        {weekDays.map((dateStr) => {
          const active = dateStr === selectedDate;
          const isToday = dateStr === today;
          const count = countByDay.get(dateStr) ?? 0;
          return (
            <Link
              key={dateStr}
              href={`/agenda?date=${dateStr}`}
              className={cn(
                "flex flex-col items-center rounded-xl border px-2 py-2.5 transition",
                active
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                  : "border-line bg-surface text-ink-soft hover:border-brand-300 hover:bg-brand-50",
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-semibold uppercase",
                  active ? "text-brand-100" : "text-faint",
                )}
              >
                {weekdayShort(dateStr)}
              </span>
              <span className="text-lg font-semibold leading-tight">
                {dayNumber(dateStr)}
              </span>
              <span
                className={cn(
                  "mt-0.5 text-[10px]",
                  active
                    ? "text-brand-100"
                    : count > 0
                      ? "text-brand-600"
                      : "text-faint",
                )}
              >
                {count > 0 ? `${count} citas` : "libre"}
              </span>
              {isToday && !active ? (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-brand-500" />
              ) : null}
            </Link>
          );
        })}
      </div>

      <WhatsAppBanner wa={params.wa} sent={params.sent} error={params.wa_error} />
      {params.saved ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          Cita guardada correctamente.
        </div>
      ) : null}
      {params.error ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gray" className="px-2.5 py-1">
              {appointments.length} citas
            </Badge>
            {statusCounts.map((item) => (
              <Badge
                key={item.status}
                tone="teal"
                className="bg-surface px-2.5 py-1 text-ink-soft ring-line"
              >
                {APPOINTMENT_STATUS_LABELS[item.status]} · {item.count}
              </Badge>
            ))}
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-faint" /> Línea del día
              </CardTitle>
              <span className="text-xs text-faint">Hora local CDMX</span>
            </CardHeader>
            <CardContent className="p-0">
              {appointments.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    icon={CalendarDays}
                    title="Sin citas este día"
                    description="Usa el formulario de la derecha para agendar la primera."
                  />
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {appointments.map((appointment) => {
                    const patient = patientsById.get(appointment.patientId);
                    const next = NEXT_STATUS[appointment.status];
                    const canCharge =
                      appointment.status === "completed" &&
                      !chargedAppointmentIds.has(appointment.id);
                    return (
                      <li key={appointment.id} className="px-5 py-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                          <div className="w-16 shrink-0">
                            <p className="text-base font-semibold text-ink">
                              {formatTime(appointment.startsAt)}
                            </p>
                            <p className="text-[11px] text-faint">
                              {formatTime(appointment.endsAt)}
                            </p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/pacientes/${appointment.patientId}?tab=citas`}
                                className="text-sm font-semibold text-ink hover:text-brand-700"
                              >
                                {patient
                                  ? `${patient.firstName} ${patient.lastName}`
                                  : "Paciente"}
                              </Link>
                              <AppointmentStatusBadge
                                status={appointment.status}
                              />
                            </div>
                            <p className="mt-0.5 text-xs text-muted">
                              {appointment.reason}
                            </p>
                            {patient ? (
                              <p className="mt-0.5 text-[11px] text-faint">
                                {patient.phone}
                                {patient.consent
                                  ? ""
                                  : " · Sin consentimiento WhatsApp"}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {next ? (
                              <form
                                action={updateAppointmentStatusAction}
                              >
                                <input
                                  type="hidden"
                                  name="appointmentId"
                                  value={appointment.id}
                                />
                                <input
                                  type="hidden"
                                  name="status"
                                  value={next.status}
                                />
                                <input
                                  type="hidden"
                                  name="redirectTo"
                                  value={redirectTo}
                                />
                                <SubmitButton
                                  size="sm"
                                  variant={
                                    next.status === "completed"
                                      ? "success"
                                      : "primary"
                                  }
                                  pendingLabel="…"
                                >
                                  {next.label}
                                </SubmitButton>
                              </form>
                            ) : null}

                            {canCharge ? (
                              <LinkButton
                                href={`/pacientes/${appointment.patientId}?tab=cuenta&charge=${appointment.id}#registrar-cargo`}
                                size="sm"
                                variant="outline"
                              >
                                <ReceiptText className="h-3.5 w-3.5" />
                                Cobrar
                              </LinkButton>
                            ) : null}

                            {patient?.consent ? (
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
                                  value="confirmacion_cita"
                                />
                                <input
                                  type="hidden"
                                  name="redirectTo"
                                  value={redirectTo}
                                />
                                <SubmitButton
                                  size="sm"
                                  variant="ghost"
                                  pendingLabel="…"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp
                                </SubmitButton>
                              </form>
                            ) : null}

                            <details className="relative">
                              <summary className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-subtle">
                                <Settings2 className="h-3.5 w-3.5" />
                                Gestionar
                              </summary>
                              <div className="mt-2 grid gap-3 rounded-lg border border-line bg-canvas/70 p-3 sm:w-72">
                                <form
                                  action={updateAppointmentStatusAction}
                                  className="flex items-end gap-2"
                                >
                                  <input
                                    type="hidden"
                                    name="appointmentId"
                                    value={appointment.id}
                                  />
                                  <input
                                    type="hidden"
                                    name="redirectTo"
                                    value={redirectTo}
                                  />
                                  <Field label="Estado" className="flex-1">
                                    <Select
                                      name="status"
                                      defaultValue={appointment.status}
                                    >
                                      {APPOINTMENT_STATUS_ORDER.map(
                                        (status) => (
                                          <option key={status} value={status}>
                                            {APPOINTMENT_STATUS_LABELS[status]}
                                          </option>
                                        ),
                                      )}
                                    </Select>
                                  </Field>
                                  <SubmitButton size="sm" variant="outline">
                                    Cambiar
                                  </SubmitButton>
                                </form>

                                <form
                                  action={rescheduleAppointmentAction}
                                  className="space-y-2"
                                >
                                  <input
                                    type="hidden"
                                    name="appointmentId"
                                    value={appointment.id}
                                  />
                                  <input
                                    type="hidden"
                                    name="redirectTo"
                                    value={redirectTo}
                                  />
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">
                                    Reprogramar
                                  </p>
                                  <div className="grid grid-cols-3 gap-2">
                                    <Input
                                      name="date"
                                      type="date"
                                      defaultValue={selectedDate}
                                      className="h-8 text-xs"
                                      required
                                    />
                                    <Input
                                      name="time"
                                      type="time"
                                      defaultValue={formatTime(
                                        appointment.startsAt,
                                      )}
                                      className="h-8 text-xs"
                                      required
                                    />
                                    <Select
                                      name="duration"
                                      defaultValue="30"
                                      className="h-8 text-xs"
                                    >
                                      <option value="30">30 min</option>
                                      <option value="45">45 min</option>
                                      <option value="60">60 min</option>
                                    </Select>
                                  </div>
                                  <SubmitButton
                                    size="sm"
                                    variant="secondary"
                                    className="w-full"
                                  >
                                    Mover cita
                                  </SubmitButton>
                                </form>
                              </div>
                            </details>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-faint" /> Nueva cita
              </CardTitle>
              <p className="mt-1 text-xs text-muted">
                Se valida que no se cruce con otra cita.
              </p>
            </CardHeader>
            <CardContent>
              <form action={createAppointmentAction} className="space-y-3">
                <Field label="Paciente">
                  <Select
                    name="patientId"
                    defaultValue={params.patient ?? ""}
                    required
                  >
                    <option value="" disabled>
                      Selecciona un paciente
                    </option>
                    {patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.lastName}, {patient.firstName}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Fecha">
                    <Input
                      name="date"
                      type="date"
                      defaultValue={selectedDate}
                      required
                    />
                  </Field>
                  <Field label="Hora">
                    <Input
                      name="time"
                      type="time"
                      defaultValue="10:00"
                      required
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Duración">
                    <Select name="duration" defaultValue="45">
                      <option value="30">30 min</option>
                      <option value="45">45 min</option>
                      <option value="60">60 min</option>
                      <option value="90">90 min</option>
                    </Select>
                  </Field>
                  <Field label="Motivo">
                    <Input
                      name="reason"
                      placeholder="Consulta"
                      required
                    />
                  </Field>
                </div>
                <Field label="Nota para recepción">
                  <Textarea
                    name="notes"
                    rows={2}
                    placeholder="Indicaciones, alergias, etc."
                  />
                </Field>
                <SubmitButton className="w-full" pendingLabel="Agendando…">
                  <CalendarPlus className="h-4 w-4" /> Agendar cita
                </SubmitButton>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
