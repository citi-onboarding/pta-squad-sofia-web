import type { Page, Request, Route } from "@playwright/test";
import { z } from "zod";

import { apiHealthSchema } from "../../src/features/api-connectivity/types/api-health";
import {
  issuedSessionSchema,
  sessionUserSchema,
} from "../../src/features/auth/types/session";

export const PASSWORD = "Fictitious#Pass1";
export const BLOCKED_SUMMARY_PATH = "/api/v1/orders/blocked-summary";

type Role = z.infer<typeof sessionUserSchema>["role"];

// Fictitious people, one per role.
export const PEOPLE = {
  SELLER: { name: "Patrícia Lins", email: "patricia@example.com" },
  SALES_MANAGER: { name: "Fernanda Rocha", email: "fernanda@example.com" },
  FINANCE: { name: "Sérgio Alves", email: "sergio@example.com" },
  ADMIN: { name: "Lucas Prado", email: "lucas@example.com" },
} satisfies Record<Role, { name: string; email: string }>;

// Each person has an id of their own, so the owner of an order is one person
// (S3-15). The administrator keeps the id the access screens know.
export const USER_IDS = {
  SELLER: "00000000-0000-4000-8000-000000000011",
  SALES_MANAGER: "00000000-0000-4000-8000-000000000012",
  FINANCE: "00000000-0000-4000-8000-000000000013",
  ADMIN: "00000000-0000-4000-8000-000000000001",
} satisfies Record<Role, string>;

// The portal's own schemas, made strict: a field the API does not send, or a
// missing one, fails the test instead of passing unnoticed.
const strictIssuedSession = z.strictObject({
  ...issuedSessionSchema.shape,
  user: z.strictObject(sessionUserSchema.shape),
});
const strictHealth = z.strictObject(apiHealthSchema.shape);

// The API answers errors with Problem Details.
const problemSchema = z.strictObject({
  type: z.literal("about:blank"),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
});

const TITLES: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  429: "Too Many Requests",
  500: "Internal Server Error",
};

export type Call = {
  method: string;
  path: string;
  authorization: string | null;
  body: unknown;
  request: Request;
};

type Answer = number | "session" | "abort";

type BlockedSummary = {
  count: number;
  totalCents: number;
  bySeller: { sellerName: string; count: number; totalCents: number }[];
  generatedAt: string;
};

const MINUTE = 60 * 1000;

function bodyOf(request: Request): unknown {
  try {
    return request.postDataJSON() as unknown;
  } catch {
    return null;
  }
}

export class SimulatedApi {
  readonly calls: Call[] = [];
  login: Answer = "session";
  refresh: Answer = "session";
  blockedSummary: BlockedSummary = {
    count: 0,
    totalCents: 0,
    bySeller: [],
    generatedAt: "2026-12-02T12:00:00.000Z",
  };
  // S3-10: the account signs in with a temporary password.
  mustChangePassword = false;
  // How long each new access token lasts.
  accessTokenLifetime = 15 * MINUTE;
  private issued = 0;
  private role: Role | null = null;

  constructor(private readonly page: Page) {}

  async start() {
    // Anything the portal calls without an answer here fails the test.
    await this.page.route(/:3001\//, (route) => this.unexpected(route));
    await this.page.route(/:3001\/health\/live$/, (route) =>
      this.json(route, 200, strictHealth.parse({ status: "ok" })),
    );
    await this.page.route(/:3001\/api\/v1\/erp-sync\/status$/, (route) =>
      // The badge's schema belongs to S2-01; the portal checks this answer.
      this.json(route, 200, { lastSuccessfulSyncAt: "2026-12-01T10:50:00Z" }),
    );
    await this.page.route(
      (url) => url.port === "3001" && url.pathname === BLOCKED_SUMMARY_PATH,
      (route) => this.json(route, 200, this.blockedSummary),
    );
    await this.page.route(/:3001\/api\/v1\/auth\/login$/, (route) =>
      this.signIn(route),
    );
    await this.page.route(/:3001\/api\/v1\/auth\/refresh$/, (route) =>
      this.answer(route, this.refresh),
    );
    await this.page.route(/:3001\/api\/v1\/auth\/me$/, (route) => {
      this.record(route.request());
      return this.json(route, 200, this.currentUser());
    });
    await this.page.route(/:3001\/api\/v1\/auth\/password$/, (route) =>
      this.changePassword(route),
    );
    await this.page.route(/:3001\/api\/v1\/auth\/logout$/, (route) => {
      this.record(route.request());
      return route.fulfill({ status: 204 });
    });
    return this;
  }

  of(path: string) {
    return this.calls.filter((call) => call.path === path);
  }

  private record(request: Request) {
    this.calls.push({
      method: request.method(),
      path: new URL(request.url()).pathname,
      authorization: request.headers().authorization ?? null,
      body: bodyOf(request),
      request,
    });
  }

  private signIn(route: Route) {
    this.record(route.request());
    const { email, password } = bodyOf(route.request()) as {
      email: string;
      password: string;
    };
    const role = (Object.keys(PEOPLE) as Role[]).find(
      (candidate) => PEOPLE[candidate].email === email,
    );
    if (this.login === "session" && (!role || password !== PASSWORD)) {
      return this.problem(route, 401);
    }
    this.role = role ?? null;
    return this.answer(route, this.login, false);
  }

  private answer(route: Route, answer: Answer, record = true) {
    if (record) this.record(route.request());
    if (answer === "abort") return route.abort("internetdisconnected");
    if (answer !== "session") return this.problem(route, answer);
    if (!this.role) return this.problem(route, 401);

    this.issued += 1;
    const now = Date.now();
    return this.json(
      route,
      200,
      strictIssuedSession.parse({
        accessToken: `access-${this.issued}`,
        accessTokenExpiresAt: new Date(
          now + this.accessTokenLifetime,
        ).toISOString(),
        refreshToken: `refresh-${this.issued}`,
        refreshTokenExpiresAt: new Date(
          now + 7 * 24 * 60 * MINUTE,
        ).toISOString(),
        user: {
          id: USER_IDS[this.role],
          ...PEOPLE[this.role],
          role: this.role,
          mustChangePassword: this.mustChangePassword,
        },
      }),
    );
  }

  private currentUser() {
    if (!this.role) return null;
    return strictIssuedSession.shape.user.parse({
      id: USER_IDS[this.role],
      ...PEOPLE[this.role],
      role: this.role,
      mustChangePassword: this.mustChangePassword,
    });
  }

  // The API answers 204; a wrong current password or the same one is a 400.
  private changePassword(route: Route) {
    this.record(route.request());
    const { currentPassword, newPassword } = bodyOf(route.request()) as {
      currentPassword: string;
      newPassword: string;
    };
    if (currentPassword !== PASSWORD || newPassword === currentPassword) {
      return this.problem(route, 400);
    }
    this.mustChangePassword = false;
    return route.fulfill({ status: 204 });
  }

  private unexpected(route: Route) {
    this.record(route.request());
    // While the change is pending the API answers nothing else.
    return this.mustChangePassword
      ? this.problem(route, 403)
      : this.problem(route, 404);
  }

  private problem(route: Route, status: number) {
    const body = problemSchema.parse({
      type: "about:blank",
      title: TITLES[status] ?? "Error",
      status,
      detail: "Fictitious problem.",
    });
    return route.fulfill({
      status,
      contentType: "application/problem+json",
      body: JSON.stringify(body),
    });
  }

  private json(route: Route, status: number, body: unknown) {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    if (!this.calls.some((call) => call.request === route.request())) {
      this.record(route.request());
    }
    return route.fulfill({ status, json: body });
  }
}

// The opening runs once per tab (S2-X1); other tests start as if it already ran.
export async function simulateApi(page: Page, { opening = false } = {}) {
  if (!opening) {
    await page.addInitScript(() =>
      sessionStorage.setItem("distrilux.opening-seen", "1"),
    );
  }
  return new SimulatedApi(page).start();
}
