import Link from "next/link";
import { Search, UserPlus, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import { ageFromBirthDate } from "@/lib/dates";
import { formatMXN, initials } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LinkButton, PageHeader, EmptyState } from "@/components/ui/page";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim().toLowerCase();
  const db = await readDb();

  const balances = new Map<string, number>();
  for (const entry of db.ledgerEntries) {
    balances.set(
      entry.patientId,
      (balances.get(entry.patientId) ?? 0) + entry.amountCents,
    );
  }

  const patients = db.patients
    .filter((patient) => patient.clinicId === user.clinicId)
    .filter((patient) => {
      if (!query) return true;
      const haystack =
        `${patient.firstName} ${patient.lastName} ${patient.phone} ${patient.email}`.toLowerCase();
      return haystack.includes(query);
    })
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Expedientes"
        title="Pacientes"
        subtitle={`${patients.length} ${patients.length === 1 ? "paciente" : "pacientes"} en la clínica`}
        actions={
          <LinkButton href="/pacientes/nuevo">
            <UserPlus className="h-4 w-4" /> Nuevo paciente
          </LinkButton>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <form className="relative w-full max-w-sm" action="/pacientes">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <Input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Buscar por nombre, teléfono o correo…"
              className="pl-9"
            />
          </form>
          <p className="text-xs text-faint">
            Los saldos se calculan en vivo desde el ledger.
          </p>
        </div>

        {patients.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No encontramos pacientes"
              description="Prueba con otro término o crea un expediente nuevo."
              action={
                <LinkButton href="/pacientes/nuevo" size="sm">
                  <UserPlus className="h-4 w-4" /> Crear paciente
                </LinkButton>
              }
            />
          </div>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Paciente</TH>
                <TH>Teléfono</TH>
                <TH>Edad</TH>
                <TH>Consentimiento</TH>
                <TH className="text-right">Saldo</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {patients.map((patient) => {
                const balance = balances.get(patient.id) ?? 0;
                const age = ageFromBirthDate(patient.birthDate);
                return (
                  <TR key={patient.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                          {initials(`${patient.firstName} ${patient.lastName}`)}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/pacientes/${patient.id}`}
                            className="block truncate text-sm font-medium text-ink hover:text-brand-700"
                          >
                            {patient.firstName} {patient.lastName}
                          </Link>
                          <p className="truncate text-xs text-faint">
                            {patient.email || "Sin correo"}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-sm text-ink-soft">{patient.phone}</TD>
                    <TD className="text-sm text-ink-soft">
                      {age !== null ? `${age} años` : "—"}
                    </TD>
                    <TD>
                      {patient.consent ? (
                        <span className="text-xs font-medium text-emerald-600">
                          Aceptado
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-amber-600">
                          Pendiente
                        </span>
                      )}
                    </TD>
                    <TD className="text-right">
                      {balance > 0 ? (
                        <span className="text-sm font-semibold text-amber-600">
                          {formatMXN(balance)}
                        </span>
                      ) : balance < 0 ? (
                        <span className="text-sm font-semibold text-emerald-600">
                          A favor {formatMXN(-balance)}
                        </span>
                      ) : (
                        <span className="text-sm text-faint">Sin saldo</span>
                      )}
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`/pacientes/${patient.id}`}
                        className="text-xs font-semibold text-brand-700 hover:underline"
                      >
                        Abrir
                      </Link>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
