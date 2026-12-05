import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  OPENING_ATTRIBUTE,
  OPENING_SEEN_KEY,
  OpeningSplash,
} from "../opening-splash";

function prefersReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce });
}

function renderOverForm() {
  return render(
    <>
      <OpeningSplash />
      <input aria-label="E-mail" autoFocus />
    </>,
  );
}

const splash = () => screen.queryByTestId("opening-splash");

describe("OpeningSplash", () => {
  beforeEach(() => {
    sessionStorage.clear();
    prefersReducedMotion(false);
  });
  afterEach(() => vi.useRealTimers());

  it("shows the opening the first time and leaves by itself in 2.5 s", () => {
    vi.useFakeTimers();
    renderOverForm();

    expect(splash()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2499));
    expect(splash()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(splash()).not.toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveFocus();
  });

  it.each(["{Enter}", " ", "{Escape}"])("ends with %s", async (key) => {
    renderOverForm();

    await userEvent.keyboard(key);

    expect(splash()).not.toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(screen.getByLabelText("E-mail")).toHaveValue("");
  });

  it("ends with a click and with the Pular button", async () => {
    renderOverForm();
    await userEvent.click(screen.getByTestId("opening-splash"));
    expect(splash()).not.toBeInTheDocument();

    sessionStorage.clear();
    renderOverForm();
    await userEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(splash()).not.toBeInTheDocument();
  });

  it("runs once per tab", () => {
    const first = renderOverForm();
    expect(sessionStorage.getItem(OPENING_SEEN_KEY)).toBe("1");
    first.unmount();

    renderOverForm();
    expect(splash()).not.toBeInTheDocument();
  });

  it("does not show with reduced motion", () => {
    prefersReducedMotion(true);
    renderOverForm();

    expect(splash()).not.toBeInTheDocument();
  });

  it("keeps the form reachable behind it and holds no focus", () => {
    renderOverForm();

    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(screen.getByRole("button", { name: "Pular" })).not.toHaveFocus();
    expect(screen.getByTestId("opening-logo")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("marks the page while it runs, so the page plays its part", () => {
    vi.useFakeTimers();
    renderOverForm();

    expect(document.documentElement).toHaveAttribute(OPENING_ATTRIBUTE);
    act(() => vi.advanceTimersByTime(2500));
    expect(document.documentElement).not.toHaveAttribute(OPENING_ATTRIBUTE);
  });
});
