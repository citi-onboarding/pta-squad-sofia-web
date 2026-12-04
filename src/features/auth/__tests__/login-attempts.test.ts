import { createHash, webcrypto } from "node:crypto";

import { beforeEach, describe, expect, it } from "vitest";

import { createLoginAttempts } from "../session/login-attempts";
import { BLOCKED_STORAGES } from "./auth-api";

const KEY = "distrilux.login-attempts";
const START = new Date("2026-12-01T12:00:00.000Z");
const MINUTE = 60 * 1000;
const EMAIL = "patricia@example.com";

function sha256(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function digest(data: Uint8Array<ArrayBuffer>) {
  return webcrypto.subtle.digest("SHA-256", data);
}

function stored() {
  const value = window.sessionStorage.getItem(KEY);
  return value === null ? null : (JSON.parse(value) as unknown);
}

function setUp() {
  let current = START;
  const create = () =>
    createLoginAttempts({
      storage: window.sessionStorage,
      now: () => current,
      digest,
    });
  const attempts = create();
  return {
    attempts,
    create,
    moveTo(elapsed: number) {
      current = new Date(START.getTime() + elapsed);
    },
    async refuse(times: number, email = EMAIL) {
      const results: string[] = [];
      for (let index = 0; index < times; index += 1) {
        results.push(await attempts.recordRefusal(email));
      }
      return results;
    },
  };
}

describe("login attempts", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("reports too many attempts only from the fifth refusal in a row", async () => {
    const { refuse } = setUp();

    expect(await refuse(6)).toEqual([
      "refused",
      "refused",
      "refused",
      "refused",
      "too-many-attempts",
      "too-many-attempts",
    ]);
  });

  it("stores only the hash, the count and the fifth refusal time", async () => {
    const { refuse, moveTo } = setUp();

    await refuse(4);
    expect(stored()).toEqual({
      emailHash: sha256(EMAIL),
      count: 4,
      fifthRefusalAt: null,
    });

    moveTo(MINUTE);
    await refuse(1);
    expect(stored()).toEqual({
      emailHash: sha256(EMAIL),
      count: 5,
      fifthRefusalAt: "2026-12-01T12:01:00.000Z",
    });
    expect(Object.keys(window.sessionStorage)).toEqual([KEY]);
    expect(window.localStorage).toHaveLength(0);
  });

  it("keeps the message and its time when refused again", async () => {
    const { refuse, moveTo } = setUp();
    await refuse(5);

    moveTo(15 * MINUTE - 1);

    expect(await refuse(1)).toEqual(["too-many-attempts"]);
    expect(stored()).toMatchObject({ fifthRefusalAt: START.toISOString() });
  });

  it("starts again at one when 15 minutes pass after the fifth refusal", async () => {
    const { refuse, moveTo } = setUp();
    await refuse(5);

    moveTo(15 * MINUTE);

    expect(await refuse(1)).toEqual(["refused"]);
    expect(stored()).toMatchObject({ count: 1, fifthRefusalAt: null });
  });

  it("does not extend the 15 minutes with the refusals during the message", async () => {
    const { refuse, moveTo } = setUp();
    await refuse(5);
    moveTo(14 * MINUTE);
    await refuse(3);

    moveTo(15 * MINUTE);

    expect(await refuse(1)).toEqual(["refused"]);
  });

  it("tells how long the message still lasts", async () => {
    const { attempts, create, moveTo, refuse } = setUp();

    expect(attempts.messageTimeLeft()).toBe(0);
    await refuse(4);
    expect(attempts.messageTimeLeft()).toBe(0);

    await refuse(1);
    expect(attempts.messageTimeLeft()).toBe(15 * MINUTE);

    moveTo(14 * MINUTE);
    await refuse(1);
    expect(attempts.messageTimeLeft()).toBe(MINUTE);
    expect(create().messageTimeLeft()).toBe(MINUTE);

    moveTo(15 * MINUTE);
    expect(attempts.messageTimeLeft()).toBe(0);
    moveTo(20 * MINUTE);
    expect(attempts.messageTimeLeft()).toBe(0);
  });

  it("clears the count", async () => {
    const { attempts, refuse } = setUp();
    await refuse(2);

    attempts.clear();

    expect(stored()).toBeNull();
    expect(await refuse(4)).not.toContain("too-many-attempts");
  });

  it("restarts the count for another email", async () => {
    const { refuse } = setUp();
    await refuse(5);

    expect(await refuse(1, "sergio@example.com")).toEqual(["refused"]);
    expect(stored()).toEqual({
      emailHash: sha256("sergio@example.com"),
      count: 1,
      fifthRefusalAt: null,
    });
    expect(await refuse(1)).toEqual(["refused"]);
  });

  it("counts the same email in other letter case and with spaces", async () => {
    const { refuse } = setUp();
    await refuse(4);

    expect(await refuse(1, "  Patricia@Example.COM ")).toEqual([
      "too-many-attempts",
    ]);
  });

  it("keeps counting after the page is loaded again", async () => {
    const { create, refuse } = setUp();
    await refuse(4);

    expect(await create().recordRefusal(EMAIL)).toBe("too-many-attempts");
  });

  it.each([
    ["text that is not JSON", "not-json"],
    ["another type", JSON.stringify(5)],
    [
      "a negative count",
      JSON.stringify({
        emailHash: sha256(EMAIL),
        count: -1,
        fifthRefusalAt: null,
      }),
    ],
    [
      "an invalid time",
      JSON.stringify({
        emailHash: sha256(EMAIL),
        count: 5,
        fifthRefusalAt: "later",
      }),
    ],
  ])("starts at one over a stored count with %s", async (_case, value) => {
    window.sessionStorage.setItem(KEY, value);
    const { refuse } = setUp();

    expect(await refuse(1)).toEqual(["refused"]);
    expect(stored()).toMatchObject({ count: 1 });
  });

  it.each([
    ["does not exist", undefined],
    ["fails", () => Promise.reject(new Error("Synthetic digest failure"))],
  ])(
    "counts and stores nothing when SHA-256 %s",
    async (_case, unavailable) => {
      const attempts = createLoginAttempts({
        storage: window.sessionStorage,
        now: () => START,
        digest: unavailable,
      });

      for (let index = 0; index < 6; index += 1) {
        expect(await attempts.recordRefusal(EMAIL)).toBe("refused");
      }
      expect(window.sessionStorage).toHaveLength(0);
    },
  );

  it.each(BLOCKED_STORAGES)(
    "counts nothing and never throws when the storage %s",
    async (_case, storage) => {
      const attempts = createLoginAttempts({
        storage,
        now: () => START,
        digest,
      });

      for (let index = 0; index < 6; index += 1) {
        expect(await attempts.recordRefusal(EMAIL)).toBe("refused");
      }
      attempts.clear();
    },
  );
});
