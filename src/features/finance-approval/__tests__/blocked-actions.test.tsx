import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { ApprovalNotice } from "../components/approval-notice";
import { CancelOrderButton } from "../components/cancel-order-button";
import { ForwardForm } from "../components/forward-form";
import { API_URL, ORDER_ID, problem } from "./approval-fixtures";
import { client, renderWithProviders } from "./render";

const forwardPath = `${API_URL}/api/v1/orders/${ORDER_ID}/forward`;
const cancelPath = `${API_URL}/api/v1/orders/${ORDER_ID}/cancel-blocked`;
const JUSTIFICATION =
  "Cliente pagou o título 4471 hoje, comprovante no e-mail do financeiro";

describe("ForwardForm", () => {
  it("forwards once with the justification and tells the page", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(forwardPath, async ({ request }) => {
        bodies.push(await request.json());
        await delay(30);
        return HttpResponse.json({
          orderId: ORDER_ID,
          status: "AWAITING_FINANCE",
        });
      }),
    );
    const onForwarded = vi.fn();
    const user = renderWithProviders(
      <ForwardForm
        client={client}
        orderId={ORDER_ID}
        onForwarded={onForwarded}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );
    await user.type(screen.getByLabelText("Justificativa"), JUSTIFICATION);
    await user.dblClick(
      screen.getByRole("button", { name: "Enviar ao financeiro" }),
    );

    // The deadline comes when the page reloads the order (ApprovalNotice).
    expect(
      await screen.findByText("Aguardando financeiro"),
    ).toBeInTheDocument();
    expect(bodies).toEqual([{ justification: JUSTIFICATION }]);
    expect(onForwarded).toHaveBeenCalledOnce();
  });

  it("asks for at least 10 characters and calls nothing", async () => {
    let calls = 0;
    server.use(
      http.post(forwardPath, () => {
        calls += 1;
        return HttpResponse.json({});
      }),
    );
    const user = renderWithProviders(
      <ForwardForm client={client} orderId={ORDER_ID} />,
    );

    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );
    const field = screen.getByLabelText("Justificativa");
    expect(field).toHaveFocus();
    await user.type(field, "  curto  ");
    await user.click(
      screen.getByRole("button", { name: "Enviar ao financeiro" }),
    );

    expect(
      screen.getByText("Escreva pelo menos 10 caracteres."),
    ).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(calls).toBe(0);
  });

  it("keeps the justification when the API refuses", async () => {
    server.use(
      http.post(forwardPath, () =>
        HttpResponse.json(problem(409), { status: 409 }),
      ),
    );
    const user = renderWithProviders(
      <ForwardForm client={client} orderId={ORDER_ID} />,
    );

    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );
    await user.type(screen.getByLabelText("Justificativa"), JUSTIFICATION);
    await user.click(
      screen.getByRole("button", { name: "Enviar ao financeiro" }),
    );

    expect(
      await screen.findByText(
        "O pedido não está mais bloqueado por crédito. Recarregue a página.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Justificativa")).toHaveValue(JUSTIFICATION);
  });
});

describe("CancelOrderButton", () => {
  it("cancels with the reason", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(cancelPath, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ orderId: ORDER_ID, status: "CANCELLED" });
      }),
    );
    const onCancelled = vi.fn();
    const user = renderWithProviders(
      <CancelOrderButton
        client={client}
        orderId={ORDER_ID}
        onCancelled={onCancelled}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    await user.type(
      screen.getByLabelText("Motivo do cancelamento"),
      "Cliente desistiu da compra",
    );
    await user.click(
      screen.getByRole("button", { name: "Confirmar cancelamento" }),
    );

    await waitFor(() => expect(onCancelled).toHaveBeenCalledOnce());
    expect(bodies).toEqual([{ reason: "Cliente desistiu da compra" }]);
  });

  it("goes back without calling", async () => {
    const user = renderWithProviders(
      <CancelOrderButton client={client} orderId={ORDER_ID} />,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    await user.click(screen.getByRole("button", { name: "Voltar" }));

    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });
});

describe("ApprovalNotice", () => {
  it("shows the deadline while finance decides", () => {
    renderWithProviders(
      <ApprovalNotice
        status="AWAITING_FINANCE"
        approval={{
          decision: null,
          validUntil: null,
          decisionDueAt: "2025-12-10T02:59:59.000Z",
          decisionReason: null,
        }}
      />,
    );

    expect(screen.getByText("Aguardando financeiro")).toBeInTheDocument();
    expect(
      screen.getByText("· decisão esperada até 09/12"),
    ).toBeInTheDocument();
  });

  it("shows the refusal reason as text and the cancel action", () => {
    const reason = "<b>Cliente com 3 títulos vencidos</b> há mais de 60 dias";
    renderWithProviders(
      <ApprovalNotice
        status="REFUSED"
        approval={{
          decision: "REFUSED",
          validUntil: null,
          decisionDueAt: "2025-12-10T02:59:59.000Z",
          decisionReason: reason,
        }}
        cancelAction={<button type="button">Cancelar pedido</button>}
      />,
    );

    expect(
      screen.getByText(`Recusado pelo financeiro: ${reason}`),
    ).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Cancelar pedido" }),
    ).toBeInTheDocument();
  });

  it("shows the approval validity after a send error", () => {
    renderWithProviders(
      <ApprovalNotice
        status="SEND_ERROR"
        approval={{
          decision: "APPROVED",
          validUntil: "2025-12-05T19:00:00.000Z",
          decisionDueAt: "2025-12-10T02:59:59.000Z",
          decisionReason: null,
        }}
      />,
    );

    expect(
      screen.getByText("Aprovação válida até 05/12, 16:00"),
    ).toBeInTheDocument();
  });

  it("shows nothing for a send error without approval", () => {
    renderWithProviders(
      <div data-testid="box">
        <ApprovalNotice status="SEND_ERROR" approval={null} />
      </div>,
    );

    expect(screen.getByTestId("box")).toBeEmptyDOMElement();
  });
});
