import type { Page, Route } from "@playwright/test";
import { z } from "zod";

import { auditEventSchema } from "../../src/features/access/types/audit-event";
import { erpSellerSchema } from "../../src/features/access/types/erp-seller";
import { userSchema } from "../../src/features/access/types/user";

// S3-10: the administration routes of the API (add-user-administration). The
// portal's own schemas, made strict, check each answer: a field the API does
// not send, or a missing one, fails the test. Only the administrator gets an
// answer; the API answers 403 to any other role and 401 without a session.
const strictUser = z.strictObject(userSchema.shape);
const strictSeller = z.strictObject({
  ...erpSellerSchema.shape,
  user: z.strictObject(erpSellerSchema.shape.user.unwrap().shape).nullable(),
});
const strictEvent = z.strictObject(auditEventSchema.shape);

export type SimulatedUser = z.infer<typeof strictUser>;
export type SimulatedEvent = z.infer<typeof strictEvent>;

export const ADMIN_ID = "00000000-0000-4000-8000-000000000001";
const SELLER_ID = "00000000-0000-4000-8000-0000000000b2";

export const USERS: SimulatedUser[] = [
  {
    id: ADMIN_ID,
    name: "Lucas Prado",
    email: "lucas@example.com",
    role: "ADMIN",
    erpSellerCode: null,
    active: true,
    mustChangePassword: false,
  },
  {
    id: SELLER_ID,
    name: "Patrícia Lins",
    email: "patricia@example.com",
    role: "SELLER",
    erpSellerCode: "Patrícia Lins",
    active: true,
    mustChangePassword: false,
  },
].map((user) => strictUser.parse(user));

export const SELLERS = [
  {
    name: "Patrícia Lins",
    customerCount: 12,
    user: { id: SELLER_ID, name: "Patrícia Lins" },
  },
  { name: "Rui Barbosa", customerCount: 3, user: null },
].map((seller) => strictSeller.parse(seller));

export const EVENTS: SimulatedEvent[] = [
  {
    id: "00000000-0000-4000-8000-0000000000c1",
    action: "ROLE_CHANGED",
    actor: { id: ADMIN_ID, name: "Lucas Prado" },
    target: { id: SELLER_ID, name: "Patrícia Lins" },
    before: { role: "SALES_MANAGER" },
    after: { role: "SELLER" },
    changedFields: [],
    createdAt: "2026-12-10T14:30:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-0000000000c2",
    action: "PROFILE_CHANGED",
    actor: { id: ADMIN_ID, name: "Lucas Prado" },
    target: { id: SELLER_ID, name: "Patrícia Lins" },
    before: null,
    after: null,
    changedFields: ["email"],
    createdAt: "2026-12-10T13:00:00.000Z",
  },
].map((event) => strictEvent.parse(event));

export class SimulatedAccess {
  users: SimulatedUser[] = [...USERS];
  sellers = SELLERS;
  events = EVENTS;
  // Every request that reached an administration route, with the role.
  readonly calls: string[] = [];

  constructor(
    private readonly page: Page,
    private readonly role: () => string | null,
  ) {}

  async start() {
    await this.page.route(
      /:3001\/api\/v1\/users(\/[^/]+)?(\/[^/]+)?$/,
      (route) => this.users_(route),
    );
    await this.page.route(/:3001\/api\/v1\/admin\/erp-sellers$/, (route) =>
      this.admin(route, () => ({ sellers: this.sellers })),
    );
    await this.page.route(/:3001\/api\/v1\/admin\/audit-events$/, (route) =>
      this.admin(route, () => ({ events: this.events })),
    );
    return this;
  }

  private denied(route: Route) {
    if (route.request().method() === "OPTIONS") {
      route.fulfill({ status: 204 });
      return true;
    }
    const role = this.role();
    this.calls.push(role ?? "none");
    if (role === "ADMIN") return false;
    route.fulfill({
      status: role === null ? 401 : 403,
      contentType: "application/problem+json",
      json: {
        type: "about:blank",
        title: role === null ? "Unauthorized" : "Forbidden",
        status: role === null ? 401 : 403,
        detail: "Fictitious problem.",
      },
    });
    return true;
  }

  private admin(route: Route, body: () => unknown) {
    if (this.denied(route)) return;
    return route.fulfill({ status: 200, json: body() });
  }

  private users_(route: Route) {
    if (this.denied(route)) return;
    const request = route.request();
    const [, id, action] = new URL(request.url()).pathname
      .replace("/api/v1/users", "")
      .split("/");
    const body = request.postDataJSON() as Record<string, unknown> | null;

    if (request.method() === "GET") {
      return route.fulfill({
        status: 200,
        json: { users: this.users.map((user) => strictUser.parse(user)) },
      });
    }
    if (request.method() === "POST" && !id) {
      const created = strictUser.parse({
        id: `00000000-0000-4000-8000-${String(this.users.length + 100).padStart(12, "0")}`,
        name: body?.name,
        email: body?.email,
        role: body?.role,
        erpSellerCode: body?.erpSellerCode ?? null,
        active: true,
        mustChangePassword: true,
      });
      this.users = [...this.users, created];
      return route.fulfill({ status: 201, json: created });
    }
    const target = this.users.find((user) => user.id === id);
    if (!target) return route.fulfill({ status: 404, json: { status: 404 } });
    const changed = strictUser.parse(
      action === "temporary-password"
        ? { ...target, mustChangePassword: true }
        : { ...target, ...body },
    );
    this.users = this.users.map((user) => (user === target ? changed : user));
    return route.fulfill({ status: 200, json: changed });
  }
}

export async function simulateAccess(page: Page, role: () => string | null) {
  return new SimulatedAccess(page, role).start();
}
