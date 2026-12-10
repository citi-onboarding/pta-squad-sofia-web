import { describe, expect, it } from "vitest";

import { centsToReais, parseReais } from "../components/reais";

// Spec: contracts — "Save and discard a proposal": the volume in reais goes
// as integer cents (RN-13).
describe("parseReais", () => {
  it.each([
    ["15.000,00", 1_500_000],
    ["15000", 1_500_000],
    ["1.234,56", 123_456],
    ["1234,5", 123_450],
    ["0", 0],
    [" 2.000,10 ", 200_010],
    ["R$ 1.234,56", 123_456],
  ])("reads %s as %i cents", (text, cents) => {
    expect(parseReais(text)).toEqual({ kind: "cents", cents });
  });

  it.each([[""], ["   "]])("reads %j as empty", (text) => {
    expect(parseReais(text)).toEqual({ kind: "empty" });
  });

  it.each([
    ["15.000,999"],
    ["abc"],
    ["-10"],
    ["1,234.56"],
    ["12.34"],
    ["1.2345,00"],
    ["21.474.836,48"],
  ])("refuses %s", (text) => {
    expect(parseReais(text)).toEqual({ kind: "invalid" });
  });
});

describe("centsToReais", () => {
  it.each([
    [1_500_000, "15.000,00"],
    [123_456, "1.234,56"],
    [5, "0,05"],
  ])("writes %i cents as %s", (cents, text) => {
    expect(centsToReais(cents)).toBe(text);
  });
});
