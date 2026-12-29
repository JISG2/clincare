import { updateMedicalHistoryAction } from "@/lib/actions/patients";
import type { MedicalHistory, Patient } from "@/lib/store/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateTime } from "@/lib/dates";

export function PatientHistoriaTab({
  patient,
  history,
}: {
  patient: Patient;
  history?: MedicalHistory;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Historia clínica</CardTitle>
          <p className="mt-1 text-xs text-muted">
            Solo visible para el odontólogo. Se actualiza con cada consulta.
          </p>
        </div>
        {history?.incomplete ? (
          <Badge tone="amber">Incompleta</Badge>
        ) : (
          <Badge tone="green">Actualizada</Badge>
        )}
      </CardHeader>
      <CardContent>
        <form action={updateMedicalHistoryAction} className="space-y-4">
          <input type="hidden" name="patientId" value={patient.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Motivo de consulta" className="sm:col-span-2">
              <Textarea
                name="reason"
                rows={2}
                defaultValue={history?.reason ?? ""}
                placeholder="Dolor, revisión, estética…"
              />
            </Field>
            <Field label="Antecedentes médicos">
              <Textarea
                name="medicalBackground"
                defaultValue={history?.medicalBackground ?? ""}
                placeholder="Diabetes, hipertensión, embarazo…"
              />
            </Field>
            <Field label="Antecedentes dentales">
              <Textarea
                name="dentalBackground"
                defaultValue={history?.dentalBackground ?? ""}
                placeholder="Ortodoncia, extracciones, endodoncias…"
              />
            </Field>
            <Field label="Alergias">
              <Textarea
                name="allergies"
                defaultValue={history?.allergies ?? ""}
                placeholder="Penicilina, látex, anestésicos…"
              />
            </Field>
            <Field label="Medicamentos actuales">
              <Textarea
                name="medications"
                defaultValue={history?.medications ?? ""}
                placeholder="Nombre y dosis"
              />
            </Field>
            <Field label="Condiciones / enfermedades">
              <Textarea
                name="conditions"
                defaultValue={history?.conditions ?? ""}
                placeholder="Crónicas o relevantes"
              />
            </Field>
            <Field label="Cirugías previas">
              <Textarea
                name="surgeries"
                defaultValue={history?.surgeries ?? ""}
                placeholder="Año y procedimiento"
              />
            </Field>
            <Field label="Hábitos" className="sm:col-span-2">
              <Textarea
                name="habits"
                defaultValue={history?.habits ?? ""}
                placeholder="Tabaquismo, bruxismo, higiene…"
              />
            </Field>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <p className="text-xs text-faint">
              {history
                ? `Última actualización: ${formatDateTime(history.updatedAt)}`
                : "Sin historia capturada"}
            </p>
            <SubmitButton>Guardar historia</SubmitButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
