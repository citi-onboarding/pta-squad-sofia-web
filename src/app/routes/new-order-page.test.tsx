import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { SessionUserContext } from "../session-user";
import { NewOrderPage } from "./new-order-page";

// Spec: orders — "Starting a draft".
const API_URL = "http://localhost:3001";
const ORDER_ID = "6f1c2b9e-0d4a-4c7e-9f3b-2a8d5e7c1b40";

const DRAFT = {
  id: ORDER_ID,
  status: "DRAFT",
  contentVersion: 1,
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    status: "ATIVO",
  },
  items: [],
  totalCents: 0,
  availableCents: 2_200_000,
};

const MARACATU = {
  code: "C0001",
  legalName: "Construtora Maracatu Ltda",
  cnpj: "12.345.678/0001-90",
  city: "Recife",
  state: "PE",
  status: "ATIVO",
};

function open(
  entries: string[],
  answer: () => Response = () => HttpResponse.json(DRAFT),
) {
  const created: unknown[] = [];
  server.use(
    http.post(`${API_URL}/api/v1/orders`, async ({ request }) => {
      created.push(await request.json());
      return answer();
    }),
    http.get(`${API_URL}/api/v1/customers`, () =>
      HttpResponse.json({ items: [MARACATU] }),
    ),
  );
  const router = createMemoryRouter(
    [
      { path: "/", element: <p>Início</p> },
      { path: "/clientes/:code", element: <p>Ficha</p> },
      {
        path: "/pedidos/novo",
        element: (
          <NewOrderPage apiClient={createApiClient({ baseUrl: API_URL })} />
        ),
      },
      { path: "/pedidos/:id/editar", element: <p>Rascunho aberto</p> },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 },
  );
  render(
    <StrictMode>
      <QueryClientProvider client={createQueryClient()}>
        <SessionUserContext
          value={{
            id: "00000000-0000-4000-8000-000000000001",
            name: "Patrícia Lins",
            email: "patricia@example.com",
            role: "SELLER",
          }}
        >
          <RouterProvider router={router} />
        </SessionUserContext>
      </QueryClientProvider>
    </StrictMode>,
  );
  return { router, created };
}

describe("NewOrderPage", () => {
  it("creates one draft, even when effects run twice, and opens it", async () => {
    const { router, created } = open(["/pedidos/novo?cliente=C0001"]);

    expect(await screen.findByText("Rascunho aberto")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}/editar`);
    expect(created).toEqual([{ customerCode: "C0001" }]);
  });

  it("leaves no /pedidos/novo in the history", async () => {
    const { router } = open(["/clientes/C0001", "/pedidos/novo?cliente=C0001"]);
    await screen.findByText("Rascunho aberto");

    expect(router.state.historyAction).toBe("REPLACE");
    await router.navigate(-1);

    expect(await screen.findByText("Ficha")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("asks which customer without one, and creates nothing", async () => {
    const { created } = open(["/pedidos/novo"]);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Para qual cliente?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Novo pedido")).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
    ).toBeInTheDocument();
    expect(created).toEqual([]);
  });

  it("creates the draft for the customer chosen, replacing the address", async () => {
    const { router, created } = open(["/", "/pedidos/novo"]);
    const user = userEvent.setup();

    await user.type(
      await screen.findByRole("combobox", { name: "Buscar cliente" }),
      "mara",
    );
    await user.click(
      await screen.findByRole(
        "option",
        { name: /Construtora Maracatu Ltda/ },
        { timeout: 2_000 },
      ),
    );

    expect(await screen.findByText("Rascunho aberto")).toBeInTheDocument();
    expect(created).toEqual([{ customerCode: "C0001" }]);
    await router.navigate(-1);
    expect(await screen.findByText("Início")).toBeInTheDocument();
  });

  it.each([
    [404, "customer_not_found", "Cliente não encontrado"],
    [422, "customer_not_active", "Cliente não está ativo"],
    [
      500,
      undefined,
      "Não foi possível salvar agora. Tente de novo em instantes.",
    ],
  ])(
    "shows %i %s as %j, with the customer choice",
    async (status, code, message) => {
      open(["/pedidos/novo?cliente=C0002"], () =>
        HttpResponse.json(
          { type: "about:blank", title: "Problem", status, code },
          { status },
        ),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
      expect(
        screen.getByRole("combobox", { name: "Buscar cliente" }),
      ).toBeInTheDocument();
    },
  );

  it("creates again for another customer chosen after a refusal", async () => {
    let first = true;
    const { created } = open(["/pedidos/novo?cliente=C0002"], () => {
      if (first) {
        first = false;
        return HttpResponse.json(
          { status: 422, code: "customer_not_active" },
          { status: 422 },
        );
      }
      return HttpResponse.json(DRAFT);
    });
    const user = userEvent.setup();
    await screen.findByRole("alert");

    await user.type(
      screen.getByRole("combobox", { name: "Buscar cliente" }),
      "mara",
    );
    await user.click(
      await screen.findByRole(
        "option",
        { name: /Construtora Maracatu Ltda/ },
        { timeout: 2_000 },
      ),
    );

    expect(await screen.findByText("Rascunho aberto")).toBeInTheDocument();
    await waitFor(() =>
      expect(created).toEqual([
        { customerCode: "C0002" },
        { customerCode: "C0001" },
      ]),
    );
  });
});
