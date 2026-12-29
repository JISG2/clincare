import { differenceInYears, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const TZ = "America/Mexico_City";

/** Fecha local de hoy en la zona del consultorio: yyyy-MM-dd */
export function todayInTz(): string {
  return formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
}

export function currentTimeInTz(): string {
  return formatInTimeZone(new Date(), TZ, "HH:mm");
}

/** Suma días a una fecha yyyy-MM-dd sin cruces de zona horaria. */
export function addDaysToDateStr(dateStr: string, days: number): string {
  const base = parseISO(`${dateStr}T00:00:00Z`).getTime();
  return new Date(base + days * 86_400_000).toISOString().slice(0, 10);
}

/** Convierte fecha + hora local del consultorio a ISO UTC. */
export function localDateTimeToISO(dateStr: string, timeStr: string): string {
  return fromZonedTime(`${dateStr}T${timeStr}:00`, TZ).toISOString();
}

export function formatTime(iso: string): string {
  return formatInTimeZone(iso, TZ, "HH:mm");
}

export function formatDate(iso: string): string {
  return formatInTimeZone(iso, TZ, "d 'de' MMM yyyy", { locale: es });
}

export function formatDateTime(iso: string): string {
  return formatInTimeZone(iso, TZ, "d MMM yyyy · HH:mm", { locale: es });
}

export function formatShortDate(iso: string): string {
  return formatInTimeZone(iso, TZ, "d MMM", { locale: es });
}

/** Etiqueta larga de una fecha yyyy-MM-dd. */
export function formatDateStr(dateStr: string): string {
  return format(parseISO(`${dateStr}T12:00:00Z`), "EEEE d 'de' MMMM", {
    locale: es,
  });
}

export function formatShortDateStr(dateStr: string): string {
  return format(parseISO(`${dateStr}T12:00:00Z`), "EEE d MMM", { locale: es });
}

export function weekdayShort(dateStr: string): string {
  return format(parseISO(`${dateStr}T12:00:00Z`), "EEE", { locale: es });
}

export function dayNumber(dateStr: string): string {
  return format(parseISO(`${dateStr}T12:00:00Z`), "d");
}

/** ¿El instante ISO cae en el día local indicado? */
export function isInLocalDay(iso: string, dateStr: string): boolean {
  return formatInTimeZone(iso, TZ, "yyyy-MM-dd") === dateStr;
}

export function dateStrOf(iso: string): string {
  return formatInTimeZone(iso, TZ, "yyyy-MM-dd");
}

export function monthKeyOf(iso: string): string {
  return formatInTimeZone(iso, TZ, "yyyy-MM");
}

export function ageFromBirthDate(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  try {
    return differenceInYears(new Date(), parseISO(birthDate));
  } catch {
    return null;
  }
}

export function minutesSinceMidnight(iso: string): number {
  const [h, m] = formatTime(iso).split(":").map(Number);
  return h * 60 + m;
}

export function humanDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
