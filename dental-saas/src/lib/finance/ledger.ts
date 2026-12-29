import type {
  LedgerEntry,
  PaymentAllocation,
  CashSession,
  PaymentMethod,
} from "@/lib/store/types";

/**
 * El saldo del paciente es la suma de todos los movimientos.
 * Los reversos son entradas con signo contrario, por lo que cancelan
 * al movimiento original sin borrarlo.
 */
export function patientBalanceCents(entries: LedgerEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amountCents, 0);
}

export function activeAllocations(
  allocations: PaymentAllocation[],
): PaymentAllocation[] {
  return allocations.filter((allocation) => !allocation.voidedAt);
}

export function chargePaidCents(
  chargeId: string,
  allocations: PaymentAllocation[],
): number {
  return activeAllocations(allocations)
    .filter((allocation) => allocation.chargeEntryId === chargeId)
    .reduce((sum, allocation) => sum + allocation.amountCents, 0);
}

export function chargeBalanceCents(
  charge: LedgerEntry,
  allocations: PaymentAllocation[],
): number {
  return charge.amountCents - chargePaidCents(charge.id, allocations);
}

/** Saldo de un pago que aún no se aplicó a cargos (anticipo disponible). */
export function paymentUnallocatedCents(
  payment: LedgerEntry,
  allocations: PaymentAllocation[],
): number {
  if (payment.kind !== "payment" || payment.voidedAt) return 0;
  const applied = activeAllocations(allocations)
    .filter((allocation) => allocation.paymentEntryId === payment.id)
    .reduce((sum, allocation) => sum + allocation.amountCents, 0);
  return Math.max(0, -payment.amountCents - applied);
}

export function creditCents(entries: LedgerEntry[]): number {
  const balance = patientBalanceCents(entries);
  return balance < 0 ? -balance : 0;
}

export interface ChargeWithBalance {
  charge: LedgerEntry;
  balanceCents: number;
}

/** Cargos con saldo pendiente, del más antiguo al más nuevo. */
export function openCharges(
  entries: LedgerEntry[],
  allocations: PaymentAllocation[],
): ChargeWithBalance[] {
  return entries
    .filter((entry) => entry.kind === "charge" && !entry.voidedAt)
    .map((charge) => ({
      charge,
      balanceCents: chargeBalanceCents(charge, allocations),
    }))
    .filter((item) => item.balanceCents > 0)
    .sort((a, b) => a.charge.createdAt.localeCompare(b.charge.createdAt));
}

/**
 * Reparte un pago entre los cargos abiertos, del más antiguo al más nuevo.
 * Devuelve las asignaciones y el sobrante (anticipo).
 */
export function autoAllocate(
  amountCents: number,
  charges: ChargeWithBalance[],
): { allocations: { chargeEntryId: string; amountCents: number }[]; unallocatedCents: number } {
  if (amountCents <= 0) {
    return { allocations: [], unallocatedCents: 0 };
  }
  let remaining = amountCents;
  const allocations: { chargeEntryId: string; amountCents: number }[] = [];
  for (const item of charges) {
    if (remaining <= 0) break;
    const applied = Math.min(remaining, item.balanceCents);
    if (applied > 0) {
      allocations.push({ chargeEntryId: item.charge.id, amountCents: applied });
      remaining -= applied;
    }
  }
  return { allocations, unallocatedCents: remaining };
}

/**
 * Efectivo esperado en caja:
 * apertura menos la suma de movimientos en efectivo de la sesión.
 * Un pago tiene signo negativo en el ledger y suma al efectivo físico.
 */
export function cashExpectedCents(
  session: Pick<CashSession, "openingAmountCents">,
  entries: LedgerEntry[],
): number {
  const cashMovements = entries
    .filter((entry) => entry.method === "cash")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  return session.openingAmountCents - cashMovements;
}

export function cashTotalsByMethod(
  entries: LedgerEntry[],
): Record<PaymentMethod, number> {
  const totals: Record<PaymentMethod, number> = {
    cash: 0,
    transfer: 0,
    card: 0,
    other: 0,
  };
  for (const entry of entries) {
    if (!entry.method) continue;
    // Cobros (pagos) restan del saldo; para el resumen mostramos positivo.
    totals[entry.method] += -entry.amountCents;
  }
  return totals;
}

export function sumEntries(entries: LedgerEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amountCents, 0);
}
