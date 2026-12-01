import { http, HttpResponse } from "msw";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

export const API_URL = "http://localhost:3001";

export const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Patricia Seller",
  email: "patricia@example.com",
  role: "SELLER",
};

export const SESSION = {
  accessToken: "fictitious-access-token",
  accessTokenExpiresAt: "2026-12-01T12:15:00.000Z",
  refreshToken: "fictitious-refresh-token",
  refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
  user: USER,
};

export function createTestClient() {
  return createApiClient({ baseUrl: API_URL });
}

export type RecordedCall = {
  url: string;
  authorization: string | null;
  body: unknown;
};

// Simulates one route of the API and records what it received.
export function simulateRoute(
  method: "get" | "post",
  path: string,
  respond: () => Response | Promise<Response>,
) {
  const calls: RecordedCall[] = [];
  server.use(
    http[method](`${API_URL}/${path}`, async ({ request }) => {
      const text = await request.text();
      calls.push({
        url: request.url,
        authorization: request.headers.get("authorization"),
        body: text ? (JSON.parse(text) as unknown) : undefined,
      });
      return respond();
    }),
  );
  return calls;
}

export function json(body: unknown, status = 200) {
  return () =>
    new HttpResponse(typeof body === "string" ? body : JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
}

export async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject.");
}

// Everything an error could carry to a reporter, non-enumerable fields and
// nested causes included.
export function contentsOf(value: unknown, seen = new Set<unknown>()): string {
  if (typeof value !== "object" || value === null) return String(value);
  if (seen.has(value)) return "";
  seen.add(value);

  return Reflect.ownKeys(value)
    .map(
      (key) =>
        `${String(key)}=${contentsOf(Reflect.get(value, key) as unknown, seen)}`,
    )
    .join("\n");
}

function blocked(): never {
  throw new DOMException("Storage is blocked.", "SecurityError");
}

// A browser that does not allow session storage: missing, or present and
// refusing every access.
export const BLOCKED_STORAGES: [string, Storage | undefined][] = [
  ["is missing", undefined],
  [
    "refuses every access",
    {
      length: 0,
      clear: blocked,
      getItem: blocked,
      key: blocked,
      removeItem: blocked,
      setItem: blocked,
    },
  ],
];

// Unexpected successful responses that still carry both tokens.
export const UNEXPECTED_SESSIONS: [string, unknown][] = [
  ["an unknown role", { ...SESSION, user: { ...USER, role: "OWNER" } }],
  ["an invalid expiry", { ...SESSION, accessTokenExpiresAt: "tomorrow" }],
  ["no user", { ...SESSION, user: undefined }],
  ["an empty refresh token", { ...SESSION, refreshToken: "" }],
  [
    "text instead of JSON",
    `${SESSION.accessToken} and ${SESSION.refreshToken}`,
  ],
];
