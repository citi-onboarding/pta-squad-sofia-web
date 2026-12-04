import { webcrypto } from "node:crypto";

import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSession } from "../session/session";
import {
  BLOCKED_STORAGES,
  createTestClient,
  json,
  SESSION,
  simulateRoute,
  USER,
} from "./auth-api";

const SESSION_KEY = "distrilux.session";
const ATTEMPTS_KEY = "distrilux.login-attempts";
const LOGIN = "api/v1/auth/login";
const CREDENTIALS = {
  email: "patricia@example.com",
  password: "Fictitious#Pass1",
};
const REFUSED = json(
  { title: "Unauthorized", status: 401, detail: "E-mail ou senha incorretos" },
  401,
);

function create() {
  return createWith(window.sessionStorage);
}

function createWith(storage: Storage | undefined) {
  return createSession({
    client: createTestClient(),
    storage,
    now: () => new Date("2026-12-01T12:00:00.000Z"),
    digest: (data) => webcrypto.subtle.digest("SHA-256", data),
    clearData: vi.fn(),
  });
}

async function refuse(session: ReturnType<typeof create>, times: number) {
  simulateRoute("post", LOGIN, REFUSED);
  const results: string[] = [];
  for (let index = 0; index < times; index += 1) {
    results.push(await session.signIn(CREDENTIALS));
  }
  return results;
}

// Every place of the browser where the portal could leave something.
function browserContents() {
  return JSON.stringify([
    { ...window.sessionStorage },
    { ...window.localStorage },
    document.cookie,
    window.location.href,
    window.history.state,
  ]);
}

describe("sign-in", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("starts signed out without a stored session", () => {
    expect(create().getSnapshot()).toEqual({ status: "signed-out" });
  });

  it("starts by restoring when there is a stored session", () => {
    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        refreshToken: SESSION.refreshToken,
        refreshTokenExpiresAt: SESSION.refreshTokenExpiresAt,
      }),
    );

    expect(create().getSnapshot()).toEqual({ status: "restoring" });
  });

  it("starts signed out and removes an invalid stored session", () => {
    window.sessionStorage.setItem(SESSION_KEY, "not-json");

    expect(create().getSnapshot()).toEqual({ status: "signed-out" });
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("signs in and tells who the person is", async () => {
    const calls = simulateRoute("post", LOGIN, json(SESSION));
    const session = create();

    await expect(session.signIn(CREDENTIALS)).resolves.toBe("signed-in");

    expect(session.getSnapshot()).toEqual({ status: "signed-in", user: USER });
    expect(calls.map((call) => call.body)).toEqual([CREDENTIALS]);
  });

  it("notifies who is listening, until they stop", async () => {
    simulateRoute("post", LOGIN, json(SESSION));
    const session = create();
    const listener = vi.fn();
    const stopped = vi.fn();
    session.subscribe(listener);
    session.subscribe(stopped)();

    await session.signIn(CREDENTIALS);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(stopped).not.toHaveBeenCalled();
  });

  it("returns the same snapshot while nothing changes", async () => {
    simulateRoute("post", LOGIN, json(SESSION));
    const session = create();
    await session.signIn(CREDENTIALS);

    expect(session.getSnapshot()).toBe(session.getSnapshot());
  });

  it("keeps the access token in memory and only the refresh token in sessionStorage", async () => {
    simulateRoute("post", LOGIN, json(SESSION));
    const session = create();

    await session.signIn(CREDENTIALS);

    expect(Object.keys(window.sessionStorage)).toEqual([SESSION_KEY]);
    expect(
      JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? ""),
    ).toEqual({
      refreshToken: SESSION.refreshToken,
      refreshTokenExpiresAt: SESSION.refreshTokenExpiresAt,
    });
    expect(window.localStorage).toHaveLength(0);
    expect(document.cookie).toBe("");
    expect(browserContents()).not.toContain(SESSION.accessToken);
    expect(browserContents()).not.toContain(CREDENTIALS.password);
    expect(browserContents()).not.toContain(CREDENTIALS.email);
    expect(JSON.stringify(session.getSnapshot())).not.toContain("token");
  });

  it("answers refused and stays signed out on 401", async () => {
    const session = create();

    expect(await refuse(session, 1)).toEqual(["refused"]);

    expect(session.getSnapshot()).toEqual({ status: "signed-out" });
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("answers too many attempts on the fifth 401 in a row", async () => {
    const session = create();

    expect(await refuse(session, 5)).toEqual([
      "refused",
      "refused",
      "refused",
      "refused",
      "too-many-attempts",
    ]);
  });

  it("still calls the API during the message and signs in on success", async () => {
    const session = create();
    await refuse(session, 5);
    const calls = simulateRoute("post", LOGIN, json(SESSION));

    await expect(session.signIn(CREDENTIALS)).resolves.toBe("signed-in");

    expect(calls).toHaveLength(1);
    expect(window.sessionStorage.getItem(ATTEMPTS_KEY)).toBeNull();
  });

  it("clears the count when a success follows two refusals", async () => {
    const session = create();
    await refuse(session, 2);
    simulateRoute("post", LOGIN, json(SESSION));
    await session.signIn(CREDENTIALS);

    expect(await refuse(create(), 4)).not.toContain("too-many-attempts");
  });

  it("never stores the email or the password of a refused sign-in", async () => {
    await refuse(create(), 5);

    expect(browserContents()).not.toContain(CREDENTIALS.email);
    expect(browserContents()).not.toContain(CREDENTIALS.password);
  });

  it.each([
    ["429", json({ status: 429 }, 429)],
    ["500", json({ status: 500 }, 500)],
    ["400", json({ status: 400 }, 400)],
    ["no network", () => HttpResponse.error()],
    ["an unexpected answer", json({ ...SESSION, user: undefined })],
  ])("answers unavailable and counts nothing on %s", async (_case, respond) => {
    const session = create();
    simulateRoute("post", LOGIN, respond);

    for (let index = 0; index < 5; index += 1) {
      await expect(session.signIn(CREDENTIALS)).resolves.toBe("unavailable");
    }

    expect(session.getSnapshot()).toEqual({ status: "signed-out" });
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("keeps the count when the service is unavailable between refusals", async () => {
    const session = create();
    await refuse(session, 4);
    simulateRoute("post", LOGIN, json({ status: 500 }, 500));
    await session.signIn(CREDENTIALS);

    expect(await refuse(session, 1)).toEqual(["too-many-attempts"]);
  });

  it.each(BLOCKED_STORAGES)(
    "signs in with the session only in memory when the storage %s",
    async (_case, storage) => {
      const session = createWith(storage);
      expect(session.getSnapshot()).toEqual({ status: "signed-out" });
      expect(await refuse(session, 5)).not.toContain("too-many-attempts");
      simulateRoute("post", LOGIN, json(SESSION));

      await expect(session.signIn(CREDENTIALS)).resolves.toBe("signed-in");

      expect(session.getSnapshot()).toEqual({
        status: "signed-in",
        user: USER,
      });
      expect(window.sessionStorage).toHaveLength(0);
    },
  );
});
