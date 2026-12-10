// Synthetic responses shaped like the S3-04 API contract.
export const API_URL = "http://localhost:3001";
export const WEEK_URL = `${API_URL}/api/v1/dashboard/week`;
export const OVERDUE_URL = `${API_URL}/api/v1/dashboard/overdue-customers`;

export const currentWeek = {
  week: { start: "2026-12-07", end: "2026-12-13" },
  previousWeek: { start: "2026-11-30", end: "2026-12-06" },
  salesCents: 150_000,
  previousSalesCents: 100_000,
  changeCents: 50_000,
  changePercent: 50,
  portalOrders: { count: 3, totalCents: 55_000 },
  bySeller: [
    { sellerCode: "V02", sellerName: "Bruno", salesCents: 120_000 },
    { sellerCode: "V99", sellerName: null, salesCents: 30_000 },
  ],
  byState: [
    { state: "PE", salesCents: 100_000 },
    { state: "PB", salesCents: 50_000 },
  ],
  lastSuccessfulSyncAt: "2026-12-08T10:00:00.000Z",
};

export const previousWeek = {
  ...currentWeek,
  week: { start: "2026-11-30", end: "2026-12-06" },
  previousWeek: { start: "2026-11-23", end: "2026-11-29" },
  salesCents: 100_000,
  previousSalesCents: 0,
  changeCents: 100_000,
  changePercent: null,
  bySeller: [],
  byState: [],
};

export const overdueList = {
  customers: [
    {
      code: "C0002",
      legalName: "Construções Sobral Ltda",
      state: "PE",
      sellerCode: "V02",
      sellerName: "Bruno",
      overdueCents: 1_000,
      receivableCount: 1,
      maxDaysOverdue: 40,
    },
    {
      code: "C0001",
      legalName: "Construtora Maracatu Ltda",
      state: "PB",
      sellerCode: "V01",
      sellerName: "Ana",
      overdueCents: 90_000,
      receivableCount: 2,
      maxDaysOverdue: 10,
    },
  ],
  sellers: [
    { code: "V01", name: "Ana" },
    { code: "V02", name: "Bruno" },
  ],
};

export const maracatuOverdue = {
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    state: "PB",
    sellerCode: "V01",
    sellerName: "Ana",
  },
  overdueCents: 90_000,
  receivables: [
    {
      number: 500,
      installment: "1/2",
      amountCents: 60_000,
      issuedOn: "2026-10-10",
      dueOn: "2026-11-30",
      daysOverdue: 10,
      source: "ERP",
    },
    {
      number: 501,
      installment: "2/2",
      amountCents: 30_000,
      issuedOn: "2026-10-10",
      dueOn: "2026-12-05",
      daysOverdue: 5,
      source: "SPREADSHEET",
    },
  ],
};
