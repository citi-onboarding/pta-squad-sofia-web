import { beforeEach, describe, expect, it } from "vitest";

import { createSessionStorage } from "../session/session-storage";
import { BLOCKED_STORAGES } from "./auth-api";

const KEY = "distrilux.session";
const NOW = new Date("2026-12-01T12:00:00.000Z");
const STORED = {
  refreshToken: "fictitious-refresh-token",
  refreshTokenExpiresAt: "2026-12-08T12:00:00.000Z",
};

function create() {
  return createSessionStorage({
    storage: window.sessionStorage,
    now: () => NOW,
  });
}

describe("session storage", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("reads nothing when there is no stored session", () => {
    expect(create().read()).toBeNull();
  });

  it("keeps what it writes for the next page load", () => {
    create().write(STORED);

    expect(create().read()).toEqual(STORED);
  });

  it("writes only the refresh token and its expiry, under one key", () => {
    const issued = {
      ...STORED,
      accessToken: "fictitious-access-token",
      user: { name: "Patricia Seller" },
    };

    create().write(issued);

    expect(Object.keys(window.sessionStorage)).toEqual([KEY]);
    expect(JSON.parse(window.sessionStorage.getItem(KEY) ?? "")).toEqual(
      STORED,
    );
    expect(window.localStorage).toHaveLength(0);
  });

  it("removes the stored session", () => {
    const sessionStorage = create();
    sessionStorage.write(STORED);

    sessionStorage.clear();

    expect(window.sessionStorage).toHaveLength(0);
  });

  it.each(BLOCKED_STORAGES)(
    "reads nothing and never throws when the storage %s",
    (_case, storage) => {
      const sessionStorage = createSessionStorage({ storage, now: () => NOW });

      sessionStorage.write(STORED);
      expect(sessionStorage.read()).toBeNull();
      sessionStorage.clear();
    },
  );

  it.each([
    ["text that is not JSON", "not-json"],
    ["another type", JSON.stringify("token")],
    [
      "no refresh token",
      JSON.stringify({ ...STORED, refreshToken: undefined }),
    ],
    ["an empty refresh token", JSON.stringify({ ...STORED, refreshToken: "" })],
    [
      "a refresh token longer than the API accepts",
      JSON.stringify({ ...STORED, refreshToken: "x".repeat(513) }),
    ],
    [
      "an invalid expiry",
      JSON.stringify({ ...STORED, refreshTokenExpiresAt: "tomorrow" }),
    ],
    [
      "an expiry that has passed",
      JSON.stringify({
        ...STORED,
        refreshTokenExpiresAt: "2026-12-01T11:59:59.999Z",
      }),
    ],
    [
      "an expiry at this moment",
      JSON.stringify({ ...STORED, refreshTokenExpiresAt: NOW.toISOString() }),
    ],
  ])("removes and ignores a stored session with %s", (_case, value) => {
    window.sessionStorage.setItem(KEY, value);

    expect(create().read()).toBeNull();
    expect(window.sessionStorage.getItem(KEY)).toBeNull();
  });
});
