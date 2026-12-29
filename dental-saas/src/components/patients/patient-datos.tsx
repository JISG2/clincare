import { updatePatientAction } from "@/lib/actions/patients";
import type { Patient } from "@/lib/store/types";
import { Card, CardContent } from "@/components/ui/card";
import { PatientForm } from "@/components/patient-form";
import { SubmitButton } from "@/components/ui/submit-button";

export function PatientDatosTab({ patient }: { patient: Patient }) {
  return (
    <Card>
      <CardContent className="p-5">
        <form action={updatePatientAction} className="space-y-5">
          <input type="hidden" name="patientId" value={patient.id} />
          <PatientForm patient={patient} />
          <div className="flex items-center justify-between border-t border-line pt-4">
            <p className="text-xs text-faint">
              Alta:{" "}
              {new Intl.DateTimeFormat("es-MX", {
                dateStyle: "medium",
              }).format(new Date(patient.createdAt))}
            </p>
            <SubmitButton>Guardar cambios</SubmitButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
