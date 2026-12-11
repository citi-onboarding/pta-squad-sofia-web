import { screen, waitFor, within, configure } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import type { User } from "../types/user";
import { UserFormDialog } from "../components/user-form-dialog";
import {
  adminUser,
  API_URL,
  client,
  erpSellers,
  sellerUser,
  simulate,
} from "./access-fixtures";
import { renderWithProviders } from "./render";

// The CI runner is slower than a laptop: wait longer for what is async.
configure({ asyncUtilTimeout: 5000 });

// Typing every field is slow under coverage.
vi.setConfig({ testTimeout: 20_000 });

// Spec: access — "User administration screen" (create, edit, ERP seller,
// refused by the API), "Temporary password" and "Own account in the list".
const PASSWORD = "Temporaria-2026";

function serveSellers() {
  simulate("get", "api/v1/admin/erp-sellers", { sellers: erpSellers });
}

// The dialog moves the focus to its first field after it opens. Typing before
// that lands in the wrong field on a slow machine (CI), so wait for it.
async function focusSettled() {
  await waitFor(() => {
    const active = document.activeElement;
    expect(active?.tagName).toBe("INPUT");
    expect(screen.getByRole("dialog")).toContainElement(active as HTMLElement);
  });
}

async function setUp(user: User | null, currentUserId = adminUser.id) {
  serveSellers();
  const onOpenChange = vi.fn();
  const user_ = renderWithProviders(
    <UserFormDialog
      client={client}
      user={user}
      currentUserId={currentUserId}
      open
      onOpenChange={onOpenChange}
    />,
  );
  const dialog = () => within(screen.getByRole("dialog"));
  await focusSettled();
  return { user: user_, dialog, onOpenChange };
}

describe("UserFormDialog — create", () => {
  it("creates a seller with the ERP seller picked from the list and the temporary password", async () => {
    const seen = simulate("post", "api/v1/users", sellerUser, 201);
    const { user, dialog, onOpenChange } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Vendedora Fictícia");
    await user.type(dialog().getByLabelText("E-mail"), "vendedora@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "SELLER");
    await user.selectOptions(
      await dialog().findByLabelText("Vendedor do ERP"),
      "Rui Barbosa",
    );
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(seen.body).toEqual({
      name: "Vendedora Fictícia",
      email: "vendedora@example.com",
      role: "SELLER",
      erpSellerCode: "Rui Barbosa",
      password: PASSWORD,
    });
  });

  it("shows each seller of the ERP with its customer count and the account already using it", async () => {
    const { user, dialog } = await setUp(null);

    await user.selectOptions(dialog().getByLabelText("Perfil"), "SELLER");

    const field = await dialog().findByLabelText("Vendedor do ERP");
    expect(
      within(field).getByRole("option", {
        name: "Rui Barbosa — 3 clientes",
      }),
    ).toBeEnabled();
    expect(
      within(field).getByRole("option", {
        name: "Patrícia Lins — 12 clientes — em uso por Vendedora Fictícia",
      }),
    ).toBeDisabled();
  });

  it("does not offer the ERP seller to roles that are not sellers", async () => {
    const { user, dialog } = await setUp(null);

    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");

    expect(dialog().queryByLabelText("Vendedor do ERP")).toBeNull();
  });

  it("does not call the API for a seller without ERP seller", async () => {
    const calls = vi.fn();
    server.use(
      http.post(`${API_URL}/api/v1/users`, () => {
        calls();
        return HttpResponse.json(sellerUser, { status: 201 });
      }),
    );
    const { user, dialog } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Vendedora Fictícia");
    await user.type(dialog().getByLabelText("E-mail"), "vendedora@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "SELLER");
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    expect(
      dialog().getByText("Escolha o vendedor do ERP."),
    ).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it("lists the broken rules and does not call the API for a password outside the policy", async () => {
    const calls = vi.fn();
    server.use(
      http.post(`${API_URL}/api/v1/users`, () => {
        calls();
        return HttpResponse.json(sellerUser, { status: 201 });
      }),
    );
    const { user, dialog } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Financeiro Fictício");
    await user.type(dialog().getByLabelText("E-mail"), "fin@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.type(dialog().getByLabelText("Senha temporária"), "curta");
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "curta",
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    expect(
      dialog().getByText("A senha temporária não segue as regras."),
    ).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it("shows a sentence in Portuguese for a 409, whatever text the API sends, keeps what was typed and erases the password", async () => {
    simulate(
      "post",
      "api/v1/users",
      {
        status: 409,
        title: "Conflict",
        detail: "A user with this email or ERP seller code already exists.",
      },
      409,
    );
    const { user, dialog, onOpenChange } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Financeiro Fictício");
    await user.type(dialog().getByLabelText("E-mail"), "fin@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    expect(
      await dialog().findByText(
        "Já existe uma conta com este e-mail ou vendedor do ERP.",
      ),
    ).toBeInTheDocument();
    expect(dialog().getByLabelText("E-mail")).toHaveValue("fin@example.com");
    expect(dialog().getByLabelText("Senha temporária")).toHaveValue("");
    expect(dialog().getByLabelText("Repita a senha temporária")).toHaveValue(
      "",
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("UserFormDialog — edit", () => {
  it("sends only what changed", async () => {
    const seen = simulate("patch", `api/v1/users/${sellerUser.id}`, sellerUser);
    const { user, dialog, onOpenChange } = await setUp(sellerUser);

    const name = dialog().getByLabelText("Nome");
    await user.clear(name);
    await user.type(name, "Vendedora Renomeada");
    await user.click(dialog().getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(seen.body).toEqual({ name: "Vendedora Renomeada" });
  });

  it("does not offer the password in the edit", async () => {
    const { dialog } = await setUp(sellerUser);

    expect(dialog().queryByLabelText("Senha temporária")).toBeNull();
    expect(dialog().queryByLabelText("Repita a senha temporária")).toBeNull();
  });

  it("shows the ERP seller of the account as chosen and available to it", async () => {
    const { dialog } = await setUp(sellerUser);

    const field = await dialog().findByLabelText("Vendedor do ERP");
    await waitFor(() => expect(field).toHaveValue("Patrícia Lins"));
    expect(
      within(field).getByRole("option", {
        name: /Patrícia Lins — 12 clientes/,
      }),
    ).toBeEnabled();
  });

  it("keeps the role and the ERP seller out of the body of a seller turned into another role", async () => {
    const seen = simulate("patch", `api/v1/users/${sellerUser.id}`, {
      ...sellerUser,
      role: "FINANCE",
    });
    const { user, dialog } = await setUp(sellerUser);

    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.click(dialog().getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(seen.body).toEqual({ role: "FINANCE" }));
  });

  it("does not call the API when nothing changed", async () => {
    const calls = vi.fn();
    server.use(
      http.patch(`${API_URL}/api/v1/users/${sellerUser.id}`, () => {
        calls();
        return HttpResponse.json(sellerUser);
      }),
    );
    const { user, dialog, onOpenChange } = await setUp(sellerUser);

    await user.click(dialog().getByRole("button", { name: "Salvar" }));

    expect(calls).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the same sentence in Portuguese for a 409 of an edit", async () => {
    simulate(
      "patch",
      `api/v1/users/${sellerUser.id}`,
      {
        status: 409,
        title: "Conflict",
        detail: "A user with this email or ERP seller code already exists.",
      },
      409,
    );
    const { user, dialog } = await setUp(sellerUser);

    await user.clear(dialog().getByLabelText("E-mail"));
    await user.type(dialog().getByLabelText("E-mail"), "outra@example.com");
    await user.click(dialog().getByRole("button", { name: "Salvar" }));

    expect(
      await dialog().findByText(
        "Já existe uma conta com este e-mail ou vendedor do ERP.",
      ),
    ).toBeInTheDocument();
  });

  it("lets the administrator change their own name but not their own role", async () => {
    const { dialog } = await setUp(adminUser);

    expect(dialog().getByLabelText("Nome")).toBeEnabled();
    expect(dialog().getByLabelText("E-mail")).toBeEnabled();
    expect(dialog().getByLabelText("Perfil")).toBeDisabled();
    expect(
      dialog().getByText("Você não pode mudar o seu próprio perfil."),
    ).toBeInTheDocument();
  });
});

describe("UserFormDialog — temporary password typed twice, and cancel", () => {
  it("does not call the API when the two temporary passwords differ", async () => {
    const calls = vi.fn();
    server.use(
      http.post(`${API_URL}/api/v1/users`, () => {
        calls();
        return HttpResponse.json(sellerUser, { status: 201 });
      }),
    );
    const { user, dialog } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Financeiro Fictício");
    await user.type(dialog().getByLabelText("E-mail"), "fin@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      "Outra-Temp-2026",
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    expect(dialog().getByText("As senhas não são iguais.")).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it("blocks Cancelar while the account is being saved", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/users`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return HttpResponse.json(sellerUser, { status: 201 });
      }),
    );
    const { user, dialog } = await setUp(null);

    await user.type(dialog().getByLabelText("Nome"), "Financeiro Fictício");
    await user.type(dialog().getByLabelText("E-mail"), "fin@example.com");
    await user.selectOptions(dialog().getByLabelText("Perfil"), "FINANCE");
    await user.type(dialog().getByLabelText("Senha temporária"), PASSWORD);
    await user.type(
      dialog().getByLabelText("Repita a senha temporária"),
      PASSWORD,
    );
    await user.click(dialog().getByRole("button", { name: "Criar usuário" }));

    await waitFor(() =>
      expect(dialog().getByRole("button", { name: "Cancelar" })).toBeDisabled(),
    );
  });
});

describe("UserFormDialog — the answer does not wait for the lists to reload", () => {
  it("shows the refusal of an edit even while the ERP sellers are being read again", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/api/v1/admin/erp-sellers`, async () => {
        reads += 1;
        // The first read answers; the next ones never do.
        if (reads > 1) await new Promise(() => undefined);
        return HttpResponse.json({ sellers: erpSellers });
      }),
      http.patch(`${API_URL}/api/v1/users/${sellerUser.id}`, () =>
        HttpResponse.json(
          { status: 409, title: "Conflict", detail: "Already exists." },
          { status: 409 },
        ),
      ),
    );
    const onOpenChange = vi.fn();
    const user = renderWithProviders(
      <UserFormDialog
        client={client}
        user={sellerUser}
        currentUserId={adminUser.id}
        open
        onOpenChange={onOpenChange}
      />,
    );
    const dialog = () => within(screen.getByRole("dialog"));
    await dialog().findByLabelText("Vendedor do ERP");
    await focusSettled();

    await user.clear(dialog().getByLabelText("E-mail"));
    await user.type(dialog().getByLabelText("E-mail"), "outra@example.com");
    await user.click(dialog().getByRole("button", { name: "Salvar" }));

    expect(
      await dialog().findByText(
        "Já existe uma conta com este e-mail ou vendedor do ERP.",
      ),
    ).toBeInTheDocument();
  });
});
