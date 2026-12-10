import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  adminUser,
  API_URL,
  client,
  erpSellers,
  sellerUser,
  simulate,
} from "@/features/access/__tests__/access-fixtures";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { ToastProvider } from "@/shared/ui/toast";

import { SessionUserContext } from "../session-user";
import { UsersPage } from "./users-page";

// Spec: access — "User administration screen".
function show(users = [adminUser, sellerUser]) {
  server.use(
    http.get(`${API_URL}/api/v1/users`, () => HttpResponse.json({ users })),
  );
  simulate("get", "api/v1/admin/erp-sellers", { sellers: erpSellers });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <SessionUserContext
          value={{
            id: adminUser.id,
            name: adminUser.name,
            email: adminUser.email,
            role: "ADMIN",
          }}
        >
          <UsersPage apiClient={client} />
        </SessionUserContext>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("UsersPage", () => {
  it("lists the accounts under the heading Usuários", async () => {
    show();

    expect(
      screen.getByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Vendedora Fictícia")).toBeInTheDocument();
  });

  it("says when the list cannot be read and tries again", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/users`, () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    );
    render(
      <QueryClientProvider client={createQueryClient()}>
        <ToastProvider>
          <SessionUserContext
            value={{
              id: adminUser.id,
              name: adminUser.name,
              email: adminUser.email,
              role: "ADMIN",
            }}
          >
            <UsersPage apiClient={client} />
          </SessionUserContext>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });

  it("deactivates an account and shows it as Inativo", async () => {
    show();
    const user = userEvent.setup();
    await screen.findByText("Vendedora Fictícia");
    let users = [adminUser, sellerUser];
    server.use(
      http.patch(`${API_URL}/api/v1/users/${sellerUser.id}`, () => {
        users = [adminUser, { ...sellerUser, active: false }];
        return HttpResponse.json(users[1]);
      }),
      http.get(`${API_URL}/api/v1/users`, () => HttpResponse.json({ users })),
    );

    await user.click(
      screen.getByRole("button", { name: "Desativar Vendedora Fictícia" }),
    );

    const row = await screen.findByRole("row", { name: /Vendedora Fictícia/ });
    await waitFor(() => expect(within(row).getByText("Inativo")).toBeVisible());
    expect(
      within(row).getByRole("button", { name: "Reativar Vendedora Fictícia" }),
    ).toBeInTheDocument();
  });

  it("opens the form of a new user with Novo usuário", async () => {
    show();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Novo usuário" }));

    expect(
      within(await screen.findByRole("dialog")).getByLabelText("Nome"),
    ).toBeInTheDocument();
  });

  it("opens the edit of the chosen account", async () => {
    show();
    const user = userEvent.setup();

    await user.click(
      await screen.findByRole("button", { name: "Editar Vendedora Fictícia" }),
    );

    expect(
      within(await screen.findByRole("dialog")).getByLabelText("Nome"),
    ).toHaveValue("Vendedora Fictícia");
  });
});
