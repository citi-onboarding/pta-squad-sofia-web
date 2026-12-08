import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { ApprovalQueue } from "../components/approval-queue";
import {
  API_URL,
  ORDER_ID,
  OTHER_ID,
  problem,
  queueEntry,
  sendResult,
} from "./approval-fixtures";
import { client, renderWithProviders } from "./render";

const queuePath = `${API_URL}/api/v1/approvals`;
const approvePath = `${API_URL}/api/v1/approvals/${ORDER_ID}/approve`;
const refusePath = `${API_URL}/api/v1/approvals/${ORDER_ID}/refuse`;

function serveQueue(...lists: object[][]) {
  let call = 0;
  server.use(
    http.get(queuePath, () => {
      const items = lists[Math.min(call, lists.length - 1)];
      call += 1;
      return HttpResponse.json(items);
    }),
  );
}

const late = queueEntry({
  orderId: OTHER_ID,
  customer: { code: "C-2001", legalName: "Elétrica Frevo" },
  seller: { id: "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d", name: "Carlos Souza" },
  overdue: true,
  decisionDueAt: "2025-12-05T02:59:59.000Z",
  returnReason: "Aprovação vencida",
});

describe("ApprovalQueue", () => {
  it("shows each order with the values, the deadline, and the overdue mark", async () => {
    serveQueue([queueEntry(), late]);
    renderWithProviders(<ApprovalQueue client={client} />);

    await screen.findByText("Construtora Maracatu Ltda");
    const table = screen.getByRole("table", {
      name: "Pedidos aguardando o financeiro",
    });
    const rows = within(table).getAllByRole("row");
    const first = within(rows[1]!);
    expect(first.getByText("Construtora Maracatu Ltda")).toBeInTheDocument();
    expect(first.getByText("Patrícia Lima")).toBeInTheDocument();
    expect(first.getByText("R$ 23.500,00")).toBeInTheDocument();
    expect(first.getByText("R$ 22.000,00")).toBeInTheDocument();
    expect(first.getByText("R$ 1.500,00")).toHaveClass("text-status-error-ink");
    expect(first.getByText("09/12")).toBeInTheDocument();

    const second = within(rows[2]!);
    expect(second.getByText("Atrasado")).toBeInTheDocument();
    expect(second.getByText("Aprovação vencida")).toBeInTheDocument();
  });

  it("says when there is nothing to decide", async () => {
    serveQueue([]);
    renderWithProviders(<ApprovalQueue client={client} />);

    expect(
      await screen.findByText("Nenhum pedido aguardando o financeiro"),
    ).toBeInTheDocument();
  });

  it("offers to try again when the queue does not load", async () => {
    server.use(
      http.get(queuePath, () =>
        HttpResponse.json(problem(500), { status: 500 }),
      ),
    );
    renderWithProviders(<ApprovalQueue client={client} />);

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });

  it("approves with the total and 24 h, with no amount field, and toasts the send", async () => {
    let body: string | null = null;
    serveQueue([queueEntry()], []);
    server.use(
      http.post(approvePath, async ({ request }) => {
        body = await request.text();
        return HttpResponse.json(sendResult());
      }),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(
        "Aprovar o pedido de R$ 23.500,00, válido por 24 h",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("textbox")).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Aprovar" }));

    expect(
      await screen.findByText("Pedido aprovado e enviado ao ERP · nº 70415"),
    ).toBeInTheDocument();
    expect(body).toBe("");
    expect(
      await screen.findByText("Nenhum pedido aguardando o financeiro"),
    ).toBeInTheDocument();
  });

  it("says the approval stayed when the send fails", async () => {
    serveQueue([queueEntry()], []);
    server.use(
      http.post(approvePath, () =>
        HttpResponse.json(
          sendResult({
            status: "SEND_ERROR",
            erpOrderNumber: null,
            erpTotalCents: null,
            message: "ERP indisponível",
          }),
        ),
      ),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Aprovar",
      }),
    );

    expect(
      await screen.findByText(
        "Pedido aprovado. O envio ao ERP falhou; o vendedor pode tentar de novo.",
      ),
    ).toBeInTheDocument();
  });

  it("says the order came back to the queue, with the reason", async () => {
    serveQueue([queueEntry()], [queueEntry()]);
    server.use(
      http.post(approvePath, () =>
        HttpResponse.json(
          sendResult({
            status: "AWAITING_FINANCE",
            erpOrderNumber: null,
            erpTotalCents: null,
            reason: "O pedido mudou depois da aprovação",
          }),
        ),
      ),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Aprovar",
      }),
    );

    expect(
      await screen.findByText(
        "Pedido aprovado, mas voltou para a fila: O pedido mudou depois da aprovação",
      ),
    ).toBeInTheDocument();
  });

  it("says the ERP refused the send, with the reason", async () => {
    serveQueue([queueEntry()], []);
    server.use(
      http.post(approvePath, () =>
        HttpResponse.json(
          sendResult({
            status: "REJECTED_BY_ERP",
            erpOrderNumber: null,
            erpTotalCents: null,
            reason: "Cliente inativo no ERP",
          }),
        ),
      ),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Aprovar",
      }),
    );

    expect(
      await screen.findByText(
        "Pedido aprovado, mas o ERP recusou o envio: Cliente inativo no ERP",
      ),
    ).toBeInTheDocument();
  });

  it("says the approval could not be confirmed and reloads the queue", async () => {
    // The API commits the approval before the send: a server error afterwards
    // does not mean the approval failed.
    serveQueue([queueEntry()], []);
    server.use(
      http.post(approvePath, () =>
        HttpResponse.json(problem(500), { status: 500 }),
      ),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Aprovar",
      }),
    );

    expect(
      await screen.findByText(
        "Não foi possível confirmar a aprovação. A lista foi atualizada; confira o pedido antes de tentar de novo.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Nenhum pedido aguardando o financeiro"),
    ).toBeInTheDocument();
  });

  it("refuses with the reason and the order leaves the queue", async () => {
    const bodies: unknown[] = [];
    serveQueue([queueEntry()], []);
    server.use(
      http.post(refusePath, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ orderId: ORDER_ID, status: "REFUSED" });
      }),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Recusar o pedido de Construtora Maracatu Ltda",
      }),
    );
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Recusar" }));
    expect(
      within(dialog).getByText("Escreva pelo menos 10 caracteres."),
    ).toBeInTheDocument();
    expect(bodies).toEqual([]);

    await user.type(
      within(dialog).getByLabelText("Motivo da recusa"),
      "Cliente com 3 títulos vencidos há mais de 60 dias",
    );
    await user.click(within(dialog).getByRole("button", { name: "Recusar" }));

    expect(await screen.findByText("Pedido recusado.")).toBeInTheDocument();
    expect(bodies).toEqual([
      { reason: "Cliente com 3 títulos vencidos há mais de 60 dias" },
    ]);
    // The toast is also a dialog; the refusal one is gone.
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: /Recusar o pedido/ }),
      ).toBeNull(),
    );
  });

  it("closes the dialog on Esc and returns the focus", async () => {
    serveQueue([queueEntry()]);
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    const trigger = await screen.findByRole("button", {
      name: "Recusar o pedido de Construtora Maracatu Ltda",
    });
    await user.click(trigger);
    expect(
      within(screen.getByRole("dialog")).getByLabelText("Motivo da recusa"),
    ).toHaveFocus();
    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("reloads the queue when the order was already decided", async () => {
    serveQueue([queueEntry()], []);
    server.use(
      http.post(approvePath, () =>
        HttpResponse.json(problem(409), { status: 409 }),
      ),
    );
    const user = renderWithProviders(<ApprovalQueue client={client} />);

    await user.click(
      await screen.findByRole("button", {
        name: "Aprovar o pedido de Construtora Maracatu Ltda",
      }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Aprovar",
      }),
    );

    expect(
      await screen.findByText(
        "Este pedido já saiu da fila. A lista foi atualizada.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Nenhum pedido aguardando o financeiro"),
    ).toBeInTheDocument();
  });
});
