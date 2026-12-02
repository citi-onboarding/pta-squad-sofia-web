import { describe, expect, it } from "vitest";

import { formatCents } from "./money";

// Intl separates the currency with a no-break space, so "R$" never ends a line.
const NBSP = " ";

describe("formatCents", () => {
  it.each([
    [2_200_000, `R$${NBSP}22.000,00`],
    [0, `R$${NBSP}0,00`],
    [1, `R$${NBSP}0,01`],
    [-150_000, `-R$${NBSP}1.500,00`],
  ])("shows %i cents as %s", (cents, reais) => {
    expect(formatCents(cents)).toBe(reais);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects %s, which is not a whole number of cents (RN-13)",
    (cents) => {
      expect(() => formatCents(cents)).toThrow(RangeError);
    },
  );
});
