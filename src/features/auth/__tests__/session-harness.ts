import { vi } from "vitest";

import { createSession } from "../session/session";
import {
  createTestClient,
  json,
  type RecordedCall,
  SESSION,
  simulateRoute,
} from "./auth-api";

export const START = new Date("2026-12-01T12:00:00.000Z");
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const SESSION_KEY = "distrilux.session";
export const CREDENTIALS = {
  email: "patricia@example.com",
  password: "Fictitious#Pass1",
};

// The pair a renewal answers: every renewal replaces both tokens.
export function renewed(generation: number) {
  return {
    ...SESSION,
    accessToken: `access-token-${generation}`,
    accessTokenExpiresAt: "2026-12-01T13:00:00.000Z",
    refreshToken: `refresh-token-${generation}`,
  };
}

export const unauthorized = json({ title: "Unauthorized", status: 401 }, 401);

export function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

export function storeSession() {
  window.sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      refreshToken: SESSION.refreshToken,
      refreshTokenExpiresAt: SESSION.refreshTokenExpiresAt,
    }),
  );
}

export function storedRefreshToken(): unknown {
  const value = window.sessionStorage.getItem(SESSION_KEY);
  return value === null
    ? null
    : (JSON.parse(value) as { refreshToken: unknown }).refreshToken;
}

export function setUpSession({
  storage = window.sessionStorage,
}: { storage?: Storage } = {}) {
  let current = START;
  const clearData = vi.fn();
  const session = createSession({
    client: createTestClient(),
    storage,
    now: () => current,
    digest: undefined,
    clearData,
  });
  return {
    session,
    clearData,
    moveTo(elapsed: number) {
      current = new Date(START.getTime() + elapsed);
    },
    async signIn(issued: unknown = SESSION) {
      simulateRoute("post", "api/v1/auth/login", json(issued));
      await session.signIn(CREDENTIALS);
      clearData.mockClear();
    },
    async authorization() {
      return new Headers(await session.getAuthHeaders()).get("authorization");
    },
  };
}

// Answers the renewals in order; the last answer repeats.
export function simulateRenewals(
  ...answers: (() => Response | Promise<Response>)[]
): RecordedCall[] {
  let index = 0;
  return simulateRoute("post", "api/v1/auth/refresh", () => {
    const answer = answers[Math.min(index, answers.length - 1)];
    index += 1;
    if (!answer) throw new Error("No renewal answer was given.");
    return answer();
  });
}
