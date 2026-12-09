import { describe, expect, it } from "vitest";

import {
  formatCalendarDate,
  formatRecifeDate,
  formatRecifeDayTime,
  parseAbsolute,
  parseWallClock,
} from "./datetime";

describe("parseWallClock", () => {
  it("preserves calendar fields independently of the machine timezone", () => {
    expect(parseWallClock("2024-05-10T12:30:45.12")).toBe(
      Date.UTC(2024, 4, 10, 12, 30, 45, 120),
    );
  });

  it("accepts leap days and rejects invalid calendar values", () => {
    expect(parseWallClock("2024-02-29T00:00:00")).toBe(Date.UTC(2024, 1, 29));
    expect(() => parseWallClock("2023-02-29T00:00:00")).toThrow(RangeError);
    expect(() => parseWallClock("2024-01-01T00:00:00Z")).toThrow(TypeError);
  });
});

describe("parseAbsolute", () => {
  it("converts Z and explicit offsets to Unix milliseconds", () => {
    expect(parseAbsolute("2024-01-01T00:00:00Z")).toBe(Date.UTC(2024, 0, 1));
    expect(parseAbsolute("2024-01-01T00:00:00-03:00")).toBe(
      Date.UTC(2024, 0, 1, 3),
    );
  });

  it("rejects missing offsets and invalid calendar values", () => {
    expect(() => parseAbsolute("2024-01-01T00:00:00")).toThrow(TypeError);
    expect(() => parseAbsolute("2024-02-30T00:00:00Z")).toThrow(RangeError);
    expect(() => parseAbsolute("2024-01-01T00:00:00+99:00")).toThrow(
      "absolute date is invalid",
    );
  });
});

describe("formatCalendarDate", () => {
  it("shows a calendar date as dd/mm/aaaa without shifting the day", () => {
    expect(formatCalendarDate("2026-11-20")).toBe("20/11/2026");
    expect(formatCalendarDate("2026-01-01")).toBe("01/01/2026");
    expect(formatCalendarDate("2024-02-29")).toBe("29/02/2024");
  });

  it("rejects dates that do not exist", () => {
    expect(() => formatCalendarDate("2026-02-30")).toThrow(RangeError);
    expect(() => formatCalendarDate("2026-13-01")).toThrow(RangeError);
  });

  it("rejects anything other than YYYY-MM-DD", () => {
    for (const value of ["2026-11-20T00:00:00Z", "20/11/2026"]) {
      expect(() => formatCalendarDate(value)).toThrow(
        new TypeError("Calendar dates must use YYYY-MM-DD."),
      );
    }
  });
});

// S2-09 (my-orders): absolute API dates shown in the Recife time zone (UTC-3).
describe("formatRecifeDate", () => {
  it("shows the day in Recife, which can be the day before in UTC", () => {
    expect(formatRecifeDate("2026-12-01T12:10:00.000Z")).toBe("01/12/2026");
    expect(formatRecifeDate("2026-12-02T02:30:00Z")).toBe("01/12/2026");
  });

  it("refuses a date without a time zone", () => {
    expect(() => formatRecifeDate("2026-12-01T12:10:00")).toThrow(TypeError);
  });
});

describe("formatRecifeDayTime", () => {
  it("shows day/month and the time in Recife", () => {
    expect(formatRecifeDayTime("2026-12-01T12:10:00.000Z")).toBe("01/12 09:10");
    expect(formatRecifeDayTime("2026-12-02T02:05:00Z")).toBe("01/12 23:05");
  });

  it("refuses a date without a time zone", () => {
    expect(() => formatRecifeDayTime("2026-12-01T12:10:00")).toThrow(TypeError);
  });
});
