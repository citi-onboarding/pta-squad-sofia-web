import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { json, SESSION, simulateRoute } from "./auth-api";
import {
  deferred,
  MINUTE,
  renewed,
  setUpSession,
  simulateRenewals,
  storedRefreshToken,
  storeSession,
  unauthorized,
} from "./session-harness";

const SIGNED_OUT = { status: "signed-out" };
const noContent = () => new HttpResponse(null, { status: 204 });

function simulateLogout(
  respond: () => Response | Promise<Response> = noContent,
) {
  return simulateRoute("post", "api/v1/auth/logout", respond);
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("sign-out", () => {
  it("revokes with the refresh token and erases the session and the data", async () => {
    const logouts = simulateLogout();
    const { authorization, clearData, session, signIn } = setUpSession();
    await signIn();

    await session.signOut();

    expect(logouts.map((call) => call.body)).toEqual([
      { refreshToken: SESSION.refreshToken },
    ]);
    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
    expect(window.sessionStorage).toHaveLength(0);
    expect(clearData).toHaveBeenCalledTimes(1);
    expect(await authorization()).toBeNull();
  });

  it("does not renew an expired access token to sign out", async () => {
    simulateLogout();
    const renewals = simulateRenewals(json(renewed(1)));
    const { moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    await session.signOut();

    expect(renewals).toHaveLength(0);
  });

  it.each([
    ["401", unauthorized],
    ["429", json({ status: 429 }, 429)],
    ["500", json({ status: 500 }, 500)],
    ["no network", () => HttpResponse.error()],
  ])(
    "erases everything even when the API answers %s",
    async (_case, answer) => {
      simulateLogout(answer);
      const { clearData, session, signIn } = setUpSession();
      await signIn();

      await expect(session.signOut()).resolves.toBeUndefined();

      expect(session.getSnapshot()).toEqual(SIGNED_OUT);
      expect(window.sessionStorage).toHaveLength(0);
      expect(clearData).toHaveBeenCalledTimes(1);
    },
  );

  it("waits for the renewal in progress and revokes with the new token", async () => {
    const answer = deferred();
    const asked = deferred();
    simulateRenewals(async () => {
      asked.resolve();
      await answer.promise;
      return json(renewed(1))();
    });
    const logouts = simulateLogout();
    const { authorization, moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    const call = authorization();
    await Promise.race([asked.promise, call]);
    const signOut = session.signOut();
    answer.resolve();
    await Promise.allSettled([call, signOut]);

    expect(logouts.map((logout) => logout.body)).toEqual([
      { refreshToken: "refresh-token-1" },
    ]);
    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
    expect(storedRefreshToken()).toBeNull();
  });

  it("signs out without the expired reason when the renewal in progress is refused", async () => {
    const answer = deferred();
    const asked = deferred();
    simulateRenewals(async () => {
      asked.resolve();
      await answer.promise;
      return unauthorized();
    });
    const logouts = simulateLogout();
    const { authorization, moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    const call = authorization();
    await Promise.race([asked.promise, call]);
    const signOut = session.signOut();
    answer.resolve();
    await Promise.allSettled([call, signOut]);

    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
    expect(storedRefreshToken()).toBeNull();
    expect(logouts).toHaveLength(0);
  });

  it("revokes with the token it has when the renewal in progress fails", async () => {
    const answer = deferred();
    const asked = deferred();
    simulateRenewals(async () => {
      asked.resolve();
      await answer.promise;
      return json({ status: 500 }, 500)();
    });
    const logouts = simulateLogout();
    const { authorization, moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    const call = authorization();
    await Promise.race([asked.promise, call]);
    const signOut = session.signOut();
    answer.resolve();
    await Promise.allSettled([call, signOut]);

    expect(logouts.map((logout) => logout.body)).toEqual([
      { refreshToken: SESSION.refreshToken },
    ]);
    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
  });

  it("calls the API once when the person signs out twice", async () => {
    const logouts = simulateLogout();
    const { clearData, session, signIn } = setUpSession();
    await signIn();

    await Promise.all([session.signOut(), session.signOut()]);

    expect(logouts).toHaveLength(1);
    expect(clearData).toHaveBeenCalledTimes(1);
  });

  it("neither renews nor gives a token to calls made while signing out", async () => {
    const answer = deferred();
    const asked = deferred();
    simulateLogout(async () => {
      asked.resolve();
      await answer.promise;
      return noContent();
    });
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(15 * MINUTE);

    const signOut = session.signOut();
    await asked.promise;
    expect(await authorization()).toBeNull();
    answer.resolve();
    await signOut;

    expect(renewals).toHaveLength(0);
  });

  it("calls nothing without a session", async () => {
    const logouts = simulateLogout();
    const { session } = setUpSession();

    await session.signOut();

    expect(logouts).toHaveLength(0);
    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
  });

  it("revokes a stored session whose restoring failed", async () => {
    storeSession();
    simulateRenewals(json({ status: 500 }, 500));
    const logouts = simulateLogout();
    const { session } = setUpSession();
    await session.restore();

    await session.signOut();

    expect(logouts.map((call) => call.body)).toEqual([
      { refreshToken: SESSION.refreshToken },
    ]);
    expect(session.getSnapshot()).toEqual(SIGNED_OUT);
    expect(storedRefreshToken()).toBeNull();
  });

  it("erases the data of whoever was there before when someone signs in", async () => {
    simulateRoute("post", "api/v1/auth/login", json(SESSION));
    const { clearData, session } = setUpSession();
    const statuses: string[] = [];
    session.subscribe(() => statuses.push("changed"));
    clearData.mockImplementation(() => statuses.push("cleared"));

    await session.signIn({ email: "a@example.com", password: "x" });

    expect(statuses).toEqual(["cleared", "changed"]);
  });

  it("does not report a listener's failure as an unavailable service", async () => {
    simulateRoute("post", "api/v1/auth/login", json(SESSION));
    const { session } = setUpSession();
    session.subscribe(() => {
      throw new Error("Synthetic listener failure");
    });

    await expect(
      session.signIn({ email: "a@example.com", password: "x" }),
    ).rejects.toThrow("Synthetic listener failure");

    expect(session.getSnapshot()).toMatchObject({ status: "signed-in" });
  });
});
