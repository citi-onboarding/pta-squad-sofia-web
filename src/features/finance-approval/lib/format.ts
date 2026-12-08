import { parseAbsolute } from "@/shared/lib/datetime";

// Deadlines and validity are shown in Recife, where the company works.
const TIME_ZONE = "America/Recife";

const reais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const day = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
});
const time = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

// 2350000 cents -> "R$ 23.500,00". Money travels as whole cents (RN-13).
export function formatCents(cents: number): string {
  return reais.format(cents / 100);
}

// "09/12"
export function formatDay(iso: string): string {
  return day.format(parseAbsolute(iso));
}

// "05/12, 16:00"
export function formatDayTime(iso: string): string {
  const at = parseAbsolute(iso);
  return `${day.format(at)}, ${time.format(at)}`;
}

export const MIN_TEXT = 10;
export const MAX_TEXT = 500;

// Justifications and reasons: 10 to 500 characters, like the API.
export function checkText(text: string): string | undefined {
  const length = text.trim().length;
  if (length < MIN_TEXT) return `Escreva pelo menos ${MIN_TEXT} caracteres.`;
  if (length > MAX_TEXT) return `Escreva no máximo ${MAX_TEXT} caracteres.`;
  return undefined;
}
