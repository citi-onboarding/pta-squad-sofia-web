import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import { contractSchema } from "../../src/features/contracts/types/contract";

// The S3-03 GET /api/v1/contracts (add-contract-deadlines). The portal's own
// schema, made strict, checks each answer: a field the API does not send, or
// a missing one, fails the test. Only the sales manager gets the list; the
// API answers 403 to anyone else, as its role guard.
const strictContract = z.strictObject({
  ...contractSchema.shape,
  situation: z.strictObject(contractSchema.shape.situation.shape),
  amendments: z.array(
    z.strictObject(contractSchema.shape.amendments.element.shape),
  ),
});
const strictList = z.strictObject({ items: z.array(strictContract) });

export type SimulatedContract = z.infer<typeof strictContract>;

const contract = (
  id: string,
  fields: Omit<SimulatedContract, "id" | "autoRenewal" | "renewedTimes"> &
    Partial<Pick<SimulatedContract, "autoRenewal" | "renewedTimes">>,
): SimulatedContract => ({
  id,
  autoRenewal: false,
  renewedTimes: 0,
  ...fields,
});

// The six sample contracts as the API lists them on 06/12/2026.
export const SIX_CONTRACTS: SimulatedContract[] = [
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e01", {
    number: "CF-2025-019",
    customerCode: "C0093",
    customerName: "Construções Ipojuca S.A.",
    startDate: "2025-12-10",
    endDate: "2026-12-09",
    noticeDays: 15,
    noticeDeadline: "2026-11-24",
    situation: { code: "NOTICE_OVERDUE", label: "Prazo de aviso vencido" },
    amendments: [],
    paymentTerms: "Boleto 28 dias",
    minMonthlyVolumeCents: 3_500_000,
  }),
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e02", {
    number: "CF-2026-002",
    customerCode: "C0010",
    customerName: "Construções Sobral S.A.",
    startDate: "2026-01-15",
    endDate: "2027-01-14",
    noticeDays: 30,
    noticeDeadline: "2026-12-15",
    situation: { code: "NOTICE_DUE", label: "Avisar até 15/12/2026" },
    amendments: [],
    paymentTerms: "Boleto 30 e 60 dias",
    minMonthlyVolumeCents: 6_000_000,
  }),
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e03", {
    number: "CF-2026-005",
    customerCode: "C0107",
    customerName: "Serviços Elétricos Palmares Ltda",
    startDate: "2026-03-01",
    endDate: "2027-02-28",
    noticeDays: 60,
    noticeDeadline: "2026-12-30",
    autoRenewal: true,
    situation: { code: "NOTICE_DUE", label: "Avisar até 30/12/2026" },
    amendments: [],
    paymentTerms: "Boleto 30, 60 e 90 dias",
    minMonthlyVolumeCents: 5_000_000,
  }),
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e04", {
    number: "CF-2025-016",
    customerCode: "C0014",
    customerName: "Comercial Surubim Ltda",
    startDate: "2025-11-16",
    endDate: "2027-05-15",
    noticeDays: 30,
    noticeDeadline: "2027-04-15",
    situation: { code: "ON_TRACK", label: "Em dia" },
    amendments: [{ number: 1, signedAt: "2026-11-03" }],
    paymentTerms: "Boleto 30 e 60 dias",
    minMonthlyVolumeCents: 5_500_000,
  }),
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e05", {
    number: "CF-2025-011",
    customerCode: "C0091",
    customerName: "Materiais Belo Jardim S.A.",
    startDate: "2025-11-01",
    endDate: "2026-10-31",
    noticeDays: 30,
    noticeDeadline: "2026-10-01",
    situation: { code: "EXPIRED", label: "Vencido" },
    amendments: [],
    paymentTerms: "Boleto 30 e 60 dias",
    minMonthlyVolumeCents: 7_000_000,
  }),
  contract("5f0c1a52-7f0e-4d8a-9c1e-5a2b3c4d5e06", {
    number: "CF-2025-014",
    customerCode: "C0032",
    customerName: "Construtora Maracatu Ltda",
    startDate: "2025-12-01",
    endDate: "2026-11-30",
    noticeDays: 30,
    noticeDeadline: "2026-10-31",
    situation: { code: "EXPIRED", label: "Vencido" },
    amendments: [],
    paymentTerms: "Boleto 30, 60 e 90 dias",
    minMonthlyVolumeCents: 4_000_000,
  }),
];

// Palmares on 01/03/2027 without a non-renewal: renewed for 12 months.
export const PALMARES_RENEWED: SimulatedContract = {
  ...SIX_CONTRACTS[2]!,
  startDate: "2027-03-01",
  endDate: "2028-02-29",
  noticeDeadline: "2027-12-31",
  renewedTimes: 1,
  situation: { code: "AUTO_RENEWED", label: "Renovado automaticamente" },
};

type Answer = "list" | 500 | "hold";

export class SimulatedContracts {
  items: SimulatedContract[] = SIX_CONTRACTS;
  answer: Answer = "list";
  // Every request that reached the endpoint, with the role signed in.
  readonly calls: string[] = [];
  private held: (() => void)[] = [];

  constructor(
    private readonly page: Page,
    private readonly role: () => string | null,
  ) {}

  async start() {
    await this.page.route(/:3001\/api\/v1\/contracts(\?|$)/, (route) =>
      this.route(route),
    );
    return this;
  }

  release() {
    for (const resume of this.held.splice(0)) resume();
  }

  private async route(route: Route) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const role = this.role();
    this.calls.push(role ?? "none");
    if (role !== "SALES_MANAGER") {
      return this.problem(route, role === null ? 401 : 403);
    }
    if (this.answer === "hold") {
      await new Promise<void>((resume) => this.held.push(resume));
    }
    if (this.answer === 500) return this.problem(route, 500);
    return route.fulfill({
      status: 200,
      json: strictList.parse({ items: this.items }),
    });
  }

  private problem(route: Route, status: number) {
    return route.fulfill({
      status,
      contentType: "application/problem+json",
      body: JSON.stringify({
        type: "about:blank",
        title: "Error",
        status,
        detail: "Fictitious problem.",
      }),
    });
  }
}

export async function simulateContracts(page: Page, role: () => string | null) {
  return new SimulatedContracts(page, role).start();
}
