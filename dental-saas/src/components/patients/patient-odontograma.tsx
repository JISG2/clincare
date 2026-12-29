"use client";

import { useMemo, useState } from "react";
import { Check, History, Lock, Plus, Stethoscope } from "lucide-react";
import type {
  OdontogramCondition,
  OdontogramEvent,
  OdontogramStage,
  Patient,
  SessionUser,
  User,
} from "@/lib/store/types";
import {
  CONDITION_META,
  LOWER_FDI,
  ODONTOGRAM_CONDITIONS,
  STAGE_LABELS,
  UPPER_FDI,
  conditionLabel,
  currentToothStates,
  stageLabel,
} from "@/lib/odontogram";
import { registerOdontogramEventAction } from "@/lib/actions/patients";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { EmptyState } from "@/components/ui/page";
import { ToothSvg } from "./tooth-svg";

const STAGES: readonly OdontogramStage[] = ["observed", "planned", "performed"];

function ToothButton({
  tooth,
  condition,
  stage,
  selected,
  onSelect,
}: {
  tooth: string;
  condition?: OdontogramCondition;
  stage?: OdontogramStage;
  selected: boolean;
  onSelect: () => void;
}) {
  const current = condition ?? "healthy";
  const label = [
    `Diente ${tooth}`,
    condition ? conditionLabel(current) : "Sano",
    stage ? stageLabel(stage) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      className={cn(
        "relative flex min-w-0 flex-col items-center rounded-lg px-0.5 py-1 transition hover:bg-canvas",
        selected && "bg-brand-50/70 ring-2 ring-brand-500 ring-offset-1",
      )}
    >
      <div className="relative w-full">
        <ToothSvg tooth={tooth} condition={current} stage={stage} />
        {stage === "performed" ? (
          <Check className="absolute -right-0.5 top-0 h-3 w-3 rounded-full bg-surface p-0.5 text-brand-600" />
        ) : null}
      </div>
      <span
        className={cn(
          "mt-0.5 text-[10px] font-semibold leading-none",
          selected ? "text-brand-700" : "text-muted",
        )}
      >
        {tooth}
      </span>
    </button>
  );
}

export function PatientOdontogramaTab({
  patient,
  events,
  users,
  user,
}: {
  patient: Patient;
  events: OdontogramEvent[];
  users: User[];
  user: SessionUser;
}) {
  const [selectedTooth, setSelectedTooth] = useState<string>(() => {
    const first = [...events].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )[0];
    return first?.tooth ?? "11";
  });
  const [onlySelected, setOnlySelected] = useState(false);

  const states = useMemo(() => currentToothStates(events), [events]);
  const usersById = useMemo(
    () => new Map(users.map((candidate) => [candidate.id, candidate])),
    [users],
  );
  const current = states.get(selectedTooth);
  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [events],
  );
  const visibleEvents = onlySelected
    ? sortedEvents.filter((event) => event.tooth === selectedTooth)
    : sortedEvents;

  if (user.role !== "admin") {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 p-6 text-sm text-muted">
          <Lock className="h-5 w-5 text-faint" />
          El odontograma es de acceso exclusivo del odontólogo.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-faint" />
            Odontograma · dentición permanente (FDI)
          </CardTitle>
          <p className="mt-1 text-xs text-muted">
            Selecciona una pieza para registrar o consultar su estado. El
            historial nunca se sobrescribe: cada cambio es un evento nuevo.
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto scroll-thin">
            <div className="min-w-[720px] space-y-2">
              <div className="grid grid-cols-2 gap-3 text-[10px] font-semibold uppercase tracking-wide text-faint">
                <span>Superior derecho</span>
                <span className="text-right">Superior izquierdo</span>
              </div>
              <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5">
                {UPPER_FDI.map((tooth) => {
                  const state = states.get(tooth);
                  return (
                    <ToothButton
                      key={tooth}
                      tooth={tooth}
                      condition={state?.condition}
                      stage={state?.stage}
                      selected={selectedTooth === tooth}
                      onSelect={() => setSelectedTooth(tooth)}
                    />
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 text-[10px] font-semibold uppercase tracking-wide text-faint">
                <span>Inferior derecho</span>
                <span className="text-right">Inferior izquierdo</span>
              </div>
              <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5">
                {LOWER_FDI.map((tooth) => {
                  const state = states.get(tooth);
                  return (
                    <ToothButton
                      key={tooth}
                      tooth={tooth}
                      condition={state?.condition}
                      stage={state?.stage}
                      selected={selectedTooth === tooth}
                      onSelect={() => setSelectedTooth(tooth)}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-faint">
              Leyenda
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {ODONTOGRAM_CONDITIONS.map((condition) => (
                <span
                  key={condition}
                  className="inline-flex items-center gap-1.5 text-xs text-ink-soft"
                >
                  <span
                    className={cn(
                      "h-3 w-3 rounded border",
                      CONDITION_META[condition].swatchClass,
                    )}
                  />
                  {CONDITION_META[condition].label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-faint">
              El símbolo dentro de cada pieza indica la condición. Borde
              punteado = planificado · ✓ = realizado · borde normal = observado.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-faint" />
              Registrar evento · Diente {selectedTooth}
            </CardTitle>
            {current ? (
              <Badge tone="blue">
                {conditionLabel(current.condition)} · {stageLabel(current.stage)}
              </Badge>
            ) : (
              <Badge tone="gray">Sano</Badge>
            )}
          </CardHeader>
          <CardContent>
            <form
              key={selectedTooth}
              action={registerOdontogramEventAction}
              className="space-y-3"
            >
              <input type="hidden" name="patientId" value={patient.id} />
              <input type="hidden" name="tooth" value={selectedTooth} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Condición">
                  <Select name="condition" defaultValue="caries">
                    {ODONTOGRAM_CONDITIONS.map((condition) => (
                      <option key={condition} value={condition}>
                        {CONDITION_META[condition].label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Etapa">
                  <Select name="stage" defaultValue="observed">
                    {STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {STAGE_LABELS[stage]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Nota clínica (opcional)">
                <Textarea
                  name="note"
                  rows={2}
                  maxLength={500}
                  placeholder="Hallazgo, tratamiento o motivo de la corrección"
                />
              </Field>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-faint">
                  Para corregir un evento, registra uno nuevo.
                </p>
                <SubmitButton pendingLabel="Guardando…">
                  Guardar evento
                </SubmitButton>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-faint" />
              Historial de eventos
            </CardTitle>
            <button
              type="button"
              onClick={() => setOnlySelected((value) => !value)}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              {onlySelected ? "Ver todos" : `Solo diente ${selectedTooth}`}
            </button>
          </CardHeader>
          <CardContent className="p-0">
            {visibleEvents.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={Stethoscope}
                  title="Sin eventos registrados"
                  description="Los cambios al odontograma aparecerán aquí con fecha y autor."
                />
              </div>
            ) : (
              <ul className="max-h-[420px] divide-y divide-line overflow-y-auto scroll-thin">
                {visibleEvents.map((event) => (
                  <li key={event.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="slate">Diente {event.tooth}</Badge>
                        <span className="text-sm font-medium text-ink">
                          {conditionLabel(event.condition)}
                        </span>
                        <span className="text-[11px] text-faint">
                          {stageLabel(event.stage)}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-faint">
                        {formatDateTime(event.createdAt)}
                      </span>
                    </div>
                    {event.note ? (
                      <p className="mt-1 text-xs text-ink-soft">{event.note}</p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-faint">
                      {usersById.get(event.authorId)?.fullName ?? "Odontólogo"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
