import Link from "next/link";
import {
  CalendarPlus,
  CalendarX2,
  MessageCircle,
  ReceiptText,
} from "lucide-react";
import type { Appointment, Patient } from "@/lib/store/types";
import { sendWhatsAppAction } from "@/lib/actions/whatsapp";
import { formatDate, formatTime } from "@/lib/dates";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppointmentStatusBadge } from "@/components/status-badges";
import { EmptyState, LinkButton } from "@/components/ui/page";
import { SubmitButton } from "@/components/ui/submit-button";

export function PatientCitasTab({
  patient,
  appointments,
  chargedAppointmentIds,
}: {
  patient: Patient;
  appointments: Appointment[];
  chargedAppointmentIds: Set<string>;
}) {
  const sorted = [...appointments].sort((a, b) =>
    b.startsAt.localeCompare(a.startsAt),
  );
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Historial de citas</CardTitle>
          <p className="mt-1 text-xs text-muted">
            {appointments.length} citas registradas
          </p>
        </div>
        <LinkButton
          href={`/agenda?patient=${patient.id}&date=${today}`}
          size="sm"
          variant="outline"
        >
          <CalendarPlus className="h-4 w-4" /> Agendar
        </LinkButton>
      </CardHeader>
      <CardContent className="p-0">
        {sorted.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={CalendarX2}
              title="Sin citas"
              description="Agenda la primera consulta de este paciente."
              action={
                <LinkButton
                  href={`/agenda?patient=${patient.id}&date=${today}`}
                  size="sm"
                >
                  <CalendarPlus className="h-4 w-4" /> Nueva cita
                </LinkButton>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {sorted.map((appointment) => {
              const isPast = new Date(appointment.startsAt) < new Date();
              const canCharge =
                appointment.status === "completed" &&
                !chargedAppointmentIds.has(appointment.id);
              return (
                <li
                  key={appointment.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="w-full shrink-0 sm:w-44">
                    <p className="text-sm font-semibold text-ink">
                      {formatDate(appointment.startsAt)}
                    </p>
                    <p className="text-xs text-faint">
                      {formatTime(appointment.startsAt)} –{" "}
                      {formatTime(appointment.endsAt)}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink-soft">{appointment.reason}</p>
                    {appointment.notes ? (
                      <p className="mt-0.5 line-clamp-1 text-xs text-faint">
                        {appointment.notes}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AppointmentStatusBadge status={appointment.status} />
                    <Link
                      href={`/agenda?date=${appointment.startsAt.slice(0, 10)}`}
                      className="rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-subtle hover:text-ink-soft"
                    >
                      Ver en agenda
                    </Link>
                    {!isPast || appointment.status === "confirmed" ? (
                      <form action={sendWhatsAppAction}>
                        <input
                          type="hidden"
                          name="patientId"
                          value={patient.id}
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
                          value={`/pacientes/${patient.id}?tab=citas`}
                        />
                        <SubmitButton
                          variant="ghost"
                          size="sm"
                          pendingLabel="Enviando…"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </SubmitButton>
                      </form>
                    ) : null}
                    {canCharge ? (
                      <LinkButton
                        href={`/pacientes/${patient.id}?tab=cuenta&charge=${appointment.id}#registrar-cargo`}
                        variant="outline"
                        size="sm"
                      >
                        <ReceiptText className="h-3.5 w-3.5" /> Cobrar
                      </LinkButton>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
