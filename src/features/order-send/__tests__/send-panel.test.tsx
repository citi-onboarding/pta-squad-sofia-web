import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { ToastProvider } from "@/shared/ui/toast";

import { SendPanel } from "../components/send-panel";
import type { SendPanelOrder } from "../components/send-panel";

const API_URL = "http://localhost:3001";
const submitPath = `${API_URL}/api/v1/orders/o-1/submit`;

function answer(overrides: object = {}) {
  return {
    orderId: "o-1",
    status: "SENT_TO_ERP",
    erpOrderNumber: 70412,
    erpTotalCents: 1_800_000,
    credit: null,
    reason: null,
    message: null,
    ...overrides,
  };
}

function problem(status: number, body: object) {
  return HttpResponse.json(
    { type: "about:blank", title: "x", status, ...body },
    { status },
  );
}

function renderPanel(
  order: Partial<SendPanelOrder> = {},
  props: { blockedActions?: React.ReactNode } = {},
) {
  const onEdited = vi.fn();
  const client = createApiClient({ baseUrl: API_URL });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <SendPanel
          client={client}
          order={{ id: "o-1", status: "DRAFT", contentVersion: 4, ...order }}
          onEdited={onEdited}
          {...props}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { onEdited, user: userEvent.setup() };
}

describe("SendPanel", () => {
  it("shows the progress and sends once on a double click", async () => {
    let calls = 0;
    server.use(
      http.post(submitPath, async () => {
        calls += 1;
        await delay(50);
        return HttpResponse.json(answer());
      }),
    );
    const { user } = renderPanel();

    const button = screen.getByRole("button", { name: "Enviar ao ERP" });
    await user.dblClick(button);

    expect(
      screen.getByRole("button", { name: "Enviando ao ERP…" }),
    ).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("· nº 70412")).toBeInTheDocument();
    expect(calls).toBe(1);
  });

  it("shows the ERP number and a success toast when the order is sent", async () => {
    server.use(http.post(submitPath, () => HttpResponse.json(answer())));
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(await screen.findByText("Enviado ao ERP")).toBeInTheDocument();
    expect(screen.getByText("· nº 70412")).toBeInTheDocument();
    expect(
      await screen.findByText("Pedido enviado ao ERP · nº 70412"),
    ).toBeInTheDocument();
  });

  it("asks to confirm a new price and sends with the new version, by keyboard", async () => {
    const versions: unknown[] = [];
    server.use(
      http.post(submitPath, async ({ request }) => {
        const { expectedVersion } = (await request.json()) as {
          expectedVersion: number;
        };
        versions.push(expectedVersion);
        return expectedVersion === 4
          ? problem(409, {
              detail: "O preço de um item mudou.",
              code: "PRICE_CHANGED",
              contentVersion: 5,
              totalCents: 1_820_000,
              items: [
                {
                  productCode: "P0012",
                  oldUnitPriceCents: 28_990,
                  newUnitPriceCents: 29_990,
                },
              ],
            })
          : HttpResponse.json(answer());
      }),
    );
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(
      await screen.findByText("1 item mudou de preço"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/P0012: R\$\s289,90 → R\$\s299,90/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Novo total R\$\s18\.200,00/)).toBeInTheDocument();

    const confirm = screen.getByRole("button", { name: "Confirmar e enviar" });
    while (document.activeElement !== confirm) await user.tab();
    await user.keyboard("{Enter}");

    expect(await screen.findByText("· nº 70412")).toBeInTheDocument();
    expect(versions).toEqual([4, 5]);
  });

  it("shows why an inactive customer can't receive the order", async () => {
    server.use(
      http.post(submitPath, () =>
        problem(422, {
          detail: "Cliente BLOQUEADO no ERP. O envio está bloqueado.",
        }),
      ),
    );
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(await screen.findByText("Envio bloqueado")).toBeInTheDocument();
    expect(
      screen.getByText("Cliente BLOQUEADO no ERP. O envio está bloqueado."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeInTheDocument();
  });

  it("shows the credit numbers and the blocked actions", async () => {
    server.use(
      http.post(submitPath, () =>
        HttpResponse.json(
          answer({
            status: "CREDIT_BLOCKED",
            erpOrderNumber: null,
            erpTotalCents: null,
            credit: {
              availableCreditCents: 2_200_000,
              totalCents: 2_350_000,
              excessCents: 150_000,
            },
          }),
        ),
      ),
    );
    const { user } = renderPanel(
      {},
      {
        blockedActions: <button type="button">Encaminhar ao financeiro</button>,
      },
    );

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(
      await screen.findByText("Bloqueado por crédito"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Limite disponível R\$\s22\.000,00 · Total R\$\s23\.500,00 · Excesso R\$\s1\.500,00/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar de novo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    ).toBeInTheDocument();
  });

  it("sends a blocked order again", async () => {
    server.use(http.post(submitPath, () => HttpResponse.json(answer())));
    const { user } = renderPanel({ status: "CREDIT_BLOCKED" });

    expect(
      screen.getByText("O total passa do limite disponível do cliente."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enviar de novo" }));

    expect(await screen.findByText("· nº 70412")).toBeInTheDocument();
  });

  it("says nothing was sent when the ERP could not be checked", async () => {
    server.use(
      http.post(submitPath, () =>
        problem(503, {
          detail:
            "Não foi possível conferir o cliente no ERP agora. Nada foi enviado. Tente de novo em alguns minutos.",
        }),
      ),
    );
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(await screen.findByText("Nada foi enviado")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar ao ERP" }),
    ).toBeInTheDocument();
  });

  it("shows the ERP refusal and opens the order for editing", async () => {
    server.use(
      http.post(submitPath, () =>
        HttpResponse.json(
          answer({
            status: "REJECTED_BY_ERP",
            erpOrderNumber: null,
            reason: "Produto 'P0012' está inativo.",
          }),
        ),
      ),
      http.post(`${API_URL}/api/v1/orders/o-1/edit`, () =>
        HttpResponse.json(answer({ status: "DRAFT", erpOrderNumber: null })),
      ),
    );
    const { user, onEdited } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));
    expect(await screen.findByText("Recusado pelo ERP")).toBeInTheDocument();
    expect(
      screen.getByText("Produto 'P0012' está inativo."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editar pedido" }));

    await waitFor(() => expect(onEdited).toHaveBeenCalledWith("o-1"));
  });

  it("offers to try again after a send error", async () => {
    server.use(
      http.post(submitPath, () =>
        HttpResponse.json(
          answer({
            status: "SEND_ERROR",
            erpOrderNumber: null,
            reason: "ERP ocupado",
            message: "ERP ocupado, tente de novo em instantes.",
          }),
        ),
      ),
      http.post(`${API_URL}/api/v1/orders/o-1/retry`, () =>
        HttpResponse.json(answer()),
      ),
    );
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));
    expect(
      await screen.findByText("ERP ocupado, tente de novo em instantes."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("· nº 70412")).toBeInTheDocument();
  });

  it("asks to reload when the order changed", async () => {
    server.use(
      http.post(submitPath, () =>
        problem(409, { detail: "O pedido mudou; recarregue." }),
      ),
    );
    const { user } = renderPanel();

    await user.click(screen.getByRole("button", { name: "Enviar ao ERP" }));

    expect(await screen.findByText("O pedido mudou")).toBeInTheDocument();
    expect(
      screen.getByText("O pedido mudou; recarregue a página."),
    ).toBeInTheDocument();
  });

  it("shows an order already on its way as sending", () => {
    renderPanel({ status: "SENDING" });

    expect(
      screen.getByRole("button", { name: "Enviando ao ERP…" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("shows only the status badge for other statuses", () => {
    renderPanel({ status: "AWAITING_FINANCE" });

    expect(screen.getByText("Aguardando financeiro")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
