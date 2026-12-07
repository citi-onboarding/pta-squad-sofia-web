const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// 1820000 cents -> "R$ 18.200,00". Money is kept in whole cents (RN-13).
export function formatCents(cents: number): string {
  return money.format(cents / 100);
}
