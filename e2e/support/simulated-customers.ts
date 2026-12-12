import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  customerProfileSchema,
  customerSummarySchema,
} from "../../src/features/customers/types/customer";

// The portal's own schemas, made strict, as in simulated-api.ts: a field the
// API does not send, or a missing one, fails the test.
const strictSearch = z.strictObject({
  items: z.array(z.strictObject(customerSummarySchema.shape)),
});
const strictList = z.strictObject({
  items: z.array(z.strictObject(customerSummarySchema.shape)),
  total: z.number().int(),
});
const strictProfile = z.strictObject(customerProfileSchema.shape);

export const MARACATU = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  cnpj: "12.345.678/0001-90",
  city: "Recife",
  state: "PE",
  status: "ATIVO",
};

const SURUBIM = {
  code: "C0002",
  legalName: "Comercial Surubim Ltda",
  cnpj: "22.333.444/0001-55",
  city: "Surubim",
  state: "PE",
  status: "BLOQUEADO",
};

// A full profile, so the tables are on screen at 390 px.
const MARACATU_PROFILE = {
  customer: { ...MARACATU, segment: "Construção" },
  seller: { code: "V07", name: "Patrícia Lins" },
  credit: {
    creditLimitCents: 5_000_000,
    unpaidReceivablesCents: 1_500_000,
    sentOrdersWithoutReceivablesCents: 500_000,
    approvedOrSendingOrdersCents: 800_000,
    availableCreditCents: 2_200_000,
  },
  overdueReceivablesCents: 300_000,
  overdueReceivables: [
    {
      number: 4471,
      installment: "2/3",
      amountCents: 300_000,
      dueOn: "2026-11-20",
      source: "ERP",
      daysOverdue: 11,
    },
  ],
  spreadsheetReceivables: [
    {
      number: 3001,
      installment: "1/1",
      amountCents: 120_000,
      dueOn: "2025-06-30",
      status: "PAGO",
    },
  ],
  spreadsheetExportedOn: "2026-11-06",
};

// A blocked customer, for the notice and the disabled "Novo pedido".
const SURUBIM_PROFILE = {
  ...MARACATU_PROFILE,
  customer: {
    code: "C0002",
    legalName: "Comercial Surubim Ltda",
    cnpj: "22.333.444/0001-55",
    city: "Surubim",
    state: "PE",
    segment: "Varejo",
    status: "BLOQUEADO",
  },
  overdueReceivablesCents: 0,
  overdueReceivables: [],
  spreadsheetReceivables: [],
};

const PROFILES: Record<string, unknown> = {
  C0001: MARACATU_PROFILE,
  C0002: SURUBIM_PROFILE,
};

// The time the simulated refresh answers: 17:25Z is 14:25 in Recife.
export const REFRESHED_AT = "2026-12-11T17:25:00Z";

export class SimulatedCustomers {
  readonly searches: string[] = [];
  // Calls without q, which the opening list makes.
  lists = 0;
  refreshes = 0;

  constructor(private readonly page: Page) {}

  async start() {
    await this.page.route(/:3001\/api\/v1\/customers(\?.*)?$/, (route) =>
      this.search(route),
    );
    await this.page.route(/:3001\/api\/v1\/customers\/[^/?]+$/, (route) =>
      this.profile(route),
    );
    await this.page.route(
      /:3001\/api\/v1\/customers\/[^/?]+\/refresh$/,
      (route) => this.refresh(route),
    );
    return this;
  }

  // S3-13: Maracatu refreshed, with R$ 1.200,00 more available credit.
  private refresh(route: Route) {
    this.refreshes += 1;
    return route.fulfill({
      status: 200,
      json: strictProfile.parse({
        ...MARACATU_PROFILE,
        credit: { ...MARACATU_PROFILE.credit, availableCreditCents: 2_320_000 },
        refreshedAt: REFRESHED_AT,
        dataAsOf: REFRESHED_AT,
      }),
    });
  }

  private search(route: Route) {
    const q = new URL(route.request().url()).searchParams.get("q");
    if (q === null) {
      this.lists += 1;
      return route.fulfill({
        status: 200,
        json: strictList.parse({ items: [MARACATU, SURUBIM], total: 2 }),
      });
    }
    this.searches.push(q);
    const items = MARACATU.legalName.toLowerCase().includes(q.toLowerCase())
      ? [MARACATU]
      : [];
    return route.fulfill({ status: 200, json: strictSearch.parse({ items }) });
  }

  private profile(route: Route) {
    const code = new URL(route.request().url()).pathname.split("/").pop();
    const profile = code === undefined ? undefined : PROFILES[code];
    if (profile === undefined) {
      return route.fulfill({
        status: 404,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: "Customer not found.",
        }),
      });
    }
    return route.fulfill({
      status: 200,
      json: strictProfile.parse(profile),
    });
  }
}

export async function simulateCustomers(page: Page) {
  return new SimulatedCustomers(page).start();
}
