import { describe, expect, it } from "vitest";
import type { OdontogramEvent } from "@/lib/store/types";
import { currentToothStates, PERMANENT_FDI } from "./odontogram";

let counter = 0;

function event(overrides: Partial<OdontogramEvent> = {}): OdontogramEvent {
  counter += 1;
  return {
    id: overrides.id ?? `event-${counter}`,
    clinicId: "clinic-1",
    patientId: "patient-1",
    tooth: "16",
    condition: "caries",
    stage: "observed",
    note: "",
    authorId: "admin-1",
    createdAt: `2026-01-0${Math.min(counter, 9)}T10:00:00.000Z`,
    ...overrides,
  };
}

describe("odontograma FDI", () => {
  it("cubre las 32 piezas permanentes sin repetir", () => {
    expect(PERMANENT_FDI).toHaveLength(32);
    expect(new Set(PERMANENT_FDI).size).toBe(32);
    expect(PERMANENT_FDI[0]).toBe("18");
    expect(PERMANENT_FDI[15]).toBe("28");
    expect(PERMANENT_FDI[16]).toBe("48");
    expect(PERMANENT_FDI[31]).toBe("38");
  });

  it("el estado de cada diente es el último evento (append-only)", () => {
    const events = [
      event({ tooth: "16", condition: "caries", stage: "observed" }),
      event({ tooth: "16", condition: "restoration", stage: "performed" }),
      event({ tooth: "21", condition: "crown", stage: "planned" }),
    ];
    const states = currentToothStates(events);

    expect(states.get("16")?.condition).toBe("restoration");
    expect(states.get("16")?.stage).toBe("performed");
    expect(states.get("21")?.condition).toBe("crown");
    expect(states.get("11")).toBeUndefined();
  });

  it("permite corregir un diente a sano con un evento nuevo", () => {
    const states = currentToothStates([
      event({ tooth: "36", condition: "caries", stage: "observed" }),
      event({ tooth: "36", condition: "healthy", stage: "performed", note: "Corrección" }),
    ]);

    expect(states.get("36")?.condition).toBe("healthy");
    expect(states.get("36")?.event.note).toBe("Corrección");
  });

  it("desempata eventos del mismo instante por id", () => {
    const states = currentToothStates([
      event({ id: "a", createdAt: "2026-01-01T10:00:00.000Z", condition: "caries" }),
      event({ id: "b", createdAt: "2026-01-01T10:00:00.000Z", condition: "sealant" }),
    ]);

    expect(states.get("16")?.condition).toBe("sealant");
  });
});
