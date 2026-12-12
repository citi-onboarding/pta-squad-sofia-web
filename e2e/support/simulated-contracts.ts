import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import {
  contractList,
  palmaresRenewed,
  sixContracts,
} from "../../src/features/contracts/__tests__/contracts-fixtures";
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

// The six sample contracts as the API lists them on 06/12/2026, and Palmares
// renewed on 01/03/2027: the same answers as the unit tests, checked here
// against the strict schema.
export const SIX_CONTRACTS: SimulatedContract[] = strictList.parse(
  contractList(sixContracts),
).items;
export const PALMARES_RENEWED: SimulatedContract =
  strictContract.parse(palmaresRenewed);

type Answer = "list" | 500 | "hold";

export class SimulatedContracts {
  items: SimulatedContract[] = SIX_CONTRACTS;
  answer: Answer = "list";
  // Every request that reached the endpoint, with the role signed in.
  readonly calls: string[] = [];
  // S3-16 (US-022): the contracts with a pending notice, only for the manager.
  notices: SimulatedContract[] = [];
  readonly noticeCalls: string[] = [];
  readonly handled: string[] = [];
  private held: (() => void)[] = [];

  constructor(
    private readonly page: Page,
    private readonly role: () => string | null,
  ) {}

  async start() {
    await this.page.route(/:3001\/api\/v1\/contracts(\?|$)/, (route) =>
      this.route(route),
    );
    await this.page.route(/:3001\/api\/v1\/contracts\/notices(\?|$)/, (route) =>
      this.noticesRoute(route),
    );
    await this.page.route(
      /:3001\/api\/v1\/contracts\/[^/]+\/notice-handled$/,
      (route) => this.handledRoute(route),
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

  private async noticesRoute(route: Route) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const role = this.role();
    this.noticeCalls.push(role ?? "none");
    if (role !== "SALES_MANAGER") {
      return this.problem(route, role === null ? 401 : 403);
    }
    return route.fulfill({
      status: 200,
      json: strictList.parse({ items: this.notices }),
    });
  }

  private async handledRoute(route: Route) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const role = this.role();
    if (role !== "SALES_MANAGER") {
      return this.problem(route, role === null ? 401 : 403);
    }
    const id = route.request().url().split("/").slice(-2)[0];
    this.handled.push(id);
    const pending = this.notices.some((contract) => contract.id === id);
    this.notices = this.notices.filter((contract) => contract.id !== id);
    return pending ? route.fulfill({ status: 204 }) : this.problem(route, 409);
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
