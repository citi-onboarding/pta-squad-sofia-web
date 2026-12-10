import type { Page, Route } from "@playwright/test";

import {
  dashboardWeekSchema,
  overdueCustomerSchema,
  overdueCustomersSchema,
} from "../../src/features/dashboard/api/dashboard-api";

// The S3-04 dashboard routes, answered with the portal's own strict schemas:
// a field the portal does not know fails the test here. Every name is invented.
export const WEEK_PATH = "/api/v1/dashboard/week";
export const OVERDUE_PATH = "/api/v1/dashboard/overdue-customers";

const CURRENT_WEEK = {
  week: { start: "2026-12-07", end: "2026-12-13" },
  previousWeek: { start: "2026-11-30", end: "2026-12-06" },
  salesCents: 150_000,
  previousSalesCents: 100_000,
  changeCents: 50_000,
  changePercent: 50,
  portalOrders: { count: 3, totalCents: 55_000 },
  bySeller: [
    { sellerCode: "V02", sellerName: "Bruno Inventado", salesCents: 120_000 },
    { sellerCode: "V99", sellerName: null, salesCents: 30_000 },
  ],
  byState: [
    { state: "PE", salesCents: 100_000 },
    { state: "PB", salesCents: 50_000 },
  ],
  lastSuccessfulSyncAt: "2026-12-08T10:00:00.000Z",
};

// No sales before it: the change in percent has no base.
const PREVIOUS_WEEK = {
  ...CURRENT_WEEK,
  week: { start: "2026-11-30", end: "2026-12-06" },
  previousWeek: { start: "2026-11-23", end: "2026-11-29" },
  salesCents: 100_000,
  previousSalesCents: 0,
  changeCents: 100_000,
  changePercent: null,
  bySeller: [],
  byState: [],
};

const OVERDUE = [
  {
    code: "C0002",
    legalName: "Construções Sobral Ltda",
    state: "PE",
    sellerCode: "V02",
    sellerName: "Bruno Inventado",
    overdueCents: 1_000,
    receivableCount: 1,
    maxDaysOverdue: 40,
  },
  {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    state: "PB",
    sellerCode: "V01",
    sellerName: "Ana Inventada",
    overdueCents: 90_000,
    receivableCount: 2,
    maxDaysOverdue: 10,
  },
];

const MARACATU = {
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    state: "PB",
    sellerCode: "V01",
    sellerName: "Ana Inventada",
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

export class SimulatedDashboard {
  // The query string of every call, in order.
  readonly weeks: (string | null)[] = [];
  readonly sellerFilters: (string | null)[] = [];

  constructor(private readonly page: Page) {}

  async start() {
    await this.page.route(
      (url) => url.port === "3001" && url.pathname === WEEK_PATH,
      (route) => this.week(route),
    );
    await this.page.route(
      (url) => url.port === "3001" && url.pathname.startsWith(OVERDUE_PATH),
      (route) => this.overdue(route),
    );
    return this;
  }

  private week(route: Route) {
    const week = new URL(route.request().url()).searchParams.get("week");
    this.weeks.push(week);
    const body =
      week === PREVIOUS_WEEK.week.start ? PREVIOUS_WEEK : CURRENT_WEEK;
    return route.fulfill({
      status: 200,
      json: dashboardWeekSchema.parse(body),
    });
  }

  private overdue(route: Route) {
    const url = new URL(route.request().url());
    const code = url.pathname.slice(OVERDUE_PATH.length + 1);
    if (code !== "") {
      return code === MARACATU.customer.code
        ? route.fulfill({
            status: 200,
            json: overdueCustomerSchema.parse(MARACATU),
          })
        : route.fulfill({ status: 404, json: { title: "Not Found" } });
    }
    const seller = url.searchParams.get("sellerCode");
    this.sellerFilters.push(seller);
    return route.fulfill({
      status: 200,
      json: overdueCustomersSchema.parse({
        customers: OVERDUE.filter(
          (row) => seller === null || row.sellerCode === seller,
        ),
        sellers: [
          { code: "V01", name: "Ana Inventada" },
          { code: "V02", name: "Bruno Inventado" },
        ],
      }),
    });
  }
}

export async function simulateDashboard(page: Page) {
  return new SimulatedDashboard(page).start();
}
