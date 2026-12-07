// Responses shaped like the API contract of S2-06 (orders and products modules).
export const API_URL = "http://localhost:3001";
export const ORDERS_URL = `${API_URL}/api/v1/orders`;
export const PRODUCTS_URL = `${API_URL}/api/v1/products`;
export const ORDER_ID = "6f1c2b9e-0d4a-4c7e-9f3b-2a8d5e7c1b40";

export function orderUrl(id = ORDER_ID) {
  return `${ORDERS_URL}/${id}`;
}

export function itemUrl(productCode: string, id = ORDER_ID) {
  return `${orderUrl(id)}/items/${productCode}`;
}

export const cabo = {
  code: "P0012",
  description: "Cabo flexível 2,5 mm²",
  unit: "rolo 100 m",
  listPriceCents: 28_990,
};

export const disjuntor = {
  code: "P0044",
  description: "Disjuntor bipolar 32 A",
  unit: "un",
  listPriceCents: 4_590,
};

export const caboLine = {
  productCode: "P0012",
  description: "Cabo flexível 2,5 mm²",
  unit: "rolo 100 m",
  unitPriceCents: 28_990,
  quantity: 20,
  subtotalCents: 579_800,
};

export const emptyDraft = {
  id: ORDER_ID,
  status: "DRAFT",
  contentVersion: 1,
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    status: "ATIVO",
  },
  items: [] as (typeof caboLine)[],
  totalCents: 0,
  availableCents: 2_200_000,
};

export type OrderFixture = typeof emptyDraft;

export function orderWith(overrides: Partial<OrderFixture> = {}): OrderFixture {
  return { ...emptyDraft, ...overrides };
}

export const draftWithCabo = orderWith({
  contentVersion: 2,
  items: [caboLine],
  totalCents: 579_800,
});

// A problem response of the API, with its machine-readable code.
export function problem(status: number, code: string) {
  return {
    type: "about:blank",
    title: "Problem",
    status,
    detail: "Detail in English.",
    code,
  };
}
