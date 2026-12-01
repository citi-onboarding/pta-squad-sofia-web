import { createHash } from "node:crypto";

import { afterEach, describe, expect, it, vi } from "vitest";

import { browserDigest, browserStorage } from "./browser-capabilities";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("browser capabilities", () => {
  it("gives the session storage of the tab", () => {
    expect(browserStorage()).toBe(window.sessionStorage);
  });

  it("gives no storage when the browser refuses even to show it", () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("Storage is blocked.", "SecurityError");
    });

    expect(browserStorage()).toBeUndefined();
  });

  it("computes SHA-256 where the browser can", async () => {
    const hash = await browserDigest()?.(new TextEncoder().encode("text"));

    expect(Buffer.from(hash ?? new ArrayBuffer(0)).toString("hex")).toBe(
      createHash("sha256").update("text").digest("hex"),
    );
  });

  it.each([
    ["no crypto", undefined],
    ["no subtle crypto", {}],
  ])("gives no digest with %s", (_case, crypto) => {
    vi.stubGlobal("crypto", crypto);

    expect(browserDigest()).toBeUndefined();
  });
});
