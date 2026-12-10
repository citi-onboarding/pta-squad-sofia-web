// The load stores its reasons and rules in English (S2-04). What is not here is
// shown as received. The reasons are grouped by the API file that writes them,
// in src/modules/historical-load.
const REASONS = new Map([
  // Clients file (rules/registry.ts)
  ["Blank row", "Linha em branco"],
  ["TOTAL row", "Linha de total"],
  ["Invalid CNPJ", "CNPJ inválido"],
  [
    "Repeated code without a unique latest record",
    "Código repetido sem um cadastro mais recente",
  ],
  ["Older record of a repeated code", "Cadastro antigo de um código repetido"],
  [
    "Uncoded duplicate of a coded CNPJ",
    "Repetido sem código de um CNPJ com código",
  ],
  [
    "Prospect without ERP code or CNPJ",
    "Prospect sem código do ERP e sem CNPJ",
  ],
  ["Missing ERP code", "Sem código do ERP"],
  // Clients and orders
  ["Client missing from the ERP", "Cliente não existe no ERP"],
  // Orders file (rules/orders.ts)
  ["Unknown status", "Situação desconhecida"],
  ["Canceled order, out of sales", "Pedido cancelado, fora das vendas"],
  ["Invalid order number", "Número de pedido inválido"],
  ["Invalid quantity", "Quantidade inválida"],
  [
    "Quantity unit differs from the unit column",
    "Unidade da quantidade difere da coluna de unidade",
  ],
  ["Fractional quantity", "Quantidade fracionada"],
  ["Quantity not above zero", "Quantidade não é maior que zero"],
  ["Product not linked", "Produto sem correspondência no catálogo"],
  ["Client not linked", "Cliente não identificado"],
  ["Exact duplicate line", "Linha repetida"],
  ["Normalized duplicate line", "Linha repetida depois de padronizada"],
  ["Client code normalized", "Código do cliente padronizado"],
  [
    "Client linked by exact legal name",
    "Cliente identificado pela razão social",
  ],
  [
    "Client linked by another line of the order",
    "Cliente identificado por outra linha do pedido",
  ],
  [
    "Client linked by the order's titles",
    "Cliente identificado pelos títulos do pedido",
  ],
  [
    "Product filled by a unique description",
    "Produto identificado pela descrição",
  ],
  ["Order total differs from its titles", "Total do pedido difere dos títulos"],
  [
    "Quantity divided by 100 to close the order",
    "Quantidade dividida por 100 para fechar o pedido",
  ],
  // Orders and titles
  ["Invalid date", "Data inválida"],
  ["Ambiguous amount", "Valor ambíguo"],
  // Titles file (rules/titles.ts)
  ["Invalid title number", "Número de título inválido"],
  ["Invalid installment", "Parcela inválida"],
  ["Due date before issue date", "Vencimento anterior à emissão"],
  ["Negative amount outside a reversal", "Valor negativo fora de um estorno"],
  ["Title client not linked", "Cliente do título não identificado"],
  ["Title client not in the ERP", "Cliente do título não existe no ERP"],
  ["Client taken from the order", "Cliente tirado do pedido"],
  [
    "Status set to paid by the payment date",
    "Marcado como pago pela data de pagamento",
  ],
  ["Exact copy of a title", "Título repetido"],
  ["The ERP is the source", "Já está no ERP: vale o ERP"],
  [
    "October title missing from the ERP",
    "Título de outubro que não está no ERP",
  ],
  ["Reversal without a matching payment", "Estorno sem o pagamento de origem"],
  [
    "Conflicting amount resolved by the order",
    "Valor em conflito, decidido pelo pedido",
  ],
  [
    "Conflicting amounts without one closing value",
    "Valores em conflito sem um que feche o pedido",
  ],
]);

const RULES = new Map([
  ["P01_OLD_TITLES_SOURCE", "Títulos antes de 01/10/2026 vêm da planilha"],
  ["PAYMENT_STATUS_RULE", "Situação definida pela data de pagamento"],
  ["REVERSAL_RULE", "Pagamento e estorno viram um título estornado"],
  ["DUPLICATE_TITLE_RULE", "Títulos repetidos"],
  ["ERP_MATCH_SOURCE", "Título que o ERP já tem: vale o ERP"],
]);

// A row can carry several reasons joined by ";".
export function reasonLabel(reason: string | null): string {
  if (!reason) return "Sem motivo registrado";
  return reason
    .split("; ")
    .map((part) => REASONS.get(part) ?? part)
    .join("; ");
}

export const ruleLabel = (rule: string) => RULES.get(rule) ?? rule;

const RULE_ORDER = [...RULES.keys()];

// The database does not keep the order of the stored object.
export function ruleOrder(rule: string) {
  const position = RULE_ORDER.indexOf(rule);
  return position === -1 ? RULE_ORDER.length : position;
}
