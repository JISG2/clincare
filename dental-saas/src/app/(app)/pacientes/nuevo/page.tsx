import { ArrowLeft } from "lucide-react";
import { createPatientAction } from "@/lib/actions/patients";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { PatientForm } from "@/components/patient-form";
import { SubmitButton } from "@/components/ui/submit-button";
import Link from "next/link";

export default async function NewPatientPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <PageHeader
        eyebrow="Expedientes"
        title="Nuevo paciente"
        subtitle="Captura los datos de contacto y el consentimiento de WhatsApp."
        actions={
          <Link
            href="/pacientes"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium text-ink-soft shadow-sm transition hover:bg-canvas"
          >
            <ArrowLeft className="h-4 w-4" /> Volver
          </Link>
        }
      />

      {params.error ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <Card>
        <CardContent className="p-5">
          <form action={createPatientAction} className="space-y-5">
            <PatientForm />
            <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
              <Link
                href="/pacientes"
                className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-ink-soft hover:bg-subtle"
              >
                Cancelar
              </Link>
              <SubmitButton pendingLabel="Creando…">
                Crear expediente
              </SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
