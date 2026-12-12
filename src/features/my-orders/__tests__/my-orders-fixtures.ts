// Responses shaped like the API contract of S2-09 (add-my-orders-and-invoicing).
export const API_URL = "http://localhost:3001";
export const ORDERS_URL = `${API_URL}/api/v1/orders`;

export const SENT_ID = "0b6c3a52-7f0e-4d8a-9c1e-5a2b3c4d5e61";
export const DRAFT_ID = "1c7d4b63-8a1f-4e9b-8d2f-6b3c4d5e6f72";
export const OTHER_ID = "2d8e5c74-9b2a-4fa0-8e3a-7c4d5e6f7a83";

// S3-15: every order carries its owner. Fictional people.
export const PATRICIA_ID = "3e9f6d85-0c3b-4ab1-9f4b-8d5e6f7a8b94";
export const RUI_ID = "4fa07e96-1d4c-4bc2-8a5c-9e6f7a8b9ca5";
export const patricia = { id: PATRICIA_ID, name: "Patrícia Lima" };
export const rui = { id: RUI_ID, name: "Rui Barros" };
export const MANAGER_ID = "5ab18fa7-2e5d-4cd3-9b6d-af7a8b9cadb6";
export const FINANCE_ID = "6bc29ab8-3f6e-4de4-8c7e-b08b9cadbec7";

export const asPatricia = { userId: PATRICIA_ID, role: "SELLER" };
export const asManager = { userId: MANAGER_ID, role: "SALES_MANAGER" };
export const asFinance = { userId: FINANCE_ID, role: "FINANCE" };

export const sentToMaracatu = {
  id: SENT_ID,
  customer: { code: "C0001", legalName: "Construtora Maracatu Ltda" },
  // 09:10 in Recife.
  createdAt: "2026-12-01T12:10:00.000Z",
  totalCents: 1_800_000,
  status: "SENT_TO_ERP",
  erpOrderNumber: 70_412,
  seller: patricia,
};

export const draftForSurubim = {
  id: DRAFT_ID,
  customer: { code: "C0002", legalName: "Comercial Surubim Ltda" },
  createdAt: "2026-12-01T13:00:00.000Z",
  totalCents: 430_000,
  status: "DRAFT",
  erpOrderNumber: null,
  seller: patricia,
};

// A draft of another seller, seen by the manager.
export const draftOfRui = {
  id: OTHER_ID,
  customer: { code: "C0003", legalName: "Armazém Caruaru Ltda" },
  createdAt: "2026-12-02T13:00:00.000Z",
  totalCents: 120_000,
  status: "DRAFT",
  erpOrderNumber: null,
  seller: rui,
};

export function orderPage(
  items: unknown[],
  { page = 1, total = items.length }: { page?: number; total?: number } = {},
) {
  return { items, page, pageSize: 20, total };
}

// The detail of order 70412: the S2-06 fields plus what the ERP did (S2-09).
export const sentDetail = {
  id: SENT_ID,
  status: "INVOICED",
  contentVersion: 3,
  seller: patricia,
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    status: "ATIVO",
  },
  items: [
    {
      productCode: "P0012",
      description: "Cabo flexível 2,5 mm² 750 V",
      unit: "rolo 100 m",
      unitPriceCents: 28_000,
      quantity: 50,
      subtotalCents: 1_400_000,
    },
    {
      productCode: "P0031",
      description: "Disjuntor bipolar 32 A",
      unit: "un",
      unitPriceCents: 4_000,
      quantity: 105,
      subtotalCents: 420_000,
    },
  ],
  totalCents: 1_820_000,
  availableCents: 2_200_000,
  createdAt: "2026-12-01T12:00:00.000Z",
  erpOrderNumber: 70_412,
  erpTotalCents: 1_821_000,
  erpTotalDifferenceCents: 1_000,
  history: [
    {
      fromStatus: null,
      toStatus: "DRAFT",
      at: "2026-12-01T12:00:00.000Z",
      actorName: "Patrícia Lima",
      reason: null,
    },
    {
      fromStatus: "DRAFT",
      toStatus: "SENDING",
      at: "2026-12-01T12:10:00.000Z",
      actorName: "Patrícia Lima",
      reason: null,
    },
    {
      fromStatus: "SENDING",
      toStatus: "SENT_TO_ERP",
      at: "2026-12-01T12:10:05.000Z",
      actorName: "Patrícia Lima",
      reason: "Pedido 70412 recebido pelo ERP",
    },
    {
      fromStatus: "SENT_TO_ERP",
      toStatus: "INVOICED",
      at: "2026-12-01T14:05:00.000Z",
      actorName: null,
      reason: "Título 905501 emitido pelo ERP",
    },
  ],
  receivables: [
    {
      number: 905_501,
      installment: "1/2",
      amountCents: 910_500,
      dueOn: "2026-12-31",
      status: "PAGO",
    },
    {
      number: 905_502,
      installment: "2/2",
      amountCents: 910_500,
      dueOn: "2027-01-31",
      status: "EM_ABERTO",
    },
  ],
};

export const draftDetail = {
  id: DRAFT_ID,
  status: "DRAFT",
  contentVersion: 1,
  seller: patricia,
  customer: {
    code: "C0002",
    legalName: "Comercial Surubim Ltda",
    status: "ATIVO",
  },
  items: [],
  totalCents: 430_000,
  availableCents: 2_200_000,
  createdAt: "2026-12-01T13:00:00.000Z",
  erpOrderNumber: null,
  erpTotalCents: null,
  erpTotalDifferenceCents: null,
  history: [
    {
      fromStatus: null,
      toStatus: "DRAFT",
      at: "2026-12-01T13:00:00.000Z",
      actorName: "Patrícia Lima",
      reason: null,
    },
  ],
  receivables: [],
};
