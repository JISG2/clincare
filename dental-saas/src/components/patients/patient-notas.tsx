import {
  CalendarDays,
  CheckCircle2,
  FilePenLine,
  Lock,
  Plus,
} from "lucide-react";
import type {
  Appointment,
  ClinicalNote,
  Patient,
  SessionUser,
} from "@/lib/store/types";
import { createNoteAction, finalizeNoteAction } from "@/lib/actions/patients";
import { formatDateTime, formatTime, formatDate } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState } from "@/components/ui/page";

function FieldBlock({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">
        {label}
      </p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink-soft">{value}</p>
    </div>
  );
}

export function PatientNotasTab({
  patient,
  notes,
  appointments,
  user,
}: {
  patient: Patient;
  notes: ClinicalNote[];
  appointments: Appointment[];
  user: SessionUser;
}) {
  if (user.role !== "admin") {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 p-6 text-sm text-muted">
          <Lock className="h-5 w-5 text-faint" />
          Las notas clínicas son de acceso exclusivo del odontólogo.
        </CardContent>
      </Card>
    );
  }

  const sorted = [...notes].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Nueva nota clínica</CardTitle>
            <p className="mt-1 text-xs text-muted">
              Se guarda como borrador hasta que la finalices.
            </p>
          </div>
          <FilePenLine className="h-4 w-4 text-faint" />
        </CardHeader>
        <CardContent>
          <details className="group" open={sorted.length === 0}>
            <summary className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 group-open:mb-4">
              <Plus className="h-3.5 w-3.5" /> Capturar nota
            </summary>
            <form action={createNoteAction} className="space-y-4">
              <input type="hidden" name="patientId" value={patient.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Motivo" className="sm:col-span-2">
                  <Input
                    name="reason"
                    placeholder="Dolor en molar superior derecho"
                    required
                  />
                </Field>
                <Field label="Cita relacionada">
                  <Select name="appointmentId" defaultValue="">
                    <option value="">Sin cita</option>
                    {appointments.slice(0, 8).map((appointment) => (
                      <option key={appointment.id} value={appointment.id}>
                        {formatDate(appointment.startsAt)} ·{" "}
                        {formatTime(appointment.startsAt)} · {appointment.reason}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Observaciones" className="sm:col-span-2">
                  <Textarea
                    name="observations"
                    placeholder="Hallazgos al examen clínico"
                  />
                </Field>
                <Field label="Diagnóstico">
                  <Textarea name="diagnosis" placeholder="Diagnóstico presuntivo" />
                </Field>
                <Field label="Procedimientos">
                  <Textarea name="procedures" placeholder="Tratamiento realizado" />
                </Field>
                <Field label="Plan">
                  <Textarea name="plan" placeholder="Siguientes pasos" />
                </Field>
                <Field label="Evolución">
                  <Textarea name="evolution" placeholder="Respuesta del paciente" />
                </Field>
              </div>
              <div className="flex justify-end border-t border-line pt-4">
                <SubmitButton pendingLabel="Guardando nota…">
                  Guardar borrador
                </SubmitButton>
              </div>
            </form>
          </details>
        </CardContent>
      </Card>

      {sorted.length === 0 ? (
        <EmptyState
          icon={FilePenLine}
          title="Sin notas clínicas"
          description="Captura la primera nota después de la consulta."
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((note) => (
            <Card key={note.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{note.reason}</CardTitle>
                    {note.status === "final" ? (
                      <Badge tone="green">
                        <CheckCircle2 className="h-3 w-3" /> Finalizada
                      </Badge>
                    ) : (
                      <Badge tone="amber">Borrador</Badge>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-faint">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDateTime(note.createdAt)}
                    {note.appointmentId ? (
                      <span className="inline-flex items-center gap-1 rounded bg-subtle px-1.5 py-0.5 text-[10px] text-muted">
                        Ligada a cita
                      </span>
                    ) : null}
                  </p>
                </div>
                {note.status === "draft" ? (
                  <form action={finalizeNoteAction}>
                    <input type="hidden" name="noteId" value={note.id} />
                    <input type="hidden" name="patientId" value={patient.id} />
                    <SubmitButton variant="outline" size="sm" pendingLabel="Finalizando…">
                      Finalizar
                    </SubmitButton>
                  </form>
                ) : null}
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <FieldBlock label="Observaciones" value={note.observations} />
                <FieldBlock label="Diagnóstico" value={note.diagnosis} />
                <FieldBlock label="Procedimientos" value={note.procedures} />
                <FieldBlock label="Plan" value={note.plan} />
                <FieldBlock label="Evolución" value={note.evolution} />
                {note.finalizedAt ? (
                  <p className="text-[11px] text-faint sm:col-span-2">
                    Finalizada el {formatDateTime(note.finalizedAt)} · solo
                    lectura
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
