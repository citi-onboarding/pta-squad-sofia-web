import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "../components/login-form";
import type { Session, SignInResult } from "../session/session";

const MINUTE = 60 * 1000;
// Each message is a title and, when there is one, a sentence.
const REFUSED = "E-mail ou senha incorretos.";
const TOO_MANY = "Muitas tentativas.";
const TOO_MANY_SENTENCE = "Aguarde 15 minutos e tente de novo.";
const UNAVAILABLE = "Não foi possível entrar agora.";
const UNAVAILABLE_SENTENCE = "Tente de novo em instantes.";
const EXPIRED = "Sua sessão expirou";
const EXPIRED_SENTENCE = "Entre de novo para continuar.";
const EMAIL = "patricia@example.com";
const PASSWORD = " Fictitious#Pass1 ";

function setUp({ timeLeft = 15 * MINUTE, expired = false } = {}) {
  const signIn = vi.fn<Session["signIn"]>();
  render(
    <LoginForm
      session={{ signIn, tooManyAttemptsTimeLeft: () => timeLeft }}
      expired={expired}
    />,
  );
  return { signIn };
}

const email = () =>
  screen.getByLabelText<HTMLInputElement>("E-mail de trabalho");
const password = () => screen.getByLabelText<HTMLInputElement>("Senha");
const button = () => screen.getByRole("button", { name: /^Entra/ });
const toggle = () => screen.getByRole("button", { name: /senha$/ });
const form = () => button().closest("form") as HTMLFormElement;

function fill(address = EMAIL, secret = PASSWORD) {
  fireEvent.change(email(), { target: { value: address } });
  fireEvent.change(password(), { target: { value: secret } });
}

async function submit() {
  await act(async () => {
    fireEvent.submit(form());
    await Promise.resolve();
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("LoginForm", () => {
  it("signs in with the email without spaces and the password as typed", async () => {
    const { signIn } = setUp();
    signIn.mockResolvedValue("signed-in");
    fill(`  ${EMAIL} `);

    await submit();

    expect(signIn.mock.calls).toEqual([[{ email: EMAIL, password: PASSWORD }]]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("works with the keyboard alone, from the email", async () => {
    const user = userEvent.setup();
    const { signIn } = setUp();
    signIn.mockResolvedValue("refused");
    expect(email()).toHaveFocus();

    await user.keyboard(EMAIL);
    await user.tab();
    expect(password()).toHaveFocus();
    await user.keyboard("wrong{Enter}");

    expect(signIn).toHaveBeenCalledTimes(1);
    expect(password()).toHaveFocus();
    await user.tab();
    expect(toggle()).toHaveFocus();
    await user.tab();
    expect(button()).toHaveFocus();
  });

  // A wrong password asks for attention; what blocks the person is an error.
  it.each<[SignInResult, "status" | "alert", string, string, string, string]>([
    ["refused", "status", "warning", REFUSED, "", "attention"],
    [
      "too-many-attempts",
      "alert",
      "clock",
      TOO_MANY,
      TOO_MANY_SENTENCE,
      "error",
    ],
  ])(
    "on %s shows only its message with the role %s and the %s icon, erases the password, and keeps the email",
    async (result, role, icon, title, sentence, tone) => {
      const { signIn } = setUp();
      signIn.mockResolvedValue(result);
      fill();

      await submit();

      const message = screen.getByRole(role);
      expect(message.textContent).toBe(title + sentence);
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(message.querySelector("svg")).toHaveAttribute("data-icon", icon);
      expect(message).toHaveAttribute("data-tone", tone);
      expect(password()).toHaveValue("");
      expect(email()).toHaveValue(EMAIL);
      expect(password()).toHaveFocus();
      expect(button()).toBeEnabled();
    },
  );

  it("keeps what was typed when the service is unavailable", async () => {
    const { signIn } = setUp();
    signIn.mockResolvedValue("unavailable");
    fill();

    await submit();

    expect(screen.getByRole("alert").textContent).toBe(
      UNAVAILABLE + UNAVAILABLE_SENTENCE,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-tone", "error");
    expect(email()).toHaveValue(EMAIL);
    expect(password()).toHaveValue(PASSWORD);
  });

  it("shows nothing of an unexpected failure, and can try again", async () => {
    const { signIn } = setUp();
    signIn.mockRejectedValueOnce(new Error("secret-detail"));
    fill();

    await submit();

    expect(screen.getByRole("alert").textContent).toBe(
      UNAVAILABLE + UNAVAILABLE_SENTENCE,
    );
    expect(document.body).not.toHaveTextContent("secret-detail");
    signIn.mockResolvedValue("signed-in");
    await submit();
    expect(signIn).toHaveBeenCalledTimes(2);
  });

  it.each(["", "patricia", "patricia@", "a b@example.com"])(
    "does not call the API with the email %j",
    async (address) => {
      const { signIn } = setUp();
      fill(address);

      await submit();

      expect(signIn).not.toHaveBeenCalled();
      expect(email()).toBeInvalid();
      expect(email()).toHaveAccessibleDescription("Digite um e-mail válido.");
      expect(email()).toHaveFocus();
      expect(password()).not.toBeInvalid();
      expect(password()).toHaveValue(PASSWORD);
    },
  );

  it("does not call the API without a password", async () => {
    const { signIn } = setUp();
    fill(EMAIL, "");

    await submit();

    expect(signIn).not.toHaveBeenCalled();
    expect(password()).toHaveAccessibleDescription("Digite a sua senha.");
    expect(password()).toHaveFocus();
    expect(email()).not.toBeInvalid();
  });

  it("points to the first field when both are wrong", async () => {
    setUp();
    fill("", "");

    await submit();

    expect(email()).toBeInvalid();
    expect(password()).toBeInvalid();
    expect(email()).toHaveFocus();
  });

  it("clears the field messages when they are fixed", async () => {
    const { signIn } = setUp();
    signIn.mockResolvedValue("signed-in");
    fill("", "");
    await submit();
    fill();

    await submit();

    expect(email()).not.toBeInvalid();
    expect(password()).not.toBeInvalid();
  });

  it("calls the API once while it has not answered", async () => {
    const { signIn } = setUp();
    let answer: (result: SignInResult) => void = () => undefined;
    signIn.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    fill();

    await submit();
    await submit();

    expect(signIn).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveAccessibleName("Entrando…");
    await act(async () => {
      answer("refused");
      await Promise.resolve();
    });
    expect(button()).toHaveAccessibleName("Entrar no portal");
    expect(button()).not.toHaveAttribute("aria-busy");
  });

  it("removes the message while a new attempt has no result", async () => {
    const { signIn } = setUp();
    signIn.mockResolvedValueOnce("refused");
    fill();
    await submit();
    expect(screen.getByRole("status")).toBeInTheDocument();
    signIn.mockReturnValue(new Promise(() => undefined));
    fill();

    await submit();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(REFUSED)).not.toBeInTheDocument();
  });

  it("shows the expired-session message until a new attempt", async () => {
    const { signIn } = setUp({ expired: true });
    expect(screen.getByText(EXPIRED)).toBeInTheDocument();
    signIn.mockResolvedValue("refused");
    fill();

    await submit();

    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
    expect(screen.getByText(REFUSED)).toBeInTheDocument();
  });

  it("does not show the expired-session message otherwise", () => {
    setUp();

    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
  });

  it("removes the too-many-attempts message when its time ends", async () => {
    vi.useFakeTimers();
    const { signIn } = setUp({ timeLeft: 4 * MINUTE });
    signIn.mockResolvedValue("too-many-attempts");
    fill();
    await submit();

    act(() => vi.advanceTimersByTime(4 * MINUTE - 1));
    expect(screen.getByText(TOO_MANY)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));

    expect(screen.queryByText(TOO_MANY)).not.toBeInTheDocument();
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("keeps the other messages", async () => {
    vi.useFakeTimers();
    const { signIn } = setUp({ timeLeft: 0 });
    signIn.mockResolvedValue("refused");
    fill();
    await submit();

    act(() => vi.advanceTimersByTime(60 * MINUTE));

    expect(screen.getByText(REFUSED)).toBeInTheDocument();
  });

  it("shows an example of the email", () => {
    setUp();

    expect(email()).toHaveAttribute("placeholder", "nome@distrilux.com.br");
  });

  it("shows the expired session as information with a clock", () => {
    setUp({ expired: true });

    const message = screen.getByRole("status");
    expect(message).toHaveAttribute("data-tone", "info");
    expect(message.textContent).toBe(EXPIRED + EXPIRED_SENTENCE);
    expect(message.querySelector("svg")).toHaveAttribute("data-icon", "clock");
  });

  it("shows and hides the password without sending the form", async () => {
    const user = userEvent.setup();
    const { signIn } = setUp();
    fill();
    expect(toggle()).toHaveAccessibleName("Mostrar senha");
    expect(toggle()).toHaveTextContent("Mostrar");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle());

    expect(password()).toHaveAttribute("type", "text");
    expect(password()).toHaveValue(PASSWORD);
    expect(toggle()).toHaveAccessibleName("Ocultar senha");
    expect(toggle()).toHaveTextContent("Ocultar");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");

    toggle().focus();
    await user.keyboard("{Enter}");
    expect(password()).toHaveAttribute("type", "password");
    await user.keyboard(" ");
    expect(password()).toHaveAttribute("type", "text");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("never sends what was typed in the URL", () => {
    setUp();

    expect(form()).toHaveAttribute("method", "post");
  });

  it("lets the password manager fill the fields, and hides the password", () => {
    setUp();

    expect(email()).toHaveAttribute("autocomplete", "username");
    expect(password()).toHaveAttribute("autocomplete", "current-password");
    expect(password()).toHaveAttribute("type", "password");
  });

  it("says which fields have something typed, never what", async () => {
    const onFilledChange = vi.fn();
    render(
      <LoginForm
        session={{ signIn: vi.fn(), tooManyAttemptsTimeLeft: () => 0 }}
        expired={false}
        onFilledChange={onFilledChange}
      />,
    );
    const user = userEvent.setup();

    await user.type(email(), "p");
    expect(onFilledChange).toHaveBeenLastCalledWith({
      email: true,
      password: false,
    });
    await user.type(password(), "x");
    expect(onFilledChange).toHaveBeenLastCalledWith({
      email: true,
      password: true,
    });
    await user.clear(email());
    expect(onFilledChange).toHaveBeenLastCalledWith({
      email: false,
      password: true,
    });
    expect(JSON.stringify(onFilledChange.mock.calls)).not.toContain("x");
  });

  it("empties the password's half after a refusal", async () => {
    const onFilledChange = vi.fn();
    const signIn = vi.fn<Session["signIn"]>().mockResolvedValue("refused");
    render(
      <LoginForm
        session={{ signIn, tooManyAttemptsTimeLeft: () => 0 }}
        expired={false}
        onFilledChange={onFilledChange}
      />,
    );
    const user = userEvent.setup();
    await user.type(email(), EMAIL);
    await user.type(password(), "wrong");

    await submit();

    expect(onFilledChange).toHaveBeenLastCalledWith({
      email: true,
      password: false,
    });
  });
});
