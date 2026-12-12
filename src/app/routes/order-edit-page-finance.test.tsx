import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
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

// Spec: finance-approval — "Actions and notice on the order page".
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
const JUSTIFICATION = "Cliente pagou o título 4471 hoje, comprovante enviado";
const REASON = "Cliente desistiu da compra";

const BASE = {
  id: ORDER_ID,
  contentVersion: 1,
  customer: {
    code: "C0001",
    legalName: "Construtora Maracatu Ltda",
    status: "ATIVO",
  },
  items: [],
  totalCents: 2_350_000,
  availableCents: 2_200_000,
};

const PENDING = {
  decision: null,
  validUntil: null,
  decisionDueAt: "2025-12-10T02:59:59.000Z",
  decisionReason: null,
};

const REFUSED_BY_FINANCE = {
  decision: "REFUSED",
  validUntil: null,
  decisionDueAt: "2025-12-10T02:59:59.000Z",
  decisionReason: "Cliente com títulos vencidos há mais de 60 dias",
};

type Served = { status: string; approval: object | null };

function open(...served: Served[]) {
  let reads = 0;
  const bodies: Record<string, unknown> = {};
  server.use(
    http.get(`${API_URL}/api/v1/orders/:id`, () => {
      const now = served[Math.min(reads, served.length - 1)]!;
      reads += 1;
      return HttpResponse.json({ ...BASE, ...now });
    }),
    http.post(`${API_URL}/api/v1/orders/:id/forward`, async ({ request }) => {
      bodies.forward = await request.json();
      return HttpResponse.json({
        orderId: ORDER_ID,
        status: "AWAITING_FINANCE",
      });
    }),
    http.post(
      `${API_URL}/api/v1/orders/:id/cancel-blocked`,
      async ({ request }) => {
        bodies.cancel = await request.json();
        return HttpResponse.json({ orderId: ORDER_ID, status: "CANCELLED" });
      },
    ),
  );
  const router = createMemoryRouter(
    [
      { path: "/pedidos", element: <p>Lista de pedidos</p> },
      {
        path: "/pedidos/:id/editar",
        element: (
          <OrderEditPage apiClient={createApiClient({ baseUrl: API_URL })} />
        ),
      },
    ],
    { initialEntries: [`/pedidos/${ORDER_ID}/editar`] },
  );
  render(
    <SessionUserContext.Provider value={seller}>
      <QueryClientProvider client={createQueryClient()}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </SessionUserContext.Provider>,
  );
  return { router, bodies, user: userEvent.setup() };
}

describe("OrderEditPage and the finance decision", () => {
  it("offers to forward or cancel a credit-blocked order", async () => {
    open({ status: "CREDIT_BLOCKED", approval: null });

    expect(
      await screen.findByRole("button", { name: "Encaminhar ao financeiro" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("shows the deadline of an order awaiting finance, with no action", async () => {
    open({ status: "AWAITING_FINANCE", approval: PENDING });

    expect(
      await screen.findByText(/decisão esperada até 09\/12/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Cancelar pedido" }),
    ).toBeNull();
  });

  it("shows the refusal reason and offers to cancel a refused order", async () => {
    open({ status: "REFUSED", approval: REFUSED_BY_FINANCE });

    expect(
      await screen.findByText(
        "Recusado pelo financeiro: Cliente com títulos vencidos há mais de 60 dias",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("reloads the order after forwarding and shows the deadline", async () => {
    const { bodies, user } = open(
      { status: "CREDIT_BLOCKED", approval: null },
      { status: "AWAITING_FINANCE", approval: PENDING },
    );

    await user.click(
      await screen.findByRole("button", { name: "Encaminhar ao financeiro" }),
    );
    await user.type(screen.getByLabelText("Justificativa"), JUSTIFICATION);
    await user.click(
      screen.getByRole("button", { name: "Enviar ao financeiro" }),
    );

    expect(
      await screen.findByText(/decisão esperada até 09\/12/),
    ).toBeInTheDocument();
    expect(bodies.forward).toEqual({ justification: JUSTIFICATION });
  });

  it("says the order was cancelled and goes to my orders", async () => {
    const { router, bodies, user } = open({
      status: "REFUSED",
      approval: REFUSED_BY_FINANCE,
    });

    await user.click(
      await screen.findByRole("button", { name: "Cancelar pedido" }),
    );
    await user.type(screen.getByLabelText("Motivo do cancelamento"), REASON);
    await user.click(
      screen.getByRole("button", { name: "Confirmar cancelamento" }),
    );

    expect(await screen.findByText("Pedido cancelado.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos");
    expect(bodies.cancel).toEqual({ reason: REASON });
  });
});
