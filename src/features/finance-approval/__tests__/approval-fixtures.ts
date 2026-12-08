// Answers of the API change add-finance-approval, as the web reads them.
export const API_URL = "http://localhost:3001";
export const ORDER_ID = "5b0f3c1e-7a2d-4c8e-9f61-2d4b8a7c9e10";
export const OTHER_ID = "8c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f";
export const SELLER_ID = "3f2e1d0c-9b8a-4766-8554-4332a1b0c9d8";

// What `approve` answers: the S2-07 send result, as the API sends it.
export function sendResult(overrides: object = {}) {
  return {
    orderId: ORDER_ID,
    status: "SENT_TO_ERP",
    erpOrderNumber: 70415,
    erpTotalCents: 2_350_000,
    credit: null,
    reason: null,
    message: null,
    ...overrides,
  };
}

export function queueEntry(overrides: object = {}) {
  return {
    orderId: ORDER_ID,
    customer: { code: "C-1042", legalName: "Construtora Maracatu Ltda" },
    seller: { id: SELLER_ID, name: "Patrícia Lima" },
    totalCents: 2_350_000,
    availableCreditCents: 2_200_000,
    excessCents: 150_000,
    justification:
      "Cliente pagou o título 4471 hoje, comprovante no e-mail do financeiro",
    decisionDueAt: "2025-12-10T02:59:59.000Z",
    overdue: false,
    returnReason: null,
    ...overrides,
  };
}

export function problem(status: number, detail = "x") {
  return { type: "about:blank", title: "x", status, detail };
}
