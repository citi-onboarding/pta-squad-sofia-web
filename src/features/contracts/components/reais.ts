// The minimum volume in reais, as the sales manager types it, to integer
// cents (RN-13), and back. The contracts table keeps a PostgreSQL integer.
const MAX_CENTS = 2_147_483_647;
// "1.234,56", "1234,5", "15000": thousands with dots, decimals with a comma.
const REAIS = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

export type ParsedReais =
  { kind: "empty" } | { kind: "cents"; cents: number } | { kind: "invalid" };

export function parseReais(text: string): ParsedReais {
  const trimmed = text.replace(/^\s*R\$\s*/, "").trim();
  if (trimmed === "") return { kind: "empty" };
  const match = REAIS.exec(trimmed);
  if (!match) return { kind: "invalid" };
  const whole = Number(match[1]!.replaceAll(".", ""));
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = whole * 100 + fraction;
  return cents > MAX_CENTS ? { kind: "invalid" } : { kind: "cents", cents };
}

export function centsToReais(cents: number): string {
  const whole = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${whole},${String(cents % 100).padStart(2, "0")}`;
}
