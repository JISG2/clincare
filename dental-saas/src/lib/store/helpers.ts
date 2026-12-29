import { randomUUID } from "node:crypto";
import type { DemoDb, SessionUser } from "./types";

export function newId(): string {
  return randomUUID();
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function fullName(patient: {
  firstName: string;
  lastName: string;
}): string {
  return `${patient.firstName} ${patient.lastName}`.trim();
}

export function audit(
  db: DemoDb,
  actor: SessionUser,
  action: string,
  entity: string,
  entityId: string,
  data: Record<string, unknown> = {},
): void {
  db.auditEvents.push({
    id: randomUUID(),
    clinicId: actor.clinicId,
    actorId: actor.id,
    action,
    entity,
    entityId,
    data,
    createdAt: nowISO(),
  });
}

export function redirectTarget(
  value: FormDataEntryValue | null,
  fallback: string,
): string {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return fallback;
}
