import Link from "next/link";
import {
  CalendarDays,
  CalendarCheck2,
  ChevronRight,
  CircleDollarSign,
  Clock,
  MessageCircle,
  UserRound,
  Wallet,
} from "lucide-react";
import { requireUser, isAdmin } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import type { DemoDb } from "@/lib/store/types";
import { dateStrOf, formatDateStr, formatTime, todayInTz } from "@/lib/dates";
import { formatMXN } from "@/lib/format";
import { cashTotalsByMethod } from "@/lib/finance/ledger";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/page";
import { AppointmentStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      hour12: false,
      timeZone: "America/Mexico_City",
    }).format(new Date()),
  );
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function patientBalances(db: DemoDb): Map<string, number> {
  const balances = new Map<string, number>();
  for (const entry of db.ledgerEntries) {
    balances.set(
      entry.patientId,
      (balances.get(entry.patientId) ?? 0) + entry.amountCents,
    );
  }
  return balances;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string; reset?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const db = await readDb();
  const today = todayInTz();
  const admin = isAdmin(user);

  const patientsById = new Map(db.patients.map((p) => [p.id, p]));
  const usersById = new Map(db.users.map((candidate) => [candidate.id, candidate]));
  const balances = patientBalances(db);

  const todayAppointments = db.appointments
    .filter((appointment) => dateStrOf(appointment.startsAt) === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const confirmed = todayAppointments.filter((appointment) =>
    ["confirmed", "arrived", "in_progress", "completed"].includes(
      appointment.status,
    ),
  ).length;

  const todayPayments = db.ledgerEntries
    .filter(
      (entry) =>
        entry.kind === "payment" &&
        !entry.voidedAt &&
        dateStrOf(entry.createdAt) === today,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const collectedByMethod = cashTotalsByMethod(
    db.ledgerEntries.filter((entry) => dateStrOf(entry.createdAt) === today),
  );
  const collected =
    collectedByMethod.cash +
    collectedByMethod.transfer +
    collectedByMethod.card +
    collectedByMethod.other;

  const pendingTotal = [...balances.values()].reduce(
    (sum, balance) => sum + (balance > 0 ? balance : 0),
    0,
  );
  const creditTotal = [...balances.values()].reduce(
    (sum, balance) => sum + (balance < 0 ? -balance : 0),
    0,
  );

  const openSession = db.cashSessions.find(
    (session) => session.clinicId === user.clinicId && session.status === "open",
  );

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={formatDateStr(today)}
        title={`${greeting()}, ${user.fullName.split(" ").slice(0, 2).join(" ")}`}
        subtitle={
          todayAppointments.length > 0
            ? `Tienes ${todayAppointments.length} citas hoy y ${confirmed} confirmadas.`
            : "No hay citas agendadas para hoy."
        }
        actions={
          <>
            <Link
              href="/agenda"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium text-ink-soft shadow-sm transition hover:bg-canvas"
            >
              <CalendarDays className="h-4 w-4 text-faint" /> Ver agenda
            </Link>
            <Link
              href="/pacientes/nuevo"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
            >
              <UserRound className="h-4 w-4" /> Nuevo paciente
            </Link>
          </>
        }
      />

      {params.denied ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700">
          Esa sección es solo para el odontólogo / administrador.
        </div>
      ) : null}
      {params.reset ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          Datos de demostración restaurados correctamente.
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Citas de hoy"
          value={todayAppointments.length}
          hint={`${confirmed} confirmadas`}
          icon={CalendarCheck2}
          tone="brand"
          href="/agenda"
        />
        <StatCard
          label="Cobrado hoy"
          value={formatMXN(collected)}
          hint={`${todayPayments.length} pagos registrados`}
          icon={CircleDollarSign}
          tone="green"
          href="/caja"
        />
        <StatCard
          label={admin ? "Por cobrar" : "Caja del día"}
          value={
            admin
              ? formatMXN(pendingTotal)
              : openSession
                ? "Abierta"
                : "Cerrada"
          }
          hint={
            admin
              ? `${formatMXN(creditTotal)} a favor de pacientes`
              : openSession
                ? `Apertura ${formatMXN(openSession.openingAmountCents)}`
                : "Ábrela para registrar pagos"
          }
          icon={admin ? Wallet : CircleDollarSign}
          tone={admin ? "amber" : openSession ? "green" : "rose"}
          href="/caja"
        />
        <StatCard
          label="Mensajes WhatsApp"
          value={
            db.whatsappMessages.filter(
              (message) => message.direction === "outbound",
            ).length
          }
          hint="Confirmaciones y recordatorios"
          icon={MessageCircle}
          tone="violet"
          href="/whatsapp"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Agenda de hoy</CardTitle>
              <p className="mt-1 text-xs text-muted">
                {formatDateStr(today)}
              </p>
            </div>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              Abrir agenda <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {todayAppointments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={CalendarDays}
                  title="Sin citas para hoy"
                  description="Crea una cita desde la agenda para comenzar."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {todayAppointments.map((appointment) => {
                  const patient = patientsById.get(appointment.patientId);
                  return (
                    <li
                      key={appointment.id}
                      className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-canvas/60"
                    >
                      <div className="w-14 shrink-0 text-center">
                        <p className="text-sm font-semibold text-ink">
                          {formatTime(appointment.startsAt)}
                        </p>
                        <p className="text-[10px] text-faint">
                          {formatTime(appointment.endsAt)}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/pacientes/${appointment.patientId}`}
                          className="truncate text-sm font-medium text-ink hover:text-brand-700"
                        >
                          {patient
                            ? `${patient.firstName} ${patient.lastName}`
                            : "Paciente"}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {appointment.reason}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <AppointmentStatusBadge status={appointment.status} />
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
              <CardTitle>Cobros recientes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {todayPayments.slice(0, 5).map((payment) => {
                const patient = patientsById.get(payment.patientId);
                return (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas/60 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink-soft">
                        {patient
                          ? `${patient.firstName} ${patient.lastName}`
                          : "Paciente"}
                      </p>
                      <p className="text-[11px] text-faint">
                        {payment.concept}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-emerald-600">
                      {formatMXN(-payment.amountCents)}
                    </span>
                  </div>
                );
              })}
              {todayPayments.length === 0 ? (
                <p className="py-4 text-center text-xs text-faint">
                  Aún no hay cobros hoy.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Atajos</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              <Link
                href="/agenda"
                className="flex flex-col gap-1.5 rounded-lg border border-line p-3 text-xs font-medium text-ink-soft transition hover:border-brand-300 hover:bg-brand-50"
              >
                <CalendarDays className="h-4 w-4 text-brand-600" />
                Nueva cita
              </Link>
              <Link
                href="/pacientes"
                className="flex flex-col gap-1.5 rounded-lg border border-line p-3 text-xs font-medium text-ink-soft transition hover:border-brand-300 hover:bg-brand-50"
              >
                <UserRound className="h-4 w-4 text-brand-600" />
                Buscar paciente
              </Link>
              <Link
                href="/caja"
                className="flex flex-col gap-1.5 rounded-lg border border-line p-3 text-xs font-medium text-ink-soft transition hover:border-brand-300 hover:bg-brand-50"
              >
                <Wallet className="h-4 w-4 text-brand-600" />
                Corte de caja
              </Link>
              <Link
                href="/whatsapp"
                className="flex flex-col gap-1.5 rounded-lg border border-line p-3 text-xs font-medium text-ink-soft transition hover:border-brand-300 hover:bg-brand-50"
              >
                <MessageCircle className="h-4 w-4 text-brand-600" />
                Bitácora WhatsApp
              </Link>
            </CardContent>
          </Card>

          {openSession ? (
            <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4">
              <div className="flex items-center gap-2 text-brand-800">
                <Clock className="h-4 w-4" />
                <p className="text-xs font-semibold">Caja del día abierta</p>
                <Badge tone="teal" className="ml-auto">
                  Compartida
                </Badge>
              </div>
              <p className="mt-2 text-xs text-brand-700/80">
                Apertura {formatMXN(openSession.openingAmountCents)} ·{" "}
                {formatTime(openSession.openedAt)} · abrió{" "}
                {usersById.get(openSession.openedBy)?.fullName ?? "Usuario"}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
