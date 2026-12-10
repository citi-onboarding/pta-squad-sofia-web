export const API_URL = "http://localhost:3001";
export const proposalUrl = `${API_URL}/api/v1/order-proposals/d-1`;
export const extractionUrl = `${proposalUrl}/extraction`;
export const confirmUrl = `${proposalUrl}/confirm`;

const product = (
  code: string,
  description: string,
  unit: string,
  priceCents: number,
) => ({
  code,
  description,
  unit,
  priceCents,
  active: true,
});

export function line(overrides: object = {}) {
  return {
    sourceLines: [0],
    texts: ["50 interruptor simples"],
    excerpts: ["50 interruptor simples"],
    product: product("P00049", "Interruptor simples 10A", "UN", 850),
    quantity: 50,
    unit: "UN",
    review: null,
    sumToConfirm: false,
    alerts: [],
    ...overrides,
  };
}

export const rollLine = line({
  sourceLines: [1],
  texts: ["150 m cabo flexível 2,5mm"],
  excerpts: ["150 m cabo flexível 2,5mm"],
  product: product("P00003", "Cabo flexível 750V 2,5mm rolo 100m", "RL", 18900),
  quantity: null,
  unit: "M",
  review: "ROLL_NOT_CLOSED",
});

export function proposal(overrides: object = {}) {
  return {
    documentId: "d-1",
    status: "READY",
    document: {
      originalName: "pedido.pdf",
      uploadedAt: "2026-12-09T10:00:00.000Z",
      uploadedBy: { name: "Juliana", role: "SELLER" },
    },
    customer: {
      code: "C0018",
      name: "Mercado Palmares",
      status: "ATIVO",
      outsidePortfolio: false,
    },
    lines: [line()],
    alerts: [],
    observations: [],
    totalCents: 42_500,
    orderId: null,
    ...overrides,
  };
}
