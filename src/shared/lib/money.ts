const reais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Money travels as integer cents (RN-13); only the screen shows reais.
export function formatCents(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new RangeError("Money must be a whole number of cents.");
  }

  return reais.format(cents / 100);
}
