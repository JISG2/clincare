import { describe, expect, it } from "vitest";
import type { LedgerEntry, PaymentAllocation } from "@/lib/store/types";
import {
  autoAllocate,
  cashExpectedCents,
  cashTotalsByMethod,
  chargeBalanceCents,
  chargePaidCents,
  openCharges,
  patientBalanceCents,
  paymentUnallocatedCents,
} from "./ledger";

let counter = 0;

function entry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  counter += 1;
  return {
    id: overrides.id ?? `entry-${counter}`,
    clinicId: "clinic-1",
    patientId: "patient-1",
    appointmentId: null,
    kind: "charge",
    amountCents: 0,
    currency: "MXN",
    concept: "Movimiento",
    method: null,
    reference: "",
    relatedEntryId: null,
    cashSessionId: null,
    createdBy: "user-1",
    createdAt: `2026-01-0${Math.min(counter, 9)}T10:00:00.000Z`,
    voidedAt: null,
    voidReason: "",
    note: "",
    ...overrides,
  };
}

function allocation(
  overrides: Partial<PaymentAllocation> = {},
): PaymentAllocation {
  return {
    id: `allocation-${Math.random()}`,
    clinicId: "clinic-1",
    paymentEntryId: "payment-1",
    chargeEntryId: "charge-1",
    amountCents: 0,
    createdAt: "2026-01-01T10:00:00.000Z",
    voidedAt: null,
    ...overrides,
  };
}

describe("patientBalanceCents", () => {
  it("suma cargos y pagos, dejando el saldo pendiente", () => {
    const entries = [
      entry({ kind: "charge", amountCents: 80_000 }),
      entry({ kind: "payment", amountCents: -50_000 }),
    ];
    expect(patientBalanceCents(entries)).toBe(30_000);
  });

  it("un anticipo deja saldo a favor negativo", () => {
    expect(patientBalanceCents([entry({ kind: "payment", amountCents: -20_000 })])).toBe(
      -20_000,
    );
  });

  it("un reverso cancela el movimiento original sin borrarlo", () => {
    const charge = entry({ kind: "charge", amountCents: 80_000 });
    const reversal = entry({
      kind: "reversal",
      amountCents: -80_000,
      relatedEntryId: charge.id,
    });
    expect(patientBalanceCents([charge, reversal])).toBe(0);
  });
});

describe("openCharges + autoAllocate", () => {
  it("ignora cargos ya cubiertos y reparte del más antiguo al más nuevo", () => {
    const chargeOld = entry({
      id: "old",
      kind: "charge",
      amountCents: 50_000,
      createdAt: "2026-01-01T10:00:00.000Z",
    });
    const chargeNew = entry({
      id: "new",
      kind: "charge",
      amountCents: 50_000,
      createdAt: "2026-01-02T10:00:00.000Z",
    });

    const charges = openCharges([chargeNew, chargeOld], []);

    expect(charges.map((item) => item.charge.id)).toEqual(["old", "new"]);

    const result = autoAllocate(70_000, charges);
    expect(result.allocations).toEqual([
      { chargeEntryId: "old", amountCents: 50_000 },
      { chargeEntryId: "new", amountCents: 20_000 },
    ]);
    expect(result.unallocatedCents).toBe(0);
  });

  it("devuelve sobrante cuando el pago supera los cargos", () => {
    const charge = entry({ id: "only", kind: "charge", amountCents: 30_000 });
    const result = autoAllocate(50_000, openCharges([charge], []));
    expect(result.unallocatedCents).toBe(20_000);
  });

  it("no reparte pagos con monto cero o negativo", () => {
    expect(autoAllocate(0, []).allocations).toEqual([]);
    expect(autoAllocate(-10, []).allocations).toEqual([]);
  });
});

describe("asignaciones de pago", () => {
  it("calcula lo pagado y el saldo de un cargo", () => {
    const charge = entry({ id: "charge-1", kind: "charge", amountCents: 80_000 });
    const allocations = [
      allocation({ chargeEntryId: "charge-1", amountCents: 30_000 }),
      allocation({ chargeEntryId: "charge-1", amountCents: 10_000 }),
    ];
    expect(chargePaidCents("charge-1", allocations)).toBe(40_000);
    expect(chargeBalanceCents(charge, allocations)).toBe(40_000);
  });

  it("ignora asignaciones revertidas", () => {
    const charge = entry({ id: "charge-1", kind: "charge", amountCents: 80_000 });
    const allocations = [
      allocation({ chargeEntryId: "charge-1", amountCents: 30_000 }),
      allocation({
        chargeEntryId: "charge-1",
        amountCents: 50_000,
        voidedAt: "2026-01-02T10:00:00.000Z",
      }),
    ];
    expect(chargePaidCents("charge-1", allocations)).toBe(30_000);
    expect(chargeBalanceCents(charge, allocations)).toBe(50_000);
  });

  it("calcula el saldo de un pago aún no aplicado", () => {
    const payment = entry({ id: "payment-1", kind: "payment", amountCents: -50_000 });
    const allocations = [
      allocation({ paymentEntryId: "payment-1", amountCents: 20_000 }),
    ];
    expect(paymentUnallocatedCents(payment, allocations)).toBe(30_000);
    expect(
      paymentUnallocatedCents(
        entry({ kind: "payment", amountCents: -50_000, voidedAt: "2026-01-03T10:00:00.000Z" }),
        [],
      ),
    ).toBe(0);
  });
});

describe("caja", () => {
  const session = { openingAmountCents: 50_000 };

  it("el efectivo esperado suma los pagos en efectivo", () => {
    const entries = [
      entry({ kind: "payment", amountCents: -30_000, method: "cash" }),
      entry({ kind: "payment", amountCents: -20_000, method: "transfer" }),
    ];
    expect(cashExpectedCents(session, entries)).toBe(80_000);
  });

  it("un reverso en efectivo descuenta del esperado", () => {
    const entries = [
      entry({ kind: "payment", amountCents: -30_000, method: "cash" }),
      entry({ kind: "reversal", amountCents: 30_000, method: "cash" }),
    ];
    expect(cashExpectedCents(session, entries)).toBe(50_000);
  });

  it("agrupa los cobros por método con signo positivo", () => {
    const entries = [
      entry({ kind: "payment", amountCents: -30_000, method: "cash" }),
      entry({ kind: "payment", amountCents: -20_000, method: "card" }),
      entry({ kind: "reversal", amountCents: 10_000, method: "card" }),
    ];
    expect(cashTotalsByMethod(entries)).toEqual({
      cash: 30_000,
      transfer: 0,
      card: 10_000,
      other: 0,
    });
  });
});
