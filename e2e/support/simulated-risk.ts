import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  customerAtRiskSchema,
  customersAtRiskSchema,
  recordedContactSchema,
} from "../../src/features/customer-risk/types/customer-risk";

// The portal's own schemas, made strict, as in simulated-api.ts: a field the
// portal does not know fails the test here. Every customer is invented (S3-07).
const strictList = z.strictObject({
  ...customersAtRiskSchema.shape,
  items: z.array(z.strictObject(customerAtRiskSchema.shape)),
});
const strictContact = z.strictObject(recordedContactSchema.shape);

type CustomerAtRisk = z.infer<typeof customerAtRiskSchema>;

export const RISK_PATH = "/api/v1/risk/customers";

export const AT_RISK: CustomerAtRisk[] = [
  {
    customerCode: "C0001",
    customerName: "Construtora Maracatu Ltda",
    sellerCode: "V07",
    sellerName: "Patrícia Lins",
    segment: "Construção",
    band: "HIGH",
    reason: "Está há 61 dias sem comprar.",
    reasons: [{ code: "SILENCE_LONG", text: "Está há 61 dias sem comprar." }],
    lastPurchaseOn: "2026-10-14",
    revenue12MonthsCents: 12_000_000,
    highSince: "2026-12-07",
    lastContactAt: null,
    lastContactBy: null,
    needsContact: true,
  },
  {
    customerCode: "C0002",
    customerName: "Comercial Surubim Ltda",
    sellerCode: "V08",
    sellerName: "Carlos Mendes",
    segment: "Varejo",
    band: "MEDIUM",
    reason: "Compra a cada 14 dias e está há 40 sem comprar.",
    reasons: [
      {
        code: "SILENCE_ABOVE_HABIT",
        text: "Compra a cada 14 dias e está há 40 sem comprar.",
      },
    ],
    lastPurchaseOn: "2026-11-04",
    revenue12MonthsCents: 3_450_000,
    highSince: null,
    lastContactAt: null,
    lastContactBy: null,
    needsContact: false,
  },
];

export class SimulatedRisk {
  items: CustomerAtRisk[] = AT_RISK.map((item) => ({ ...item }));
  // null: the weekly run was not calculated yet (S3-12).
  calculatedAt: string | null = "2026-12-14T09:15:00.000Z";
  // A status to answer the list with instead of the list (S3-12).
  failure: number | null = null;
  // How many times the portal asked for the list.
  listed = 0;
  readonly contacts: string[] = [];

  constructor(private readonly page: Page) {}

  async start() {
    await this.page.route(
      (url) => url.port === "3001" && url.pathname === RISK_PATH,
      (route) => this.list(route),
    );
    await this.page.route(
      /:3001\/api\/v1\/risk\/customers\/[^/]+\/contacts$/,
      (route) => this.contact(route),
    );
    return this;
  }

  private list(route: Route) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    this.listed += 1;
    if (this.failure !== null) {
      return route.fulfill({
        status: this.failure,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "about:blank",
          title: "Internal Server Error",
          status: this.failure,
          detail: "Fictitious problem.",
        }),
      });
    }
    return route.fulfill({
      status: 200,
      json: strictList.parse({
        calculatedAt: this.calculatedAt,
        items: this.items,
      }),
    });
  }

  private contact(route: Route) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const code = decodeURIComponent(
      new URL(route.request().url()).pathname.split("/").at(-2) ?? "",
    );
    const contactedAt = "2026-12-15T15:00:00.000Z";
    this.contacts.push(code);
    this.items = this.items.map((item) =>
      item.customerCode === code
        ? {
            ...item,
            lastContactAt: contactedAt,
            lastContactBy: "Fernanda Rocha",
            needsContact: false,
          }
        : item,
    );
    return route.fulfill({
      status: 201,
      json: strictContact.parse({ customerCode: code, contactedAt }),
    });
  }
}

export async function simulateRisk(page: Page) {
  return new SimulatedRisk(page).start();
}
