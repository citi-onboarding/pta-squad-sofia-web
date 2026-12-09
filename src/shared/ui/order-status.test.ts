import { describe, expect, it } from "vitest";

import { findOrderStatus, ORDER_STATUSES } from "./order-status";

describe("order status", () => {
  it.each([
    ["DRAFT", "Rascunho", "neutral"],
    ["SENDING", "Enviando", "info"],
    ["SENT_TO_ERP", "Enviado ao ERP", "info"],
    ["INVOICED", "Faturado", "ok"],
    ["SEND_ERROR", "Erro de envio", "error"],
    ["REJECTED_BY_ERP", "Recusado pelo ERP", "error"],
    ["CREDIT_BLOCKED", "Bloqueado por crédito", "attention"],
    ["AWAITING_FINANCE", "Aguardando financeiro", "attention"],
    ["APPROVED", "Aprovado", "info"],
    ["REFUSED", "Recusado pelo financeiro", "error"],
    ["CANCELLED", "Cancelado", "closed"],
  ])("names %s as %s in the %s tone", (status, label, tone) => {
    expect(findOrderStatus(status)).toEqual({ label, tone });
  });

  it("has exactly 11 statuses", () => {
    expect(Object.keys(ORDER_STATUSES)).toHaveLength(11);
  });

  it.each(["ON_HOLD", "draft", "", "toString", "constructor", "__proto__"])(
    'does not know the status "%s"',
    (status) => {
      expect(findOrderStatus("DRAFT")).toBeDefined();
      expect(findOrderStatus(status)).toBeUndefined();
    },
  );
});
