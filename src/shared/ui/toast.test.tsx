import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "./toast";
import { useToast } from "./use-toast";

const SUCCESS = "Pedido enviado";
const FAILURE = "O ERP não respondeu";
const SUCCESS_MS = 2_600;

type ScreenProps = {
  onKeyDown?: (event: KeyboardEvent) => void;
};

function Screen({ onKeyDown }: ScreenProps) {
  const { showSuccess, showFailure } = useToast();

  return (
    <main onKeyDown={onKeyDown}>
      <button onClick={() => showSuccess(SUCCESS)}>success</button>
      <button onClick={() => showSuccess("Rascunho salvo")}>other</button>
      <button onClick={() => showFailure(FAILURE)}>failure</button>
      <button onClick={() => showSuccess("   ")}>blank success</button>
      <button onClick={() => showFailure("")}>blank failure</button>
    </main>
  );
}

function renderScreen(props: ScreenProps = {}) {
  return render(
    <ToastProvider>
      <Screen {...props} />
    </ToastProvider>,
  );
}

function trigger(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// Closing may wait for the end of a transition.
const SETTLE_MS = 100;

function messageText(text: string) {
  return screen.getAllByText(text)[0] as HTMLElement;
}

function expectShown(text: string) {
  expect(screen.queryAllByText(text).length).toBeGreaterThan(0);
}

function expectGone(text: string) {
  advance(SETTLE_MS);
  expect(screen.queryAllByText(text)).toEqual([]);
}

function closeButton() {
  return screen.getByRole("button", { name: "Fechar mensagem" });
}

describe("toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("closes a success message by itself after 2.6 seconds", () => {
    renderScreen();
    trigger("success");

    advance(SUCCESS_MS - 1);
    expectShown(SUCCESS);

    expectGone(SUCCESS);
  });

  it("announces a success message without interrupting, in a named region that already exists", () => {
    renderScreen();
    const region = screen.getByRole("region", { name: "Mensagens" });
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).not.toHaveTextContent(SUCCESS);

    trigger("success");

    expect(within(region).getByText(SUCCESS)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each(["success", "failure"])(
    "does not add a heading to the page for a %s message",
    (name) => {
      renderScreen();
      trigger(name);

      expect(closeButton()).toBeInTheDocument();
      expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    },
  );

  it("announces a failure message as an alert and keeps it open", () => {
    renderScreen();
    trigger("failure");

    advance(10 * 60_000);

    expect(
      within(screen.getByRole("alert")).getByText(FAILURE),
    ).toBeInTheDocument();
  });

  it("waits while the mouse is over the success message and then continues the time it had left", () => {
    renderScreen();
    trigger("success");
    advance(2_000);

    fireEvent.mouseEnter(messageText(SUCCESS));
    advance(60_000);
    expectShown(SUCCESS);

    fireEvent.mouseLeave(messageText(SUCCESS));
    advance(SUCCESS_MS - 2_000 - SETTLE_MS);
    expectShown(SUCCESS);
    advance(SETTLE_MS);
    expectGone(SUCCESS);
  });

  it.each([
    ["success", SUCCESS],
    ["failure", FAILURE],
  ])(
    "offers the X of a %s message to screen readers from the start",
    (name, text) => {
      renderScreen();
      trigger(name);

      expectShown(text);
      expect(closeButton()).toBeInTheDocument();
    },
  );

  it.each([
    ["success", SUCCESS],
    ["failure", FAILURE],
  ])(
    "exposes the text of a %s message to screen readers once",
    (name, text) => {
      renderScreen();
      trigger(name);

      const exposed = screen
        .getAllByText(text)
        .filter((element) => element.closest('[aria-hidden="true"]') === null);
      expect(exposed).toHaveLength(1);
    },
  );

  it("waits while the close button has focus", () => {
    renderScreen();
    trigger("success");

    act(() => closeButton().focus());
    advance(60_000);
    expectShown(SUCCESS);

    act(() => closeButton().blur());
    advance(SUCCESS_MS);
    expectGone(SUCCESS);
  });

  it("keeps waiting for the mouse when the focus leaves first", () => {
    renderScreen();
    trigger("success");

    fireEvent.mouseEnter(messageText(SUCCESS));
    act(() => closeButton().focus());
    act(() => closeButton().blur());
    advance(60_000);

    expectShown(SUCCESS);
  });

  it.each([
    ["success", SUCCESS],
    ["failure", FAILURE],
  ])("closes a %s message with the X", (name, text) => {
    renderScreen();
    trigger(name);

    fireEvent.click(closeButton());

    expectGone(text);
  });

  it.each([
    ["success", SUCCESS],
    ["failure", FAILURE],
  ])("closes a %s message with Esc", (name, text) => {
    renderScreen();
    trigger(name);
    expectShown(text);

    fireEvent.keyDown(screen.getByRole("main"), { key: "Escape" });

    expectGone(text);
  });

  it("marks Esc as used only when it closes a message", () => {
    const usedByToast: boolean[] = [];
    renderScreen({
      onKeyDown: (event) => usedByToast.push(event.isDefaultPrevented()),
    });
    trigger("failure");

    fireEvent.keyDown(screen.getByRole("main"), { key: "Escape" });
    fireEvent.keyDown(screen.getByRole("main"), { key: "Escape" });

    expect(usedByToast).toEqual([true, false]);
  });

  it("keeps Esc used while it is held, and gives it back after it is released", () => {
    const usedByToast: boolean[] = [];
    renderScreen({
      onKeyDown: (event) => usedByToast.push(event.isDefaultPrevented()),
    });
    const page = screen.getByRole("main");
    trigger("failure");

    fireEvent.keyDown(page, { key: "Escape" });
    advance(SETTLE_MS);
    fireEvent.keyDown(page, { key: "Escape", repeat: true });
    fireEvent.keyDown(page, { key: "Escape", repeat: true });
    fireEvent.keyUp(page, { key: "Escape" });
    fireEvent.keyDown(page, { key: "Escape" });

    expect(usedByToast).toEqual([true, true, true, false]);
  });

  it("leaves a held Esc to the page when it did not close a message", () => {
    const usedByToast: boolean[] = [];
    renderScreen({
      onKeyDown: (event) => usedByToast.push(event.isDefaultPrevented()),
    });
    const page = screen.getByRole("main");

    fireEvent.keyDown(page, { key: "Escape" });
    fireEvent.keyDown(page, { key: "Escape", repeat: true });

    expect(usedByToast).toEqual([false, false]);
  });

  it("stays open when Esc cancels a text composition", () => {
    const usedByToast: boolean[] = [];
    renderScreen({
      onKeyDown: (event) => usedByToast.push(event.isDefaultPrevented()),
    });
    trigger("failure");

    fireEvent.keyDown(screen.getByRole("main"), {
      key: "Escape",
      isComposing: true,
    });
    advance(SETTLE_MS);

    expectShown(FAILURE);
    expect(usedByToast).toEqual([false]);
  });

  it("keeps the message open with other keys", () => {
    renderScreen();
    trigger("failure");

    fireEvent.keyDown(screen.getByRole("main"), { key: "Enter" });

    expectShown(FAILURE);
  });

  it("replaces the open message and gives the new one its own time", () => {
    renderScreen();
    trigger("success");
    advance(2_000);

    trigger("other");
    expect(screen.queryAllByText(SUCCESS)).toEqual([]);

    advance(SUCCESS_MS - SETTLE_MS - 1);
    expectShown("Rascunho salvo");
    advance(SETTLE_MS + 1);
    expectGone("Rascunho salvo");
  });

  it("does not close a failure with the time of the success it replaced", () => {
    renderScreen();
    trigger("success");
    trigger("failure");

    advance(SUCCESS_MS * 2);

    expectShown(FAILURE);
    expectGone(SUCCESS);
  });

  it("closes a success that replaces a failure in 2.6 seconds", () => {
    renderScreen();
    trigger("failure");
    trigger("success");
    expectGone(FAILURE);
    expectShown(SUCCESS);

    advance(SUCCESS_MS);

    expectGone(SUCCESS);
  });

  it("does not keep the wait of a message that was replaced under the mouse", () => {
    renderScreen();
    trigger("success");
    fireEvent.mouseEnter(messageText(SUCCESS));

    trigger("other");
    expectShown("Rascunho salvo");
    advance(SUCCESS_MS);

    expectGone("Rascunho salvo");
  });

  it("announces the same text again as a new message", () => {
    renderScreen();
    trigger("success");
    const first = messageText(SUCCESS);
    advance(2_000);

    trigger("success");

    expect(first).not.toBeInTheDocument();
    expectShown(SUCCESS);
    advance(SUCCESS_MS - SETTLE_MS);
    expectShown(SUCCESS);
  });

  it("announces the same failure again as a new alert", () => {
    renderScreen();
    trigger("failure");
    const first = screen.getByRole("alert");

    trigger("failure");

    expect(first).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(FAILURE);
  });

  it.each(["blank success", "blank failure"])(
    "keeps the open message when a %s is sent",
    (name) => {
      renderScreen();
      trigger("failure");

      trigger(name);

      expectShown(FAILURE);
      expect(closeButton()).toBeInTheDocument();
    },
  );

  it.each(["blank success", "blank failure"])(
    "shows nothing for a %s",
    (name) => {
      renderScreen();
      trigger("failure");
      fireEvent.click(closeButton());

      trigger(name);

      expect(
        screen.queryByRole("button", { name: "Fechar mensagem" }),
      ).not.toBeInTheDocument();
    },
  );

  it("does not update the app after it is closed", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const { unmount } = renderScreen();
    trigger("success");
    expectShown(SUCCESS);

    unmount();
    advance(SUCCESS_MS * 2);

    expect(screen.queryAllByText(SUCCESS)).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("says which provider is missing", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => render(<Screen />)).toThrow(
      "useToast must be used inside ToastProvider.",
    );
  });
});
