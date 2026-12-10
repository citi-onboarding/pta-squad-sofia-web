import { QueryClientProvider } from "@tanstack/react-query";
import {
  render,
  screen,
  waitFor,
  within,
  configure,
} from "@testing-library/react";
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

// The CI runner is slower than a laptop: wait longer for what is async.
configure({ asyncUtilTimeout: 5000 });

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

  function serveToggle() {
    let users = [adminUser, sellerUser];
    const calls = { patch: 0 };
    server.use(
      http.patch(
        `${API_URL}/api/v1/users/${sellerUser.id}`,
        async ({ request }) => {
          calls.patch += 1;
          const body = (await request.json()) as { active: boolean };
          users = [adminUser, { ...sellerUser, active: body.active }];
          return HttpResponse.json(users[1]);
        },
      ),
      http.get(`${API_URL}/api/v1/users`, () => HttpResponse.json({ users })),
    );
    return calls;
  }

  it("asks for a confirmation before deactivating, and calls nothing until then", async () => {
    show();
    const user = userEvent.setup();
    await screen.findByText("Vendedora Fictícia");
    const calls = serveToggle();

    await user.click(
      screen.getByRole("button", { name: "Desativar Vendedora Fictícia" }),
    );

    expect(
      await screen.findByRole("dialog", {
        name: "Desativar Vendedora Fictícia?",
      }),
    ).toBeInTheDocument();
    expect(calls.patch).toBe(0);
  });

  it("does not call the API when the confirmation is cancelled", async () => {
    show();
    const user = userEvent.setup();
    await screen.findByText("Vendedora Fictícia");
    const calls = serveToggle();

    await user.click(
      screen.getByRole("button", { name: "Desativar Vendedora Fictícia" }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Cancelar",
      }),
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.patch).toBe(0);
  });

  it("deactivates after the confirmation and shows the account as Inativo", async () => {
    show();
    const user = userEvent.setup();
    await screen.findByText("Vendedora Fictícia");
    const calls = serveToggle();

    await user.click(
      screen.getByRole("button", { name: "Desativar Vendedora Fictícia" }),
    );
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Desativar",
      }),
    );

    const row = await screen.findByRole("row", { name: /Vendedora Fictícia/ });
    await waitFor(() => expect(within(row).getByText("Inativo")).toBeVisible());
    expect(calls.patch).toBe(1);
    expect(
      within(row).getByRole("button", { name: "Reativar Vendedora Fictícia" }),
    ).toBeInTheDocument();
  });

  it("reactivates at once, with no confirmation", async () => {
    show([adminUser, { ...sellerUser, active: false }]);
    const user = userEvent.setup();
    await screen.findByText("Vendedora Fictícia");
    const calls = serveToggle();

    await user.click(
      screen.getByRole("button", { name: "Reativar Vendedora Fictícia" }),
    );

    await waitFor(() => expect(calls.patch).toBe(1));
    expect(
      screen.queryByRole("dialog", { name: /Desativar|Reativar/ }),
    ).toBeNull();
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
