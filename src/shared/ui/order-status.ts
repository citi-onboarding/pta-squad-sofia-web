export type StatusTone =
  "neutral" | "info" | "ok" | "attention" | "error" | "closed";

export type OrderStatusDisplay = {
  label: string;
  tone: StatusTone;
};

export const ORDER_STATUSES = {
  DRAFT: { label: "Rascunho", tone: "neutral" },
  SENDING: { label: "Enviando", tone: "info" },
  SENT_TO_ERP: { label: "Enviado ao ERP", tone: "info" },
  INVOICED: { label: "Faturado", tone: "ok" },
  SEND_ERROR: { label: "Erro de envio", tone: "error" },
  REJECTED_BY_ERP: { label: "Recusado pelo ERP", tone: "error" },
  CREDIT_BLOCKED: { label: "Bloqueado por crédito", tone: "attention" },
  AWAITING_FINANCE: { label: "Aguardando financeiro", tone: "attention" },
  APPROVED: { label: "Aprovado", tone: "info" },
  REFUSED: { label: "Recusado pelo financeiro", tone: "error" },
  CANCELLED: { label: "Cancelado", tone: "closed" },
} as const satisfies Record<string, OrderStatusDisplay>;

export type OrderStatus = keyof typeof ORDER_STATUSES;

export function findOrderStatus(
  status: string,
): OrderStatusDisplay | undefined {
  return Object.hasOwn(ORDER_STATUSES, status)
    ? ORDER_STATUSES[status as OrderStatus]
    : undefined;
}
