import { describe, expect, it } from "vitest";

describe("e0 proof TC-TEC01.4.3", () => {
  it("fails on purpose to prove CI catches a failing unit test", () => {
    expect(1 + 1).toBe(3);
  });
});
