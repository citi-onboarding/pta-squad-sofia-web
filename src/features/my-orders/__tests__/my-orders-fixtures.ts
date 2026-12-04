// Responses shaped like the API contract of S2-09 (add-my-orders-and-invoicing).
export const API_URL = "http://localhost:3001";
export const ORDERS_URL = `${API_URL}/api/v1/orders`;

export const SENT_ID = "0b6c3a52-7f0e-4d8a-9c1e-5a2b3c4d5e61";
export const DRAFT_ID = "1c7d4b63-8a1f-4e9b-8d2f-6b3c4d5e6f72";

export const sentToMaracatu = {
  id: SENT_ID,
  customer: { code: "C0001", legalName: "Construtora Maracatu Ltda" },
  // 09:10 in Recife.
  createdAt: "2026-12-01T12:10:00.000Z",
  totalCents: 1_800_000,
  status: "SENT_TO_ERP",
  erpOrderNumber: 70_412,
};

export const draftForSurubim = {
  id: DRAFT_ID,
  customer: { code: "C0002", legalName: "Comercial Surubim Ltda" },
  createdAt: "2026-12-01T13:00:00.000Z",
  totalCents: 430_000,
  status: "DRAFT",
  erpOrderNumber: null,
};

export function orderPage(
  items: unknown[],
  { page = 1, total = items.length }: { page?: number; total?: number } = {},
) {
  return { items, page, pageSize: 20, total };
}
