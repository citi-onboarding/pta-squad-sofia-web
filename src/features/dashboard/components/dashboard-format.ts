import { formatCalendarDate } from "@/shared/lib/datetime";
import { formatCents } from "@/shared/lib/money";

const percent = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Reais with a sign: "+R$ 500,00" or "-R$ 500,00".
export function formatSignedCents(cents: number): string {
  const sign = cents > 0 ? "+" : cents < 0 ? "-" : "";
  return `${sign}${formatCents(Math.abs(cents))}`;
}

// One decimal with a sign; "—" when there is no previous week to compare.
export function formatChangePercent(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${percent.format(Math.abs(value))}%`;
}

export function formatWeek({ start, end }: { start: string; end: string }) {
  return `${formatCalendarDate(start)} a ${formatCalendarDate(end)}`;
}

export function daysLabel(days: number) {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

// The seller as the screens show it, also when no user has the ERP code.
export function sellerLabel(code: string, name: string | null) {
  return name ?? `${code} (sem cadastro)`;
}

// Seven days before or after a YYYY-MM-DD date, free of time zones.
export function shiftDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}
