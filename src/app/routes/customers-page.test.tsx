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
import { CustomersPage } from "./customers-page";

const API_URL = "http://localhost:3001";

const MARACATU = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  cnpj: "12.345.678/0001-90",
  city: "Recife",
  state: "PE",
  status: "ATIVO",
};

function open(role: UserRole) {
  const router = createMemoryRouter(
    [
      {
        path: "/clientes",
        element: (
          <CustomersPage apiClient={createApiClient({ baseUrl: API_URL })} />
        ),
      },
      { path: "/clientes/:code", element: <p>Ficha</p> },
    ],
    { initialEntries: ["/clientes"] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext
        value={{
          id: "00000000-0000-4000-8000-000000000001",
          name: "Patrícia Lins",
          email: "patricia@example.com",
          role,
        }}
      >
        <RouterProvider router={router} />
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return router;
}

describe("CustomersPage", () => {
  it("shows the search as the page's main content", async () => {
    open("SELLER");

    const main = screen.getByRole("main");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(main).toContainElement(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
    );
  });

  it("opens the profile of the chosen customer", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/customers`, () =>
        HttpResponse.json({ items: [MARACATU] }),
      ),
    );
    const router = open("SELLER");
    const user = userEvent.setup();

    await user.type(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
      "mara",
    );
    await user.click(
      await screen.findByRole("option", { name: /Construtora Maracatu Ltda/ }),
    );

    expect(await screen.findByText("Ficha")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("tells the signed-in role to the search", async () => {
    server.use(
      http.get(`${API_URL}/api/v1/customers`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );
    open("FINANCE");

    await userEvent
      .setup()
      .type(screen.getByRole("combobox", { name: "Buscar cliente" }), "zzz");

    expect(
      await screen.findByText((_text, element) =>
        Boolean(
          element?.getAttribute("role") === "status" &&
          element.textContent?.startsWith("Nenhum cliente encontrado"),
        ),
      ),
    ).not.toHaveTextContent("na sua carteira");
  });
});
