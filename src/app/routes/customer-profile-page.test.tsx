import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/auth/types/session";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { SessionUserContext } from "../session-user";
import { CustomerProfilePage } from "./customer-profile-page";

const API_URL = "http://localhost:3001";

const PROFILE = {
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    cnpj: "12.345.678/0001-90",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ATIVO",
  },
  seller: { code: "V07", name: "Patrícia Lins" },
  credit: {
    creditLimitCents: 5_000_000,
    unpaidReceivablesCents: 1_500_000,
    sentOrdersWithoutReceivablesCents: 500_000,
    approvedOrSendingOrdersCents: 800_000,
    availableCreditCents: 2_200_000,
  },
  overdueReceivablesCents: 0,
  overdueReceivables: [],
  spreadsheetReceivables: [],
  spreadsheetExportedOn: "2026-11-06",
};

function open(role: UserRole, code = "C0001") {
  server.use(
    http.get(`${API_URL}/api/v1/customers/:code`, ({ params }) =>
      params.code === "C0001"
        ? HttpResponse.json(PROFILE)
        : new HttpResponse(null, { status: 404 }),
    ),
  );
  const router = createMemoryRouter(
    [
      {
        path: "/clientes/:code",
        element: (
          <CustomerProfilePage
            apiClient={createApiClient({ baseUrl: API_URL })}
          />
        ),
      },
      { path: "/pedidos/novo", element: <p>Novo pedido aberto</p> },
      { path: "/clientes", element: <p>Busca</p> },
    ],
    { initialEntries: [`/clientes/${code}`] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext
        value={{
          id: "00000000-0000-4000-8000-000000000001",
          name: "Pessoa",
          email: "pessoa@example.com",
          role,
        }}
      >
        <RouterProvider router={router} />
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return router;
}

describe("CustomerProfilePage", () => {
  it("shows the profile of the code in the address as the main content", async () => {
    open("SELLER");

    const title = await screen.findByRole("heading", {
      level: 1,
      name: "Construtora Maracatu Ltda",
    });
    expect(screen.getByRole("main")).toContainElement(title);
  });

  it("starts an order for the customer at /pedidos/novo?cliente=<code>", async () => {
    const router = open("SELLER");

    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Novo pedido" }));

    expect(await screen.findByText("Novo pedido aberto")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos/novo");
    expect(router.state.location.search).toBe("?cliente=C0001");
  });

  it("does not offer a new order to finance", async () => {
    open("FINANCE");

    await screen.findByRole("heading", {
      level: 1,
      name: "Construtora Maracatu Ltda",
    });
    expect(
      screen.queryByRole("button", { name: "Novo pedido" }),
    ).not.toBeInTheDocument();
  });

  it("goes back to the customers from the link at the top", async () => {
    const router = open("SELLER");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "Clientes" }));

    expect(await screen.findByText("Busca")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes");
  });

  it("goes back to the search from a customer that is not found", async () => {
    const router = open("SELLER", "C0099");

    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "Voltar para a busca" }));

    expect(await screen.findByText("Busca")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes");
  });
});
