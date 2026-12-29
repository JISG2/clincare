"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { mutateDb } from "@/lib/store/db";
import { audit, newId, nowISO, redirectTarget } from "@/lib/store/helpers";
import type {
  CashSession,
  LedgerEntry,
  PaymentAllocation,
  PaymentMethod,
} from "@/lib/store/types";
import { parseMoneyToCents } from "@/lib/format";
import {
  autoAllocate,
  cashExpectedCents,
  openCharges,
  paymentUnallocatedCents,
} from "@/lib/finance/ledger";
import type { DemoDb } from "@/lib/store/types";

const METHODS: PaymentMethod[] = ["cash", "transfer", "card", "other"];

/**
 * Aplica el saldo a favor (pagos sin asignar) al cargo recién creado,
 * del pago más antiguo al más nuevo. Así un anticipo se consume solo.
 */
function applyCreditToCharge(
  db: DemoDb,
  charge: LedgerEntry,
): void {
  let remaining = charge.amountCents;
  if (remaining <= 0) return;

  const patientEntries = db.ledgerEntries.filter(
    (entry) => entry.patientId === charge.patientId,
  );
  const paymentIds = new Set(
    patientEntries
      .filter((entry) => entry.kind === "payment" && !entry.voidedAt)
      .map((entry) => entry.id),
  );
  const patientAllocations = db.paymentAllocations.filter((allocation) =>
    paymentIds.has(allocation.paymentEntryId),
  );
  const payments = patientEntries
    .filter((entry) => entry.kind === "payment" && !entry.voidedAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const payment of payments) {
    if (remaining <= 0) break;
    const available = paymentUnallocatedCents(payment, patientAllocations);
    if (available <= 0) continue;
    const amount = Math.min(available, remaining);
    const row: PaymentAllocation = {
      id: newId(),
      clinicId: charge.clinicId,
      paymentEntryId: payment.id,
      chargeEntryId: charge.id,
      amountCents: amount,
      createdAt: charge.createdAt,
      voidedAt: null,
    };
    db.paymentAllocations.push(row);
    patientAllocations.push(row);
    remaining -= amount;
  }
}

function patientRedirect(patientId: string, params: string): string {
  return `/pacientes/${patientId}?tab=cuenta&${params}`;
}

function errorRedirect(path: string, message: string): never {
  const separator = path.includes("?") ? "&" : "?";
  redirect(`${path}${separator}error=${encodeURIComponent(message)}`);
}

export async function registerChargeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const patientId = String(formData.get("patientId") ?? "");
  const concept = String(formData.get("concept") ?? "").trim();
  const amountCents = parseMoneyToCents(formData.get("amount"));
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!concept) {
    errorRedirect(
      patientRedirect(patientId, ""),
      "Escribe el concepto del cargo.",
    );
  }
  if (!amountCents || amountCents <= 0) {
    errorRedirect(patientRedirect(patientId, ""), "Monto inválido.");
  }

  let alreadyCharged = false;
  await mutateDb((db) => {
    const patient = db.patients.find(
      (candidate) =>
        candidate.id === patientId && candidate.clinicId === user.clinicId,
    );
    if (!patient) return;
    if (
      appointmentId &&
      db.ledgerEntries.some(
        (entry) =>
          entry.clinicId === user.clinicId &&
          entry.appointmentId === appointmentId &&
          entry.kind === "charge" &&
          !entry.voidedAt,
      )
    ) {
      alreadyCharged = true;
      return;
    }
    db.ledgerEntries.push({
      id: newId(),
      clinicId: user.clinicId,
      patientId,
      appointmentId: appointmentId || null,
      kind: "charge",
      amountCents,
      currency: "MXN",
      concept,
      method: null,
      reference: "",
      relatedEntryId: null,
      cashSessionId: null,
      createdBy: user.id,
      createdAt: nowISO(),
      voidedAt: null,
      voidReason: "",
      note,
    });
    const charge = db.ledgerEntries[db.ledgerEntries.length - 1];
    applyCreditToCharge(db, charge);
    audit(db, user, "charge.created", "ledger_entries", patientId, {
      amountCents,
      concept,
    });
  });

  if (alreadyCharged) {
    errorRedirect(
      patientRedirect(patientId, ""),
      "Esa cita ya tiene un cargo registrado.",
    );
  }

  revalidatePath(`/pacientes/${patientId}`);
  revalidatePath("/dashboard");
  redirect(patientRedirect(patientId, "saved=cargo"));
}

export async function registerPaymentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const patientId = String(formData.get("patientId") ?? "");
  const amountCents = parseMoneyToCents(formData.get("amount"));
  const method = String(formData.get("method") ?? "cash") as PaymentMethod;
  const mode = String(formData.get("mode") ?? "auto");
  const reference = String(formData.get("reference") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (!amountCents || amountCents <= 0) {
    errorRedirect(patientRedirect(patientId, ""), "Monto inválido.");
  }
  if (!METHODS.includes(method)) {
    errorRedirect(patientRedirect(patientId, ""), "Método de pago inválido.");
  }

  let cajaError = "";
  await mutateDb((db) => {
    const session = db.cashSessions.find(
      (candidate) =>
        candidate.clinicId === user.clinicId && candidate.status === "open",
    );
    if (!session) {
      cajaError = "Abre la caja del día antes de registrar pagos.";
      return;
    }

    const patient = db.patients.find(
      (candidate) =>
        candidate.id === patientId && candidate.clinicId === user.clinicId,
    );
    if (!patient) return;

    const payment: LedgerEntry = {
      id: newId(),
      clinicId: user.clinicId,
      patientId,
      appointmentId: String(formData.get("appointmentId") ?? "") || null,
      kind: "payment",
      amountCents: -amountCents,
      currency: "MXN",
      concept:
        mode === "advance" ? "Anticipo / saldo a favor" : "Pago de paciente",
      method,
      reference,
      relatedEntryId: null,
      cashSessionId: session.id,
      createdBy: user.id,
      createdAt: nowISO(),
      voidedAt: null,
      voidReason: "",
      note,
    };
    db.ledgerEntries.push(payment);

    if (mode !== "advance") {
      const patientEntries = db.ledgerEntries.filter(
        (entry) => entry.patientId === patientId,
      );
      const patientAllocations = db.paymentAllocations.filter((allocation) =>
        patientEntries.some(
          (entry) => entry.id === allocation.paymentEntryId,
        ),
      );
      const { allocations } = autoAllocate(
        amountCents,
        openCharges(patientEntries, patientAllocations),
      );
      for (const allocation of allocations) {
        const row: PaymentAllocation = {
          id: newId(),
          clinicId: user.clinicId,
          paymentEntryId: payment.id,
          chargeEntryId: allocation.chargeEntryId,
          amountCents: allocation.amountCents,
          createdAt: payment.createdAt,
          voidedAt: null,
        };
        db.paymentAllocations.push(row);
      }
    }

    audit(db, user, "payment.created", "ledger_entries", payment.id, {
      amountCents,
      method,
      mode,
    });
  });

  if (cajaError) {
    errorRedirect(patientRedirect(patientId, ""), cajaError);
  }

  revalidatePath(`/pacientes/${patientId}`);
  revalidatePath("/dashboard");
  revalidatePath("/caja");
  redirect(patientRedirect(patientId, "saved=pago"));
}

export async function reverseEntryAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const entryId = String(formData.get("entryId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const patientId = String(formData.get("patientId") ?? "");
  const redirectTo = redirectTarget(
    formData.get("redirectTo"),
    patientRedirect(patientId, ""),
  );

  if (!reason) {
    errorRedirect(redirectTo, "El motivo del reverso es obligatorio.");
  }

  let error = "";
  await mutateDb((db) => {
    const entry = db.ledgerEntries.find(
      (candidate) =>
        candidate.id === entryId && candidate.clinicId === user.clinicId,
    );
    if (!entry) {
      error = "Movimiento no encontrado.";
      return;
    }
    if (entry.kind === "reversal") {
      error = "No se puede revertir un reverso.";
      return;
    }
    if (entry.voidedAt) {
      error = "Ese movimiento ya fue revertido.";
      return;
    }

    let cashSessionId: string | null = null;
    if (entry.method === "cash") {
      const session = db.cashSessions.find(
        (candidate) =>
          candidate.clinicId === user.clinicId && candidate.status === "open",
      );
      if (!session) {
        error = "Abre la caja del día para revertir un movimiento en efectivo.";
        return;
      }
      cashSessionId = session.id;
    }

    const reversal: LedgerEntry = {
      id: newId(),
      clinicId: user.clinicId,
      patientId: entry.patientId,
      appointmentId: entry.appointmentId,
      kind: "reversal",
      amountCents: -entry.amountCents,
      currency: "MXN",
      concept: `Reverso · ${entry.concept}`,
      method: entry.method,
      reference: "",
      relatedEntryId: entry.id,
      cashSessionId,
      createdBy: user.id,
      createdAt: nowISO(),
      voidedAt: null,
      voidReason: "",
      note: reason,
    };
    db.ledgerEntries.push(reversal);
    entry.voidedAt = nowISO();
    entry.voidReason = reason;

    for (const allocation of db.paymentAllocations) {
      if (
        allocation.paymentEntryId === entry.id ||
        allocation.chargeEntryId === entry.id
      ) {
        allocation.voidedAt = nowISO();
      }
    }

    audit(db, user, "entry.reversed", "ledger_entries", entry.id, {
      reason,
      reversalId: reversal.id,
    });
  });

  if (error) {
    errorRedirect(redirectTo, error);
  }

  revalidatePath(`/pacientes/${patientId}`);
  revalidatePath("/dashboard");
  revalidatePath("/caja");
  redirect(redirectTo);
}

export async function openCashAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const amountCents = parseMoneyToCents(formData.get("amount")) ?? 0;
  if (amountCents < 0) {
    errorRedirect("/caja", "El monto inicial no puede ser negativo.");
  }

  let alreadyOpen = false;
  await mutateDb((db) => {
    const openSession = db.cashSessions.some(
      (session) =>
        session.clinicId === user.clinicId && session.status === "open",
    );
    if (openSession) {
      alreadyOpen = true;
      return;
    }
    const session: CashSession = {
      id: newId(),
      clinicId: user.clinicId,
      openedBy: user.id,
      openedAt: nowISO(),
      openingAmountCents: amountCents,
      closedBy: null,
      closedAt: null,
      countedAmountCents: null,
      expectedAmountCents: null,
      differenceCents: null,
      status: "open",
      note: "",
    };
    db.cashSessions.push(session);
    audit(db, user, "cash.opened", "cash_sessions", session.id, {
      amountCents,
    });
  });

  if (alreadyOpen) {
    errorRedirect("/caja", "La caja del día ya está abierta.");
  }

  revalidatePath("/caja");
  revalidatePath("/dashboard");
  redirect("/caja?saved=apertura");
}

export async function closeCashAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const countedCents = parseMoneyToCents(formData.get("counted"));
  const note = String(formData.get("note") ?? "").trim();
  if (countedCents === null || countedCents < 0) {
    errorRedirect("/caja", "Escribe el monto contado.");
  }

  let error = "";
  await mutateDb((db) => {
    const session = db.cashSessions.find(
      (candidate) =>
        candidate.clinicId === user.clinicId && candidate.status === "open",
    );
    if (!session) {
      error = "No hay una caja abierta.";
      return;
    }
    const entries = db.ledgerEntries.filter(
      (entry) => entry.cashSessionId === session.id,
    );
    const expected = cashExpectedCents(session, entries);
    session.expectedAmountCents = expected;
    session.countedAmountCents = countedCents;
    session.differenceCents = countedCents - expected;
    session.closedAt = nowISO();
    session.closedBy = user.id;
    session.status = "closed";
    session.note = note;
    audit(db, user, "cash.closed", "cash_sessions", session.id, {
      expected,
      counted: countedCents,
      difference: countedCents - expected,
    });
  });

  if (error) {
    errorRedirect("/caja", error);
  }

  revalidatePath("/caja");
  revalidatePath("/dashboard");
  redirect("/caja?saved=cierre");
}


