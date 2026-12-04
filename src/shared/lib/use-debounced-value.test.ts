import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebouncedValue } from "./use-debounced-value";

describe("useDebouncedValue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function renderWith(value: string, delayMs = 300) {
    return renderHook(
      ({ value: current, delayMs: delay }) => useDebouncedValue(current, delay),
      { initialProps: { value, delayMs } },
    );
  }

  it("starts with the first value", () => {
    const { result } = renderWith("ma");

    expect(result.current).toBe("ma");
  });

  it("changes only after the delay without a new change", () => {
    const { result, rerender } = renderWith("ma");

    rerender({ value: "mara", delayMs: 300 });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("ma");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("mara");
  });

  it("restarts the wait on every change, keeping only the last value", () => {
    const { result, rerender } = renderWith("m");

    rerender({ value: "ma", delayMs: 300 });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: "mar", delayMs: 300 });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe("m");

    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe("mar");
  });
});
