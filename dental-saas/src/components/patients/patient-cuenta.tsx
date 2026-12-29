import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CircleDollarSign,
  ReceiptText,
  RotateCcw,
  Wallet,
} from "lucide-react";
import type {
  Appointment,
  CashSession,
  LedgerEntry,
  Patient,
  PaymentAllocation,
  SessionUser,
  User,
} from "@/lib/store/types";
import {
  registerChargeAction,
  registerPaymentAction,
  reverseEntryAction,
} from "@/lib/actions/finance";
import {
  activeAllocations,
  chargeBalanceCents,
  chargePaidCents,
  patientBalanceCents,
} from "@/lib/finance/ledger";
import { formatMXN } from "@/lib/format";
import { formatDateTime, formatTime } from "@/lib/dates";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { LedgerKindBadge } from "@/components/status-badges";
import { EmptyState, LinkButton } from "@/components/ui/page";

const COMMON_CONCEPTS = [
  "Consulta de valoración",
  "Limpieza dental",
  "Resina compuesta",
  "Extracción",
  "Endodoncia",
  "Blanqueamiento",
  "Ortodoncia",
];

export function PatientCuentaTab({
  patient,
  entries,
  allocations,
  openSession,
  appointments,
  chargedAppointmentIds,
  user,
  users,
  chargeDefaults,
}: {
  patient: Patient;
  entries: LedgerEntry[];
  allocations: PaymentAllocation[];
  openSession?: CashSession;
  appointments: Appointment[];
  chargedAppointmentIds: Set<string>;
  user: SessionUser;
  users: User[];
  chargeDefaults?: {
    concept: string;
    amount: string;
    appointmentId: string;
  };
}) {
  const usersById = new Map(users.map((u) => [u.id, u]));
  const balance = patientBalanceCents(entries);
  const charges = entries.filter(
    (entry) => entry.kind === "charge" && !entry.voidedAt,
  );
  const payments = entries.filter(
    (entry) => entry.kind === "payment" && !entry.voidedAt,
  );
  const totalCharges = charges.reduce((sum, entry) => sum + entry.amountCents, 0);
  const totalPayments = payments.reduce(
    (sum, entry) => sum + -entry.amountCents,
    0,
  );
  const credit = balance < 0 ? -balance : 0;
  const sorted = [...entries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const chargeAppointments = appointments
    .filter(
      (appointment) =>
        appointment.status === "completed" &&
        !chargedAppointmentIds.has(appointment.id),
    )
    .slice(0, 8);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">Saldo actual</p>
          <p
            className={`mt-1 text-2xl font-semibold tracking-tight ${
              balance > 0
                ? "text-amber-600"
                : balance < 0
                  ? "text-emerald-600"
                  : "text-ink"
            }`}
          >
            {balance > 0
              ? formatMXN(balance)
              : balance < 0
                ? `A favor ${formatMXN(-balance)}`
                : formatMXN(0)}
          </p>
          <p className="mt-1 text-[11px] text-faint">
            {balance > 0
              ? "Pendiente de pago"
              : balance < 0
                ? "Saldo a favor del paciente"
                : "Cuenta al corriente"}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">Total cargos</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {formatMXN(totalCharges)}
          </p>
          <p className="mt-1 text-[11px] text-faint">
            {charges.length} movimientos
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">Total pagos</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-emerald-600">
            {formatMXN(totalPayments)}
          </p>
          <p className="mt-1 text-[11px] text-faint">
            {payments.length} pagos registrados
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">Saldo a favor</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {formatMXN(credit)}
          </p>
          <p className="mt-1 text-[11px] text-faint">
            Se aplica a futuros cargos
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="registrar-cargo">
          <CardHeader className="flex flex-row items-center gap-2">
            <ReceiptText className="h-4 w-4 text-faint" />
            <CardTitle>Registrar cargo</CardTitle>
          </CardHeader>
          <CardContent>
            {chargeDefaults ? (
              <p className="mb-3 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-2 text-[11px] leading-relaxed text-brand-800">
                Cargo precargado desde la cita. Revisa el concepto y el monto
                antes de guardarlo; no se registra hasta que confirmes.
              </p>
            ) : null}
            <form action={registerChargeAction} className="space-y-3">
              <input type="hidden" name="patientId" value={patient.id} />
              <Field label="Concepto">
                <Input
                  name="concept"
                  list="conceptos-comunes"
                  placeholder="Consulta de valoración"
                  defaultValue={chargeDefaults?.concept ?? ""}
                  required
                />
                <datalist id="conceptos-comunes">
                  {COMMON_CONCEPTS.map((concept) => (
                    <option key={concept} value={concept} />
                  ))}
                </datalist>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Monto (MXN)">
                  <Input
                    name="amount"
                    inputMode="decimal"
                    placeholder="800.00"
                    defaultValue={chargeDefaults?.amount ?? ""}
                    required
                  />
                </Field>
                <Field label="Cita (opcional)">
                  <Select
                    name="appointmentId"
                    defaultValue={chargeDefaults?.appointmentId ?? ""}
                  >
                    <option value="">Sin cita</option>
                    {chargeAppointments.map((appointment) => (
                      <option key={appointment.id} value={appointment.id}>
                        {formatTime(appointment.startsAt)} ·{" "}
                        {appointment.reason}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Nota (opcional)">
                <Textarea name="note" rows={2} placeholder="Detalle del cargo" />
              </Field>
              <SubmitButton className="w-full" pendingLabel="Registrando…">
                <ArrowUpRight className="h-4 w-4" /> Registrar cargo
              </SubmitButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Wallet className="h-4 w-4 text-faint" />
            <CardTitle>Registrar pago</CardTitle>
          </CardHeader>
          <CardContent>
            {!openSession ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4" /> La caja del día está
                  cerrada
                </p>
                <p className="mt-1 text-amber-700/90">
                  Abre la caja del día para que cada pago quede asociado a la
                  misma sesión.
                </p>
                <LinkButton href="/caja" size="sm" className="mt-3">
                  Ir a caja
                </LinkButton>
              </div>
            ) : (
              <form action={registerPaymentAction} className="space-y-3">
                <input type="hidden" name="patientId" value={patient.id} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Monto (MXN)">
                    <Input
                      name="amount"
                      inputMode="decimal"
                      placeholder={formatMXN(balance > 0 ? balance : 0)}
                      required
                    />
                  </Field>
                  <Field label="Método">
                    <Select name="method" defaultValue="cash">
                      <option value="cash">Efectivo</option>
                      <option value="transfer">Transferencia</option>
                      <option value="card">Tarjeta</option>
                      <option value="other">Otro</option>
                    </Select>
                  </Field>
                </div>
                <Field
                  label="Aplicación"
                  hint="Automática: cubre los cargos más antiguos. Anticipo: queda a favor."
                >
                  <Select name="mode" defaultValue="auto">
                    <option value="auto">Aplicar a cargos abiertos</option>
                    <option value="advance">Dejar como anticipo</option>
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Referencia">
                    <Input name="reference" placeholder="SPEI, terminal…" />
                  </Field>
                  <Field label="Nota">
                    <Input name="note" placeholder="Opcional" />
                  </Field>
                </div>
                <SubmitButton
                  className="w-full"
                  variant="success"
                  pendingLabel="Registrando…"
                >
                  <ArrowDownLeft className="h-4 w-4" /> Registrar pago
                </SubmitButton>
                <p className="text-center text-[11px] text-faint">
                  Caja abierta desde {formatTime(openSession.openedAt)} ·{" "}
                  {formatMXN(openSession.openingAmountCents)} inicial
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Movimientos</CardTitle>
            <p className="mt-1 text-xs text-muted">
              El saldo se calcula sumando estos movimientos. Nada se borra.
            </p>
          </div>
          <Badge tone="teal">{sorted.length} movimientos</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {sorted.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Banknote}
                title="Sin movimientos"
                description="Registra un cargo o un pago para comenzar la cuenta."
              />
            </div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead className="border-b border-line text-left text-[11px] uppercase tracking-wide text-faint">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Fecha</th>
                    <th className="px-3 py-2.5 font-semibold">Tipo</th>
                    <th className="px-3 py-2.5 font-semibold">Concepto</th>
                    <th className="px-3 py-2.5 font-semibold">Método</th>
                    <th className="px-3 py-2.5 font-semibold">Usuario</th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Monto
                    </th>
                    <th className="px-5 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sorted.map((entry) => {
                    const paid =
                      entry.kind === "charge"
                        ? chargePaidCents(entry.id, allocations)
                        : 0;
                    const chargeBalance =
                      entry.kind === "charge"
                        ? chargeBalanceCents(entry, allocations)
                        : 0;
                    const applied =
                      entry.kind === "payment"
                        ? activeAllocations(allocations)
                            .filter(
                              (allocation) =>
                                allocation.paymentEntryId === entry.id,
                            )
                            .reduce(
                              (sum, allocation) =>
                                sum + allocation.amountCents,
                              0,
                            )
                        : 0;
                    const creator = usersById.get(entry.createdBy);
                    const negative = entry.amountCents < 0;
                    return (
                      <tr
                        key={entry.id}
                        className={
                          entry.voidedAt ? "bg-canvas/60 opacity-70" : ""
                        }
                      >
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-col gap-1">
                            <LedgerKindBadge kind={entry.kind} />
                            {entry.voidedAt ? (
                              <span className="text-[10px] font-medium text-rose-500">
                                Revertido
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-sm text-ink-soft">
                            {entry.concept}
                          </p>
                          {entry.note ? (
                            <p className="mt-0.5 text-[11px] text-faint">
                              {entry.note}
                            </p>
                          ) : null}
                          {entry.kind === "charge" && !entry.voidedAt ? (
                            <p className="mt-0.5 text-[11px] text-faint">
                              Pagado {formatMXN(paid)} · Saldo{" "}
                              <span className="font-medium text-ink-soft">
                                {formatMXN(chargeBalance)}
                              </span>
                            </p>
                          ) : null}
                          {entry.kind === "payment" && entry.amountCents < 0 ? (
                            <p className="mt-0.5 text-[11px] text-faint">
                              Aplicado {formatMXN(applied)}
                              {-entry.amountCents - applied > 0
                                ? ` · A favor ${formatMXN(-entry.amountCents - applied)}`
                                : ""}
                            </p>
                          ) : null}
                          {entry.voidedAt && entry.voidReason ? (
                            <p className="mt-0.5 text-[11px] text-rose-500">
                              Motivo: {entry.voidReason}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {entry.method
                            ? PAYMENT_METHOD_LABELS[entry.method]
                            : "—"}
                          {entry.reference ? (
                            <span className="block text-[10px] text-faint">
                              {entry.reference}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {creator?.fullName ?? "Sistema"}
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-3 text-right text-sm font-semibold ${
                            negative ? "text-emerald-600" : "text-ink"
                          }`}
                        >
                          {negative ? "−" : "+"}
                          {formatMXN(Math.abs(entry.amountCents))}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {user.role === "admin" &&
                          !entry.voidedAt &&
                          entry.kind !== "reversal" ? (
                            <details className="group relative inline-block text-left">
                              <summary className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-faint hover:bg-subtle hover:text-ink-soft">
                                <RotateCcw className="h-3 w-3" /> Revertir
                              </summary>
                              <form
                                action={reverseEntryAction}
                                className="absolute right-0 z-20 mt-1 w-56 space-y-2 rounded-lg border border-line bg-surface p-3 shadow-lg"
                              >
                                <input
                                  type="hidden"
                                  name="entryId"
                                  value={entry.id}
                                />
                                <input
                                  type="hidden"
                                  name="patientId"
                                  value={patient.id}
                                />
                                <input
                                  type="hidden"
                                  name="redirectTo"
                                  value={`/pacientes/${patient.id}?tab=cuenta`}
                                />
                                <p className="text-[11px] font-semibold text-ink-soft">
                                  Motivo del reverso
                                </p>
                                <Input
                                  name="reason"
                                  placeholder="Pago duplicado…"
                                  required
                                  className="h-8 text-xs"
                                />
                                <SubmitButton
                                  variant="danger"
                                  size="sm"
                                  className="w-full"
                                  pendingLabel="Revirtiendo…"
                                >
                                  Confirmar reverso
                                </SubmitButton>
                              </form>
                            </details>
                          ) : null}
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

      {user.role === "admin" &&
      appointments.some(
        (appointment) => appointment.status === "completed",
      ) ? (
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <CircleDollarSign className="h-4 w-4 text-faint" />
            <CardTitle>Cargos desde una cita</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {appointments
                .filter((appointment) => appointment.status === "completed")
                .slice(0, 4)
                .map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex items-center gap-2 rounded-lg border border-line px-3 py-2"
                  >
                    <span className="text-xs text-muted">
                      {formatTime(appointment.startsAt)} · {appointment.reason}
                    </span>
                    <LinkButton
                      href={`/pacientes/${patient.id}?tab=cuenta&charge=${appointment.id}#registrar-cargo`}
                      variant="outline"
                      size="sm"
                    >
                      Precargar cargo
                    </LinkButton>
                  </div>
                ))}
            </div>
            <p className="mt-2 text-[11px] text-faint">
              El cargo se precarga con el precio de consulta configurado y puedes
              ajustar el monto antes de guardarlo.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
