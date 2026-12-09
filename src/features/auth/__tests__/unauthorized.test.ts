import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { json, SESSION, simulateRoute, USER } from "./auth-api";
import {
  deferred,
  MINUTE,
  renewed,
  setUpSession,
  simulateRenewals,
  storedRefreshToken,
  unauthorized,
} from "./session-harness";

const EXPIRED = { status: "signed-out", reason: "expired" };
const SIGNED_IN = { status: "signed-in", user: USER };

function simulateMe(respond: () => Response | Promise<Response>) {
  return simulateRoute("get", "api/v1/auth/me", respond);
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("a 401 from another call", () => {
  it("keeps the session when the current token is accepted", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const checks = simulateMe(json(USER));
    const { clearData, session, signIn } = setUpSession();
    await signIn();

    await session.handleUnauthorized();

    expect(session.getSnapshot()).toEqual(SIGNED_IN);
    expect(checks.map((call) => call.authorization)).toEqual([
      `Bearer ${SESSION.accessToken}`,
    ]);
    expect(renewals).toHaveLength(0);
    expect(clearData).not.toHaveBeenCalled();
  });

  it("keeps the session with the new tokens when only the token is refused", async () => {
    simulateMe(unauthorized);
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, session, signIn } = setUpSession();
    await signIn();

    await session.handleUnauthorized();

    expect(session.getSnapshot()).toEqual(SIGNED_IN);
    expect(await authorization()).toBe("Bearer access-token-1");
    expect(renewals).toHaveLength(1);
  });

  it("ends the session when the token and the renewal are refused", async () => {
    simulateMe(unauthorized);
    simulateRenewals(unauthorized);
    const { clearData, session, signIn } = setUpSession();
    await signIn();

    await session.handleUnauthorized();

    expect(session.getSnapshot()).toEqual(EXPIRED);
    expect(storedRefreshToken()).toBeNull();
    expect(clearData).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["429", json({ status: 429 }, 429)],
    ["500", json({ status: 500 }, 500)],
    ["no network", () => HttpResponse.error()],
    ["an unexpected answer", json({ ...USER, role: "OWNER" })],
  ])(
    "keeps the session when the check fails with %s",
    async (_case, failure) => {
      simulateMe(failure);
      const renewals = simulateRenewals(unauthorized);
      const { session, signIn } = setUpSession();
      await signIn();

      await expect(session.handleUnauthorized()).resolves.toBeUndefined();

      expect(session.getSnapshot()).toEqual(SIGNED_IN);
      expect(renewals).toHaveLength(0);
    },
  );

  it.each([
    ["500", json({ status: 500 }, 500)],
    ["no network", () => HttpResponse.error()],
  ])(
    "keeps the session when the renewal after the check fails with %s",
    async (_case, failure) => {
      simulateMe(unauthorized);
      simulateRenewals(failure);
      const { session, signIn } = setUpSession();
      await signIn();

      await expect(session.handleUnauthorized()).resolves.toBeUndefined();

      expect(session.getSnapshot()).toEqual(SIGNED_IN);
    },
  );

  it("renews before checking when the token is about to expire", async () => {
    const checks = simulateMe(json(USER));
    const renewals = simulateRenewals(json(renewed(1)));
    const { moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    await session.handleUnauthorized();

    expect(renewals).toHaveLength(1);
    expect(checks.map((call) => call.authorization)).toEqual([
      "Bearer access-token-1",
    ]);
  });

  it.each([
    ["refused", unauthorized, EXPIRED],
    ["unavailable", json({ status: 500 }, 500), SIGNED_IN],
  ])(
    "does not check when the renewal before it is %s",
    async (_case, answer, expected) => {
      const checks = simulateMe(json(USER));
      simulateRenewals(answer);
      const { moveTo, session, signIn } = setUpSession();
      await signIn();
      moveTo(15 * MINUTE);

      await expect(session.handleUnauthorized()).resolves.toBeUndefined();

      expect(checks).toHaveLength(0);
      expect(session.getSnapshot()).toEqual(expected);
    },
  );

  it("asks once for several refused calls", async () => {
    const checks = simulateMe(unauthorized);
    const renewals = simulateRenewals(unauthorized);
    const { clearData, session, signIn } = setUpSession();
    await signIn();

    await Promise.all([
      session.handleUnauthorized(),
      session.handleUnauthorized(),
      session.handleUnauthorized(),
    ]);

    expect(checks).toHaveLength(1);
    expect(renewals).toHaveLength(1);
    expect(clearData).toHaveBeenCalledTimes(1);
  });

  it("asks again for a call refused after the check", async () => {
    const checks = simulateMe(json(USER));
    const { session, signIn } = setUpSession();
    await signIn();

    await session.handleUnauthorized();
    await session.handleUnauthorized();

    expect(checks).toHaveLength(2);
  });

  it("checks nothing without a session", async () => {
    const checks = simulateMe(unauthorized);
    const { clearData, session } = setUpSession();

    await session.handleUnauthorized();

    expect(checks).toHaveLength(0);
    expect(clearData).not.toHaveBeenCalled();
    expect(session.getSnapshot()).toEqual({ status: "signed-out" });
  });

  it("changes nothing in the session that came after the check started", async () => {
    const answer = deferred();
    const asked = deferred();
    simulateMe(async () => {
      asked.resolve();
      await answer.promise;
      return unauthorized();
    });
    simulateRoute(
      "post",
      "api/v1/auth/logout",
      () => new HttpResponse(null, { status: 204 }),
    );
    const renewals = simulateRenewals(unauthorized);
    const { authorization, session, signIn } = setUpSession();
    await signIn();

    const check = session.handleUnauthorized();
    await asked.promise;
    await session.signOut();
    await signIn(renewed(1));
    answer.resolve();
    await check;

    expect(session.getSnapshot()).toEqual(SIGNED_IN);
    expect(await authorization()).toBe("Bearer access-token-1");
    expect(renewals).toHaveLength(0);
  });
});
