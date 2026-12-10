import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChangePasswordForm } from "../components/change-password-form";
import { createTestClient, json, simulateRoute } from "./auth-api";

// Spec: access — "Mandatory password change" and "Change password for every
// role".
const CURRENT = "Temporaria-2026";
const NEW = "Nova-Senha-2026";

function setUp({ pending = false } = {}) {
  const refreshUser = vi.fn(() => Promise.resolve());
  const onDone = vi.fn();
  render(
    <ChangePasswordForm
      client={createTestClient()}
      refreshUser={refreshUser}
      pending={pending}
      onDone={onDone}
    />,
  );
  const field = (name: string) => screen.getByLabelText(name, { exact: true });
  return {
    refreshUser,
    onDone,
    field,
    async fill({
      current = CURRENT,
      next = NEW,
      again,
    }: { current?: string; next?: string; again?: string } = {}) {
      again ??= next;
      const user = userEvent.setup();
      if (current) await user.type(field("Senha atual"), current);
      if (next) await user.type(field("Nova senha"), next);
      if (again) await user.type(field("Repita a nova senha"), again);
      return user;
    },
    submit: () =>
      userEvent.click(screen.getByRole("button", { name: "Trocar senha" })),
  };
}

const NO_CONTENT = () => new Response(null, { status: 204 });

describe("ChangePasswordForm", () => {
  it("shows each rule of the policy as pending and meets it while the person types", async () => {
    const { fill } = setUp();
    const rules = () =>
      screen.getAllByRole("listitem").map((item) => item.textContent);

    expect(rules()).toHaveLength(5);
    expect(screen.getByText(/pelo menos 10 caracteres/)).toHaveTextContent(
      "não atendida",
    );

    await fill({ current: "", next: NEW, again: "" });

    for (const item of screen.getAllByRole("listitem")) {
      expect(item).toHaveTextContent("atendida");
      expect(item).not.toHaveTextContent("não atendida");
    }
  });

  it("sends both passwords and asks the session to read the person again", async () => {
    const calls = simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit, refreshUser } = setUp();
    await fill();

    await submit();

    await waitFor(() => expect(refreshUser).toHaveBeenCalledTimes(1));
    expect(calls[0]?.body).toEqual({
      currentPassword: CURRENT,
      newPassword: NEW,
    });
  });

  it("sends a person with a pending change on, once the change is done", async () => {
    simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit, onDone } = setUp({ pending: true });
    await fill();

    await submit();

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("confirms a voluntary change and erases the fields", async () => {
    simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit, field, onDone } = setUp();
    await fill();

    await submit();

    expect(await screen.findByText("Senha alterada.")).toBeInTheDocument();
    expect(field("Senha atual")).toHaveValue("");
    expect(field("Nova senha")).toHaveValue("");
    expect(field("Repita a nova senha")).toHaveValue("");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("does not call the API when the two new passwords differ", async () => {
    const calls = simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit } = setUp();
    await fill({ again: "Outra-Senha-2026" });

    await submit();

    expect(screen.getByText("As senhas não são iguais.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("does not call the API when the new password breaks the policy", async () => {
    const calls = simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit } = setUp();
    await fill({ next: "curta" });

    await submit();

    expect(
      screen.getByText("A nova senha não segue as regras."),
    ).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("does not call the API when the new password equals the current one", async () => {
    const calls = simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit } = setUp();
    await fill({ current: NEW, next: NEW });

    await submit();

    expect(
      screen.getByText("A nova senha precisa ser diferente da atual."),
    ).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("asks for the current password", async () => {
    const calls = simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const { fill, submit } = setUp();
    await fill({ current: "" });

    await submit();

    expect(screen.getByText("Digite a senha atual.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("shows the message of the API, erases the passwords, and stays", async () => {
    simulateRoute(
      "post",
      "api/v1/auth/password",
      json(
        { status: 400, title: "Bad Request", detail: "Senha atual incorreta." },
        400,
      ),
    );
    const { fill, submit, field, onDone, refreshUser } = setUp({
      pending: true,
    });
    await fill();

    await submit();

    expect(
      await screen.findByText("Senha atual incorreta."),
    ).toBeInTheDocument();
    expect(field("Senha atual")).toHaveValue("");
    expect(field("Nova senha")).toHaveValue("");
    expect(field("Repita a nova senha")).toHaveValue("");
    expect(onDone).not.toHaveBeenCalled();
    expect(refreshUser).not.toHaveBeenCalled();
  });

  it("tells that it could not change when the API gives no message", async () => {
    simulateRoute("post", "api/v1/auth/password", json({ status: 500 }, 500));
    const { fill, submit } = setUp();
    await fill();

    await submit();

    expect(
      await screen.findByText("Não foi possível trocar a senha agora."),
    ).toBeInTheDocument();
  });
});

describe("ChangePasswordForm — the person cannot be read again", () => {
  it("tells to sign in again instead of sending a person with a pending change to a screen that bounces back", async () => {
    simulateRoute("post", "api/v1/auth/password", NO_CONTENT);
    const onDone = vi.fn();
    render(
      <ChangePasswordForm
        client={createTestClient()}
        refreshUser={() => Promise.reject(new Error("offline"))}
        pending
        onDone={onDone}
      />,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Senha atual"), CURRENT);
    await user.type(screen.getByLabelText("Nova senha"), NEW);
    await user.type(screen.getByLabelText("Repita a nova senha"), NEW);

    await user.click(screen.getByRole("button", { name: "Trocar senha" }));

    expect(
      await screen.findByText(
        "Senha alterada. Não foi possível continuar: saia e entre de novo.",
      ),
    ).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });
});
