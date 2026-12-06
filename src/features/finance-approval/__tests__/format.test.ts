import { describe, expect, it } from "vitest";

import {
  checkText,
  formatCents,
  formatDay,
  formatDayTime,
} from "../lib/format";

describe("format", () => {
  it("shows dates in Recife", () => {
    // 23:59:59 in Recife is 02:59:59 of the next day in UTC.
    expect(formatDay("2025-12-10T02:59:59.000Z")).toBe("09/12");
    expect(formatDayTime("2025-12-05T19:00:00.000Z")).toBe("05/12, 16:00");
  });

  it("shows money from cents", () => {
    // Intl puts a no-break space after "R$".
    expect(formatCents(2_350_000)).toBe("R$ 23.500,00");
  });

  it("asks for 10 to 500 characters, without the spaces at the ends", () => {
    expect(checkText("  curto   ")).toBe("Escreva pelo menos 10 caracteres.");
    expect(checkText("x".repeat(501))).toBe(
      "Escreva no máximo 500 caracteres.",
    );
    expect(checkText("  dez letras  ")).toBeUndefined();
  });
});
