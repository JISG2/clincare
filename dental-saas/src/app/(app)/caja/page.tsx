import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calculator,
  Lock,
  Unlock,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { readDb } from "@/lib/store/db";
import {
  cashExpectedCents,
  cashTotalsByMethod,
} from "@/lib/finance/ledger";
import { formatMXN } from "@/lib/format";
import { dateStrOf, formatDateTime, formatTime, todayInTz } from "@/lib/dates";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { closeCashAction, openCashAction } from "@/lib/actions/finance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { LedgerKindBadge } from "@/components/status-badges";

export default async function CajaPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const db = await readDb();

  const patientsById = new Map(db.patients.map((patient) => [patient.id, patient]));
  const usersById = new Map(db.users.map((candidate) => [candidate.id, candidate]));

  const openSession = db.cashSessions.find(
    (session) => session.clinicId === user.clinicId && session.status === "open",
  );
  const sessionEntries = openSession
    ? db.ledgerEntries
        .filter((entry) => entry.cashSessionId === openSession.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const expected = openSession
    ? cashExpectedCents(openSession, sessionEntries)
    : 0;
  const totals = cashTotalsByMethod(sessionEntries);

  const today = todayInTz();
  const collectedEntries = db.ledgerEntries.filter(
    (entry) => dateStrOf(entry.createdAt) === today,
  );
  const collectedToday = cashTotalsByMethod(collectedEntries);
  const dayMovements = collectedEntries
    .filter((entry) => entry.method)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const history = db.cashSessions
    .filter((session) => session.clinicId === user.clinicId)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));

  const savedMessages: Record<string, string> = {
    apertura: "Caja abierta. Ya puedes registrar pagos.",
    cierre: "Caja cerrada. El corte quedó registrado.",
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Finanzas"
        title="Caja"
        subtitle="Una sola caja por clínica. Todos los pagos del día se ligan a la misma sesión."
        actions={
          <Badge tone={openSession ? "green" : "red"} className="px-3 py-1.5">
            {openSession ? (
              <>
                <Unlock className="h-3.5 w-3.5" /> Caja del día abierta
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> Caja del día cerrada
              </>
            )}
          </Badge>
        }
      />

      {params.saved && savedMessages[params.saved] ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {savedMessages[params.saved]}
        </div>
      ) : null}
      {params.error ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      {openSession ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">
                Monto de apertura
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {formatMXN(openSession.openingAmountCents)}
              </p>
              <p className="mt-1 text-[11px] text-faint">
                Abrió{" "}
                {usersById.get(openSession.openedBy)?.fullName ?? "Usuario"} ·{" "}
                {formatTime(openSession.openedAt)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">
                Cobrado en efectivo
              </p>
              <p className="mt-1 text-2xl font-semibold text-emerald-600">
                {formatMXN(collectedToday.cash)}
              </p>
              <p className="mt-1 text-[11px] text-faint">
                Hoy ·{" "}
                {collectedEntries.filter((entry) => entry.method === "cash").length}{" "}
                movimientos en efectivo
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">
                Cobrado total
              </p>
              <p className="mt-1 text-2xl font-semibold text-emerald-600">
                {formatMXN(
                  collectedToday.cash +
                    collectedToday.transfer +
                    collectedToday.card +
                    collectedToday.other,
                )}
              </p>
              <p className="mt-1 text-[11px] text-faint">
                Hoy: efectivo {formatMXN(collectedToday.cash)} · transferencias{" "}
                {formatMXN(collectedToday.transfer)} · tarjeta{" "}
                {formatMXN(collectedToday.card)} · otros{" "}
                {formatMXN(collectedToday.other)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">
                Otros métodos
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {formatMXN(
                  collectedToday.transfer +
                    collectedToday.card +
                    collectedToday.other,
                )}
              </p>
              <p className="mt-1 text-[11px] text-faint">
                Hoy · transferencias, tarjeta y otros
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Movimientos del día</CardTitle>
                <Link
                  href="/agenda"
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Ir a agenda
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {dayMovements.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={Banknote}
                      title="Sin movimientos hoy"
                      description="Registra un pago desde la cuenta de un paciente."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {dayMovements.map((entry) => {
                      const patient = patientsById.get(entry.patientId);
                      const registeredBy = usersById.get(entry.createdBy);
                      const incoming = entry.amountCents < 0;
                      return (
                        <li
                          key={entry.id}
                          className="flex items-center gap-3 px-5 py-3"
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                              incoming
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-rose-50 text-rose-600"
                            }`}
                          >
                            {incoming ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-ink-soft">
                              {patient
                                ? `${patient.firstName} ${patient.lastName}`
                                : "Paciente"}
                            </p>
                            <p className="text-[11px] text-faint">
                              {entry.concept} ·{" "}
                              {entry.method
                                ? PAYMENT_METHOD_LABELS[entry.method]
                                : "—"}{" "}
                              · Registró{" "}
                              {registeredBy?.fullName ?? "Usuario"} ·{" "}
                              {formatDateTime(entry.createdAt)}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p
                              className={`text-sm font-semibold ${
                                incoming ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {incoming ? "+" : "−"}
                              {formatMXN(Math.abs(entry.amountCents))}
                            </p>
                            <div className="mt-0.5 flex justify-end">
                              <LedgerKindBadge kind={entry.kind} />
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-faint" /> Cerrar caja
                  del día
                </CardTitle>
                <p className="mt-1 text-xs text-muted">
                  Cuenta el efectivo físico y captura el total.
                </p>
              </CardHeader>
              <CardContent>
                <form action={closeCashAction} className="space-y-3">
                  <div className="rounded-lg border border-line bg-canvas/70 p-3 text-xs text-ink-soft">
                    <div className="flex justify-between">
                      <span>Apertura</span>
                      <span className="font-medium">
                        {formatMXN(openSession.openingAmountCents)}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <span>Cobros en efectivo</span>
                      <span className="font-medium text-emerald-600">
                        +{formatMXN(totals.cash)}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-line pt-1 font-semibold text-ink">
                      <span>Esperado</span>
                      <span>{formatMXN(expected)}</span>
                    </div>
                  </div>
                  <Field label="Monto contado (MXN)">
                    <Input
                      name="counted"
                      inputMode="decimal"
                      placeholder={formatMXN(expected).replace("$", "")}
                      required
                    />
                  </Field>
                  <Field label="Nota del corte">
                    <Textarea
                      name="note"
                      rows={2}
                      placeholder="Faltante, sobrante, observaciones…"
                    />
                  </Field>
                  <SubmitButton
                    className="w-full"
                    variant="secondary"
                    pendingLabel="Cerrando…"
                  >
                    <Lock className="h-4 w-4" /> Cerrar caja
                  </SubmitButton>
                  <p className="text-center text-[11px] text-faint">
                    La diferencia se registrará automáticamente.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Unlock className="h-4 w-4 text-faint" /> Abrir caja del día
              </CardTitle>
              <p className="mt-1 text-xs text-muted">
                Una sola caja abierta por clínica. Todos los pagos del día se
                asociarán a esta sesión.
              </p>
            </CardHeader>
            <CardContent>
              <form
                action={openCashAction}
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <Field
                  label="Monto inicial en efectivo (MXN)"
                  className="flex-1"
                  hint="Fondo para cambiar. Puede ser 0."
                >
                  <Input
                    name="amount"
                    inputMode="decimal"
                    placeholder="500.00"
                    defaultValue="500.00"
                  />
                </Field>
                <SubmitButton pendingLabel="Abriendo…">
                  <Unlock className="h-4 w-4" /> Abrir caja del día
                </SubmitButton>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>¿Cómo funciona?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted">
              <p className="flex gap-2">
                <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Todos los pagos se ligan a la caja abierta del día.
              </p>
              <p className="flex gap-2">
                <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Al cerrar, el sistema calcula el esperado y guarda la
                diferencia.
              </p>
              <p className="flex gap-2">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Todo el equipo ve la misma caja y su historial.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Historial de cortes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {history.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Wallet}
                title="Sin cortes registrados"
                description="Abre la caja del día para comenzar."
              />
            </div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead className="border-b border-line text-left text-[11px] uppercase tracking-wide text-faint">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Abrió</th>
                    <th className="px-3 py-2.5 font-semibold">Apertura</th>
                    <th className="px-3 py-2.5 font-semibold">Cierre</th>
                    <th className="px-3 py-2.5 font-semibold">Estado</th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Esperado
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Contado
                    </th>
                    <th className="px-5 py-2.5 text-right font-semibold">
                      Diferencia
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {history.map((session) => {
                    const opener = usersById.get(session.openedBy);
                    const closer = session.closedBy
                      ? usersById.get(session.closedBy)
                      : undefined;
                    return (
                      <tr key={session.id}>
                        <td className="px-5 py-3 text-sm text-ink-soft">
                          {opener?.fullName ?? "Usuario"}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {formatDateTime(session.openedAt)}
                          <span className="block text-[10px] text-faint">
                            {formatMXN(session.openingAmountCents)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {session.closedAt
                            ? formatDateTime(session.closedAt)
                            : "—"}
                          {closer ? (
                            <span className="block text-[10px] text-faint">
                              {closer.fullName}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3">
                          <Badge
                            tone={session.status === "open" ? "green" : "gray"}
                          >
                            {session.status === "open" ? "Abierta" : "Cerrada"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-right text-sm text-ink-soft">
                          {session.expectedAmountCents !== null
                            ? formatMXN(session.expectedAmountCents)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-right text-sm text-ink-soft">
                          {session.countedAmountCents !== null
                            ? formatMXN(session.countedAmountCents)
                            : "—"}
                        </td>
                        <td
                          className={`px-5 py-3 text-right text-sm font-semibold ${
                            session.differenceCents === null
                              ? "text-faint"
                              : session.differenceCents === 0
                                ? "text-emerald-600"
                                : "text-rose-600"
                          }`}
                        >
                          {session.differenceCents === null
                            ? "—"
                            : formatMXN(session.differenceCents)}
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
    </div>
  );
}
