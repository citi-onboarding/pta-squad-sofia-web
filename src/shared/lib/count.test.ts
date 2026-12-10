import { describe, expect, it } from "vitest";

import { countOf, formatCount } from "./count";

describe("counts", () => {
  it("groups thousands as in pt-BR", () => {
    expect(formatCount(1200)).toBe("1.200");
  });

  it.each([
    [0, "0 linhas"],
    [1, "1 linha"],
    [1200, "1.200 linhas"],
  ])("writes %i with its word", (value, text) => {
    expect(countOf(value, "linha", "linhas")).toBe(text);
  });
});
