import { screen, waitFor, within, configure } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { TemporaryPasswordDialog } from "../components/temporary-password-dialog";
import { API_URL, client, sellerUser, simulate } from "./access-fixtures";
import { renderWithProviders } from "./render";

// The CI runner is slower than a laptop: wait longer for what is async.
configure({ asyncUtilTimeout: 5000 });

// Typing every field is slow under coverage.
vi.setConfig({ testTimeout: 20_000 });

// Spec: access — "Temporary password".
// The dialog moves the focus to its first field after it opens. Typing before
// that lands in the wrong field on a slow machine (CI), so wait for it.
async function focusSettled() {
  await waitFor(() => {
    const active = document.activeElement;
    expect(active?.tagName).toBe("INPUT");
    expect(screen.getByRole("dialog")).toContainElement(active as HTMLElement);
  });
}

async function setUp() {
  const onOpenChange = vi.fn();
  const user = renderWithProviders(
    <TemporaryPasswordDialog
      client={client}
      user={sellerUser}
      open
      onOpenChange={onOpenChange}
    />,
  );
  const dialog = () => within(screen.getByRole("dialog"));
  await focusSettled();
  return { user, dialog, onOpenChange };
}

describe("TemporaryPasswordDialog", () => {
  it("names the account and sends the password that follows the policy", async () => {
    const seen = simulate(
      "post",
      `api/v1/users/${sellerUser.id}/temporary-password`,
      sellerUser,
    );
    const { user, dialog, onOpenChange } = await setUp();

    expect(
      screen.getByRole("dialog", { name: /Vendedora Fictícia/ }),
    ).toBeInTheDocument();
    await user.type(
      dialog().getByLabelText("Senha temporária"),
      "Nova-Temp-2026",
    );
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "Nova-Temp-2026",
    );
    await user.click(dialog().getByRole("button", { name: "Definir senha" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(seen.body).toEqual({ password: "Nova-Temp-2026" });
  });

  it("lists the broken rules and does not call the API", async () => {
    const calls = vi.fn();
    server.use(
      http.post(
        `${API_URL}/api/v1/users/${sellerUser.id}/temporary-password`,
        () => {
          calls();
          return HttpResponse.json(sellerUser);
        },
      ),
    );
    const { user, dialog } = await setUp();

    await user.type(dialog().getByLabelText("Senha temporária"), "curta");
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "curta",
    );
    await user.click(dialog().getByRole("button", { name: "Definir senha" }));

    expect(
      dialog().getByText("A senha temporária não segue as regras."),
    ).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it("shows a sentence in Portuguese for a 409 and erases the password", async () => {
    simulate(
      "post",
      `api/v1/users/${sellerUser.id}/temporary-password`,
      {
        status: 409,
        title: "Conflict",
        detail: "Cannot set a temporary password for your own account.",
      },
      409,
    );
    const { user, dialog } = await setUp();

    await user.type(
      dialog().getByLabelText("Senha temporária"),
      "Nova-Temp-2026",
    );
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "Nova-Temp-2026",
    );
    await user.click(dialog().getByRole("button", { name: "Definir senha" }));

    expect(
      await dialog().findByText(
        "Não é possível definir uma senha temporária para a sua própria conta.",
      ),
    ).toBeInTheDocument();
    expect(dialog().getByLabelText("Senha temporária")).toHaveValue("");
    expect(dialog().getByLabelText("Repita a senha temporária")).toHaveValue(
      "",
    );
  });
});

describe("TemporaryPasswordDialog — typed twice", () => {
  it("does not call the API when the two passwords differ", async () => {
    const calls = vi.fn();
    server.use(
      http.post(
        `${API_URL}/api/v1/users/${sellerUser.id}/temporary-password`,
        () => {
          calls();
          return HttpResponse.json(sellerUser);
        },
      ),
    );
    const { user, dialog } = await setUp();

    await user.type(
      dialog().getByLabelText("Senha temporária"),
      "Nova-Temp-2026",
    );
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "Outra-Temp-2026",
    );
    await user.click(dialog().getByRole("button", { name: "Definir senha" }));

    expect(dialog().getByText("As senhas não são iguais.")).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });
});
