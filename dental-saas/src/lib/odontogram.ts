import type {
  OdontogramCondition,
  OdontogramEvent,
  OdontogramStage,
} from "@/lib/store/types";

/**
 * Numeración FDI de dentición permanente en orden de lectura frente al paciente.
 * Cuadrante 1: superior derecho, 2: superior izquierdo,
 * 3: inferior izquierdo, 4: inferior derecho.
 */
export const UPPER_FDI = [
  "18", "17", "16", "15", "14", "13", "12", "11",
  "21", "22", "23", "24", "25", "26", "27", "28",
] as const;

export const LOWER_FDI = [
  "48", "47", "46", "45", "44", "43", "42", "41",
  "31", "32", "33", "34", "35", "36", "37", "38",
] as const;

export const PERMANENT_FDI: readonly string[] = [...UPPER_FDI, ...LOWER_FDI];

export const ODONTOGRAM_CONDITIONS: readonly OdontogramCondition[] = [
  "healthy",
  "caries",
  "restoration",
  "missing",
  "endodontics",
  "crown",
  "implant",
  "extraction_indicated",
  "sealant",
  "other",
];

export interface ConditionMeta {
  label: string;
  short: string;
  /** Clases para la muestra de color de la leyenda. */
  swatchClass: string;
  /** Clases de relleno y contorno para la silueta SVG. */
  svgClass: string;
  /** Clases para el símbolo de condición dentro de la silueta. */
  markClass: string;
}

export const CONDITION_META: Record<OdontogramCondition, ConditionMeta> = {
  healthy: {
    label: "Sano",
    short: "Sano",
    swatchClass: "border-line-strong bg-surface",
    svgClass: "fill-surface stroke-slate-400",
    markClass: "stroke-slate-400 fill-slate-400",
  },
  caries: {
    label: "Caries",
    short: "Caries",
    swatchClass: "border-rose-300 bg-rose-100",
    svgClass: "fill-rose-100 stroke-rose-500",
    markClass: "fill-rose-600 stroke-rose-600",
  },
  restoration: {
    label: "Restauración",
    short: "Resina",
    swatchClass: "border-amber-300 bg-amber-100",
    svgClass: "fill-amber-100 stroke-amber-500",
    markClass: "fill-amber-600 stroke-amber-600",
  },
  missing: {
    label: "Ausente",
    short: "Ausente",
    swatchClass: "border-line-strong bg-elevated",
    svgClass: "fill-subtle stroke-slate-400",
    markClass: "stroke-slate-400",
  },
  endodontics: {
    label: "Endodoncia",
    short: "Endo",
    swatchClass: "border-violet-300 bg-violet-100",
    svgClass: "fill-violet-100 stroke-violet-500",
    markClass: "stroke-violet-600 fill-violet-600",
  },
  crown: {
    label: "Corona",
    short: "Corona",
    swatchClass: "border-blue-300 bg-blue-100",
    svgClass: "fill-blue-100 stroke-blue-500",
    markClass: "stroke-blue-600",
  },
  implant: {
    label: "Implante",
    short: "Implante",
    swatchClass: "border-teal-300 bg-teal-100",
    svgClass: "fill-teal-100 stroke-teal-500",
    markClass: "stroke-teal-600",
  },
  extraction_indicated: {
    label: "Extracción indicada",
    short: "Extr.",
    swatchClass: "border-red-400 bg-red-100",
    svgClass: "fill-red-100 stroke-red-500",
    markClass: "stroke-red-600",
  },
  sealant: {
    label: "Sellador",
    short: "Sellador",
    swatchClass: "border-emerald-300 bg-emerald-100",
    svgClass: "fill-emerald-100 stroke-emerald-500",
    markClass: "stroke-emerald-600",
  },
  other: {
    label: "Otro",
    short: "Otro",
    swatchClass: "border-line-strong bg-subtle",
    svgClass: "fill-subtle stroke-slate-400",
    markClass: "fill-slate-500 stroke-slate-500",
  },
};

export const STAGE_LABELS: Record<OdontogramStage, string> = {
  observed: "Observado",
  planned: "Planificado",
  performed: "Realizado",
};

export interface ToothState {
  condition: OdontogramCondition;
  stage: OdontogramStage;
  event: OdontogramEvent;
}

/**
 * Estado actual por pieza: el último evento registrado (append-only).
 * Si dos eventos comparten el mismo instante, gana el de mayor id.
 */
export function currentToothStates(
  events: OdontogramEvent[],
): Map<string, ToothState> {
  const ordered = [...events].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
  const states = new Map<string, ToothState>();
  for (const event of ordered) {
    states.set(event.tooth, {
      condition: event.condition,
      stage: event.stage,
      event,
    });
  }
  return states;
}

export function conditionLabel(condition: OdontogramCondition): string {
  return CONDITION_META[condition]?.label ?? "Otro";
}

export function stageLabel(stage: OdontogramStage): string {
  return STAGE_LABELS[stage] ?? "Observado";
}
