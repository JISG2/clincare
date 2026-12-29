import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShieldX,
  UserRound,
} from "lucide-react";
import { requireUser, isAdmin } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import { ageFromBirthDate, todayInTz } from "@/lib/dates";
import { formatMXN, initials, centsToInput } from "@/lib/format";
import { patientBalanceCents } from "@/lib/finance/ledger";
import { sendWhatsAppAction } from "@/lib/actions/whatsapp";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { WhatsAppBanner } from "@/components/whatsapp-banner";
import { PatientDatosTab } from "@/components/patients/patient-datos";
import { PatientHistoriaTab } from "@/components/patients/patient-historia";
import { PatientNotasTab } from "@/components/patients/patient-notas";
import { PatientOdontogramaTab } from "@/components/patients/patient-odontograma";
import { PatientCitasTab } from "@/components/patients/patient-citas";
import { PatientCuentaTab } from "@/components/patients/patient-cuenta";
import { cn } from "@/lib/utils";

const SAVED_MESSAGES: Record<string, string> = {
  "1": "Cambios guardados.",
  cargo: "Cargo registrado correctamente.",
  pago: "Pago registrado y aplicado.",
  "cargo-cita": "Cargo de consulta generado desde la cita.",
  nota: "Nota clínica guardada.",
  odontograma: "Evento del odontograma registrado.",
};

export default async function PatientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    saved?: string;
    error?: string;
    wa?: string;
    sent?: string;
    wa_error?: string;
    charge?: string;
  }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const db = await readDb();
  const admin = isAdmin(user);

  const patient = db.patients.find(
    (candidate) => candidate.id === id && candidate.clinicId === user.clinicId,
  );
  if (!patient) notFound();

  const allowedTabs = admin
    ? ["datos", "historia", "notas", "odontograma", "citas", "cuenta"]
    : ["datos", "citas", "cuenta"];
  const tab =
    query.tab && allowedTabs.includes(query.tab) ? query.tab : "datos";

  const entries = db.ledgerEntries
    .filter((entry) => entry.patientId === patient.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const entryIds = new Set(entries.map((entry) => entry.id));
  const allocations = db.paymentAllocations.filter(
    (allocation) =>
      entryIds.has(allocation.paymentEntryId) ||
      entryIds.has(allocation.chargeEntryId),
  );

  const appointments = db.appointments
    .filter((appointment) => appointment.patientId === patient.id)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const nextAppointment = [...appointments]
    .filter(
      (appointment) =>
        new Date(appointment.endsAt) > new Date() &&
        !["cancelled", "no_show", "completed"].includes(appointment.status),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

  const notes = db.clinicalNotes.filter(
    (note) => note.patientId === patient.id,
  );
  const history = db.medicalHistories.find(
    (candidate) => candidate.patientId === patient.id,
  );
  const odontogramEvents = db.odontogramEvents.filter(
    (event) => event.patientId === patient.id,
  );
  const balance = patientBalanceCents(entries);
  const openSession = db.cashSessions.find(
    (session) => session.clinicId === user.clinicId && session.status === "open",
  );
  const chargedAppointmentIds = new Set(
    entries
      .filter(
        (entry) =>
          entry.kind === "charge" &&
          entry.appointmentId &&
          !entry.voidedAt,
      )
      .map((entry) => entry.appointmentId as string),
  );

  const age = ageFromBirthDate(patient.birthDate);
  const prefillAppointment =
    query.charge && !chargedAppointmentIds.has(query.charge)
      ? appointments.find(
          (appointment) =>
            appointment.id === query.charge &&
            appointment.status === "completed",
        )
      : undefined;
  const chargeDefaults = prefillAppointment
    ? {
        concept: prefillAppointment.reason || "Consulta",
        amount: centsToInput(db.clinic.consultationPriceCents ?? 80_000),
        appointmentId: prefillAppointment.id,
      }
    : undefined;
  const tabs = [
    { key: "datos", label: "Datos" },
    ...(admin
      ? [
          { key: "historia", label: "Historia" },
          { key: "notas", label: "Notas" },
          { key: "odontograma", label: "Odontograma" },
        ]
      : []),
    { key: "citas", label: "Citas" },
    { key: "cuenta", label: "Cuenta" },
  ];
  const today = todayInTz();
  const savedMessage =
    query.saved === "1" && tab
      ? "Cambios guardados."
      : query.saved
        ? SAVED_MESSAGES[query.saved]
        : undefined;

  return (
    <div className="animate-fade-up">
      <Link
        href="/pacientes"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Pacientes
      </Link>

      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-lg font-semibold text-brand-700">
              {initials(`${patient.firstName} ${patient.lastName}`)}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-ink">
                  {patient.firstName} {patient.lastName}
                </h1>
                {patient.consent ? (
                  <Badge tone="green">
                    <ShieldCheck className="h-3 w-3" /> WhatsApp aceptado
                  </Badge>
                ) : (
                  <Badge tone="amber">
                    <ShieldX className="h-3 w-3" /> Sin consentimiento
                  </Badge>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-faint" />
                  {patient.phone}
                </span>
                {patient.email ? (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-faint" />
                    {patient.email}
                  </span>
                ) : null}
                {age !== null ? (
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="h-3.5 w-3.5 text-faint" />
                    {age} años
                  </span>
                ) : null}
                {patient.address ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-faint" />
                    {patient.address}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-1 rounded-lg border border-line px-3 py-1.5 text-right">
              <p className="text-[10px] uppercase tracking-wide text-faint">
                Saldo
              </p>
              <p
                className={cn(
                  "text-sm font-semibold",
                  balance > 0
                    ? "text-amber-600"
                    : balance < 0
                      ? "text-emerald-600"
                      : "text-ink-soft",
                )}
              >
                {balance > 0
                  ? formatMXN(balance)
                  : balance < 0
                    ? `A favor ${formatMXN(-balance)}`
                    : formatMXN(0)}
              </p>
            </div>
            <Link
              href={`/agenda?patient=${patient.id}&date=${today}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft shadow-sm hover:bg-canvas"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Agendar
            </Link>
            {patient.consent ? (
              <form action={sendWhatsAppAction}>
                <input type="hidden" name="patientId" value={patient.id} />
                <input
                  type="hidden"
                  name="appointmentId"
                  value={nextAppointment?.id ?? ""}
                />
                <input
                  type="hidden"
                  name="template"
                  value={nextAppointment ? "confirmacion_cita" : "seguimiento"}
                />
                <input
                  type="hidden"
                  name="redirectTo"
                  value={`/pacientes/${patient.id}?tab=${tab}`}
                />
                <SubmitButton size="sm" pendingLabel="Generando…">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </SubmitButton>
              </form>
            ) : null}
          </div>
        </div>
      </Card>

      <WhatsAppBanner
        wa={query.wa}
        sent={query.sent}
        error={query.wa_error}
      />
      {savedMessage ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {savedMessage}
        </div>
      ) : null}
      {query.error ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {query.error}
        </div>
      ) : null}

      <nav className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-sm scroll-thin">
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={`/pacientes/${patient.id}?tab=${item.key}`}
            className={cn(
              "shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition",
              tab === item.key
                ? "bg-brand-600 text-white shadow-sm"
                : "text-ink-soft hover:bg-subtle",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === "datos" ? <PatientDatosTab patient={patient} /> : null}
      {tab === "historia" && admin ? (
        <PatientHistoriaTab patient={patient} history={history} />
      ) : null}
      {tab === "notas" && admin ? (
        <PatientNotasTab
          patient={patient}
          notes={notes}
          appointments={appointments}
          user={user}
        />
      ) : null}
      {tab === "odontograma" && admin ? (
        <PatientOdontogramaTab
          patient={patient}
          events={odontogramEvents}
          users={db.users}
          user={user}
        />
      ) : null}
      {tab === "citas" ? (
        <PatientCitasTab
          patient={patient}
          appointments={appointments}
          chargedAppointmentIds={chargedAppointmentIds}
        />
      ) : null}
      {tab === "cuenta" ? (
        <PatientCuentaTab
          patient={patient}
          entries={entries}
          allocations={allocations}
          openSession={openSession}
          appointments={appointments}
          chargedAppointmentIds={chargedAppointmentIds}
          user={user}
          users={db.users}
          chargeDefaults={chargeDefaults}
        />
      ) : null}
    </div>
  );
}
