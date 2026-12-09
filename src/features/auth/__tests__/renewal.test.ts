import { HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BLOCKED_STORAGES, json, rejectionOf, SESSION, USER } from "./auth-api";
import {
  deferred,
  MINUTE,
  renewed,
  SECOND,
  setUpSession,
  simulateRenewals,
  storedRefreshToken,
  storeSession,
  unauthorized,
} from "./session-harness";

const EXPIRY = 15 * MINUTE;
const EXPIRED = { status: "signed-out", reason: "expired" };

const FAILURES: [string, () => Response][] = [
  ["429", json({ status: 429 }, 429)],
  ["500", json({ status: 500 }, 500)],
  ["400", json({ status: 400 }, 400)],
  ["no network", () => HttpResponse.error()],
  ["an unexpected answer", json({ ...SESSION, user: undefined })],
];

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Timers the session could renew by. The API client's own timeout (10 seconds)
// and the immediate ones of the test tools are not.
function recordTimers() {
  const timeout = vi.spyOn(globalThis, "setTimeout");
  const interval = vi.spyOn(globalThis, "setInterval");
  return {
    scheduled: () =>
      [...timeout.mock.calls, ...interval.mock.calls]
        .map(([, wait]) => wait ?? 0)
        .filter((wait) => wait >= SECOND && wait !== 10 * SECOND),
  };
}

describe("renewal on demand", () => {
  it("gives the access token to every call", async () => {
    const { authorization, signIn } = setUpSession();
    await signIn();

    expect(await authorization()).toBe(`Bearer ${SESSION.accessToken}`);
  });

  it("gives no token and renews nothing without a session", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization } = setUpSession();

    expect(await authorization()).toBeNull();
    expect(renewals).toHaveLength(0);
  });

  it("renews first when the access token has 20 seconds left", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();

    moveTo(EXPIRY - 20 * SECOND);

    expect(await authorization()).toBe("Bearer access-token-1");
    expect(renewals.map((call) => call.body)).toEqual([
      { refreshToken: SESSION.refreshToken },
    ]);
    expect(renewals[0]?.authorization).toBeNull();
  });

  it.each([
    ["exactly 30 seconds", EXPIRY - 30 * SECOND, 0],
    ["a little less than 30 seconds", EXPIRY - 30 * SECOND + 1, 1],
    ["no time", EXPIRY, 1],
  ])("decides by the time left: %s", async (_case, elapsed, expected) => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();

    moveTo(elapsed);
    await authorization();

    expect(renewals).toHaveLength(expected);
  });

  it("shares one renewal among three simultaneous calls", async () => {
    const renewals = simulateRenewals(json(renewed(1)), json(renewed(2)));
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();
    moveTo(EXPIRY);

    const tokens = await Promise.all([
      authorization(),
      authorization(),
      authorization(),
    ]);

    expect(tokens).toEqual(Array(3).fill("Bearer access-token-1"));
    expect(renewals).toHaveLength(1);
  });

  it("uses the renewed refresh token in the next renewal and after a reload", async () => {
    const renewals = simulateRenewals(
      json({ ...renewed(1), accessTokenExpiresAt: "2026-12-01T12:30:00.000Z" }),
      json(renewed(2)),
    );
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();
    moveTo(EXPIRY);
    await authorization();
    expect(storedRefreshToken()).toBe("refresh-token-1");

    moveTo(30 * MINUTE);
    await authorization();

    expect(renewals[1]?.body).toEqual({ refreshToken: "refresh-token-1" });
    expect(storedRefreshToken()).toBe("refresh-token-2");
  });

  it("renews once per call, without repeating, when the clock is ahead", async () => {
    const renewals = simulateRenewals(json(SESSION));
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();

    moveTo(60 * MINUTE);

    expect(await authorization()).toBe(`Bearer ${SESSION.accessToken}`);
    expect(renewals).toHaveLength(1);
  });

  it.each([
    ["sign-in", false],
    ["a reload and a renewal", true],
  ])("schedules nothing after %s", async (_case, reload) => {
    const timers = recordTimers();
    const renewals = simulateRenewals(json(renewed(1)));
    if (reload) storeSession();
    const { authorization, session, signIn } = setUpSession();

    await (reload ? session.restore() : signIn());

    expect(await authorization()).not.toBeNull();
    expect(timers.scheduled()).toEqual([]);
    expect(renewals).toHaveLength(reload ? 1 : 0);
  });

  it("does not renew by itself when 20 minutes pass without a call", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, moveTo, signIn } = setUpSession();
    await signIn();

    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    moveTo(20 * MINUTE);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    vi.useRealTimers();
    expect(renewals).toHaveLength(0);

    await authorization();
    expect(renewals).toHaveLength(1);
  });

  it("erases the data before using another role answered by the renewal", async () => {
    const promoted = { ...USER, role: "SALES_MANAGER" };
    simulateRenewals(json({ ...renewed(1), user: promoted }));
    const { authorization, clearData, moveTo, session, signIn } =
      setUpSession();
    await signIn();
    moveTo(EXPIRY);
    const events: unknown[] = [];
    clearData.mockImplementation(() => events.push("cleared"));
    session.subscribe(() => events.push(session.getSnapshot()));

    await authorization();

    expect(events).toEqual([
      "cleared",
      { status: "signed-in", user: promoted },
    ]);
  });

  it("keeps the data when the renewal answers the same role", async () => {
    simulateRenewals(json(renewed(1)));
    const { authorization, clearData, moveTo, signIn } = setUpSession();
    await signIn();
    moveTo(EXPIRY);

    await authorization();

    expect(clearData).not.toHaveBeenCalled();
  });

  it.each(BLOCKED_STORAGES.slice(1))(
    "renews from memory when the storage %s",
    async (_case, storage) => {
      const renewals = simulateRenewals(json(renewed(1)));
      const { authorization, moveTo, signIn } = setUpSession({ storage });
      await signIn();
      moveTo(EXPIRY);

      expect(await authorization()).toBe("Bearer access-token-1");
      expect(renewals).toHaveLength(1);
    },
  );

  it.each(FAILURES)(
    "keeps the session and tells the caller when a renewal fails with %s",
    async (_case, failure) => {
      const renewals = simulateRenewals(failure, json(renewed(1)));
      const { authorization, clearData, moveTo, session, signIn } =
        setUpSession();
      await signIn();
      moveTo(EXPIRY);

      await rejectionOf(authorization());

      expect(session.getSnapshot()).toEqual({
        status: "signed-in",
        user: USER,
      });
      expect(storedRefreshToken()).toBe(SESSION.refreshToken);
      expect(clearData).not.toHaveBeenCalled();
      expect(await authorization()).toBe("Bearer access-token-1");
      expect(renewals).toHaveLength(2);
    },
  );

  it("ends the session when the renewal is refused", async () => {
    simulateRenewals(unauthorized);
    const { authorization, clearData, moveTo, session, signIn } =
      setUpSession();
    await signIn();
    moveTo(EXPIRY);

    await rejectionOf(authorization());

    expect(session.getSnapshot()).toEqual(EXPIRED);
    expect(storedRefreshToken()).toBeNull();
    expect(clearData).toHaveBeenCalledTimes(1);
    expect(await authorization()).toBeNull();
  });

  it("forgets the expired reason after signing in again", async () => {
    simulateRenewals(unauthorized);
    const { authorization, moveTo, session, signIn } = setUpSession();
    await signIn();
    moveTo(EXPIRY);
    await rejectionOf(authorization());
    expect(session.getSnapshot()).toEqual(EXPIRED);

    await signIn(renewed(1));

    expect(session.getSnapshot()).toEqual({ status: "signed-in", user: USER });
  });
});

describe("reload", () => {
  it("restores the stored session with one renewal", async () => {
    storeSession();
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, session } = setUpSession();

    await Promise.all([session.restore(), session.restore()]);

    expect(session.getSnapshot()).toEqual({ status: "signed-in", user: USER });
    expect(renewals).toHaveLength(1);
    expect(await authorization()).toBe("Bearer access-token-1");
  });

  it("makes a call that comes first wait for the same renewal", async () => {
    storeSession();
    const renewals = simulateRenewals(json(renewed(1)));
    const { authorization, session } = setUpSession();

    const [token] = await Promise.all([authorization(), session.restore()]);

    expect(token).toBe("Bearer access-token-1");
    expect(renewals).toHaveLength(1);
  });

  it("renews nothing when there is nothing to restore", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { session } = setUpSession();

    await session.restore();

    expect(session.getSnapshot()).toEqual({ status: "signed-out" });
    expect(renewals).toHaveLength(0);
  });

  it("does not renew a session that is already open", async () => {
    const renewals = simulateRenewals(json(renewed(1)));
    const { session, signIn } = setUpSession();
    await signIn();

    await session.restore();

    expect(renewals).toHaveLength(0);
  });

  it("ends the stored session when the renewal is refused", async () => {
    storeSession();
    simulateRenewals(unauthorized);
    const { session } = setUpSession();

    await session.restore();

    expect(session.getSnapshot()).toEqual(EXPIRED);
    expect(storedRefreshToken()).toBeNull();
  });

  it.each(FAILURES)(
    "keeps the stored session and can try again after %s",
    async (_case, failure) => {
      storeSession();
      const answer = deferred();
      simulateRenewals(failure, async () => {
        await answer.promise;
        return json(renewed(1))();
      });
      const { session } = setUpSession();

      await session.restore();
      expect(session.getSnapshot()).toEqual({ status: "restore-failed" });
      expect(storedRefreshToken()).toBe(SESSION.refreshToken);

      const again = session.restore();
      expect(session.getSnapshot()).toEqual({ status: "restoring" });
      answer.resolve();
      await again;
      expect(session.getSnapshot()).toEqual({
        status: "signed-in",
        user: USER,
      });
    },
  );
});
