export function formatMXN(cents: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** Monto compacto sin decimales cuando aplica (para tarjetas de resumen). */
export function formatMXNCompact(cents: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function centsToInput(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Acepta "1,200.50", "$1200", "1200.5". Devuelve centavos o null. */
export function parseMoneyToCents(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[^\d.,-]/g, "").replace(/,/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return Math.round(num * 100);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s\-().]/g, "");
}

export function waPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `52${digits}`;
  return digits;
}

export function relativeDayLabel(dateStr: string, today: string): string {
  if (dateStr === today) return "Hoy";
  return "";
}
