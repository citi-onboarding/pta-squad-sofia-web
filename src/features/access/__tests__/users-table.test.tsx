import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UsersTable } from "../components/users-table";
import { adminUser, sellerUser } from "./access-fixtures";

// Spec: access — "User administration screen" (list, deactivate, reactivate)
// and "Own account in the list".
const inactive = { ...sellerUser, active: false, mustChangePassword: false };

function setUp(users = [adminUser, sellerUser]) {
  const handlers = {
    onEdit: vi.fn(),
    onTemporaryPassword: vi.fn(),
    onToggleActive: vi.fn(),
  };
  render(
    <UsersTable
      users={users}
      currentUserId={adminUser.id}
      loading={false}
      {...handlers}
    />,
  );
  return handlers;
}

const rowOf = (name: string) =>
  screen.getByRole("row", { name: new RegExp(name) });

describe("UsersTable", () => {
  it("lists name, email, role, ERP seller and status of every account", () => {
    setUp();

    const seller = within(rowOf("Vendedora Fictícia"));
    expect(seller.getByText("vendedora@example.com")).toBeInTheDocument();
    expect(seller.getByText("Vendedor")).toBeInTheDocument();
    expect(seller.getByText("Patrícia Lins")).toBeInTheDocument();
    expect(seller.getByText("Ativo")).toBeInTheDocument();
    expect(
      within(rowOf("Admin Fictício")).getByText("Administrador"),
    ).toBeInTheDocument();
  });

  it("marks an account that still has a temporary password", () => {
    setUp();

    expect(
      within(rowOf("Vendedora Fictícia")).getByText("Senha temporária"),
    ).toBeInTheDocument();
  });

  it("shows an inactive account as Inativo with Reativar", () => {
    setUp([adminUser, inactive]);

    const row = within(rowOf("Vendedora Fictícia"));
    expect(row.getByText("Inativo")).toBeInTheDocument();
    expect(
      row.getByRole("button", { name: "Reativar Vendedora Fictícia" }),
    ).toBeInTheDocument();
  });

  it("hands the account to the action chosen", async () => {
    const { onEdit, onTemporaryPassword, onToggleActive } = setUp();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: "Editar Vendedora Fictícia" }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Nova senha temporária de Vendedora Fictícia",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Desativar Vendedora Fictícia" }),
    );

    expect(onEdit).toHaveBeenCalledWith(sellerUser);
    expect(onTemporaryPassword).toHaveBeenCalledWith(sellerUser);
    expect(onToggleActive).toHaveBeenCalledWith(sellerUser);
  });

  it("lets the administrator edit their own row but not deactivate it nor give themselves a temporary password", () => {
    setUp();

    const row = within(rowOf("Admin Fictício"));
    expect(
      row.getByRole("button", { name: "Editar Admin Fictício" }),
    ).toBeInTheDocument();
    expect(row.queryByRole("button", { name: /Desativar/ })).toBeNull();
    expect(row.queryByRole("button", { name: /senha temporária/i })).toBeNull();
  });

  it("says when there are no accounts", () => {
    setUp([]);

    expect(screen.getByText("Nenhum usuário cadastrado")).toBeInTheDocument();
  });
});
