import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { ToastProvider } from "@/shared/ui/toast";

import type { SessionUser } from "@/features/auth/types/session";

import { SessionUserContext } from "../session-user";
import { OrderEditPage } from "./order-edit-page";

// Spec: orders — "Send area and screen rules" and "Cancelling a draft".
const API_URL = "http://localhost:3001";
// Fictional people: the seller who created the order and the manager.
const SELLER_ID = "3e9f6d85-0c3b-4ab1-9f4b-8d5e6f7a8b94";
const seller: SessionUser = {
  id: SELLER_ID,
  name: "Patrícia Lima",
  email: "patricia@distrilux.test",
  role: "SELLER",
};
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

const MANAGER: SessionUser = {
  id: "5ab18fa7-2e5d-4cd3-9b6d-af7a8b9cadb6",
  name: "Gerente Comercial",
  email: "gerente@distrilux.test",
  role: "SALES_MANAGER",
};

function open(
  id = ORDER_ID,
  signedIn: SessionUser = seller,
  order: object = DRAFT,
) {
  server.use(
    http.get(`${API_URL}/api/v1/orders/:id`, ({ params }) =>
      params.id === ORDER_ID
        ? HttpResponse.json(order)
        : HttpResponse.json(
            { status: 404, code: "order_not_found" },
            { status: 404 },
          ),
    ),
    http.post(`${API_URL}/api/v1/orders/:id/cancel`, () =>
      HttpResponse.json({ ...DRAFT, status: "CANCELLED" }),
    ),
  );
  const router = createMemoryRouter(
    [
      { path: "/clientes", element: <p>Busca</p> },
      { path: "/clientes/:code", element: <p>Ficha do cliente</p> },
      { path: "/pedidos/:id", element: <p>Detalhe do pedido</p> },
      {
        path: "/pedidos/:id/editar",
        element: (
          <OrderEditPage apiClient={createApiClient({ baseUrl: API_URL })} />
        ),
      },
    ],
    { initialEntries: ["/clientes", `/pedidos/${id}/editar`], initialIndex: 1 },
  );
  render(
    <SessionUserContext.Provider value={signedIn}>
      <QueryClientProvider client={createQueryClient()}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </SessionUserContext.Provider>,
  );
  return router;
}

describe("OrderEditPage", () => {
  it("shows the draft of the address as the main content, with the send area", async () => {
    open();

    const title = await screen.findByRole("heading", {
      level: 1,
      name: "Novo pedido",
    });
    const main = screen.getByRole("main");
    expect(main).toContainElement(title);
    const sendArea = within(main).getByRole("region", {
      name: "Envio do pedido",
    });
    // The send block of S2-07 is inside it.
    expect(
      await within(sendArea).findByRole("button", { name: "Enviar ao ERP" }),
    ).toBeInTheDocument();
  });

  it("says when the order is not found", async () => {
    open("0d1e2f3a-4b5c-4d6e-8f70-112233445566");

    expect(
      await screen.findByText("Pedido não encontrado"),
    ).toBeInTheDocument();
  });

  it("goes to the customer's profile after cancelling, with a toast", async () => {
    const router = open();
    const user = userEvent.setup();

    await user.click(
      await screen.findByRole("button", { name: "Cancelar rascunho" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Motivo do cancelamento" }),
      "Cliente desistiu{Enter}",
    );

    expect(await screen.findByText("Ficha do cliente")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes/C0001");
    expect(await screen.findByText("Rascunho cancelado.")).toBeInTheDocument();
    // The cancelled draft does not stay in the history.
    await router.navigate(-1);
    expect(await screen.findByText("Busca")).toBeInTheDocument();
  });

  // S3-15 (spec: orders — "Another seller's order is read only").
  describe("another seller's order", () => {
    const OWNED = {
      ...DRAFT,
      seller: { id: SELLER_ID, name: "Patrícia Lima" },
    };

    it("does not offer the editor to the manager, and points to the detail", async () => {
      const router = open(ORDER_ID, MANAGER, OWNED);
      const user = userEvent.setup();

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Pedido de outro vendedor",
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cancelar rascunho" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Enviar ao ERP" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("link", { name: "Ver o pedido" }));

      expect(await screen.findByText("Detalhe do pedido")).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(`/pedidos/${ORDER_ID}`);
    });

    it("offers the editor to the seller who created it", async () => {
      open(ORDER_ID, seller, OWNED);

      expect(
        await screen.findByRole("button", { name: "Cancelar rascunho" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Pedido de outro vendedor" }),
      ).not.toBeInTheDocument();
    });
  });
});
