import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { OrderDetailDrawer } from "../components/order-detail-drawer";
import type { OrderDetailView } from "../components/order-detail-drawer";
import type { OrderDetail, OrderViewer } from "../types/my-orders";

import {
  asFinance,
  asManager,
  asPatricia,
  draftDetail,
  rui,
  sentDetail,
} from "./my-orders-fixtures";

// Spec: my-orders — "Order detail panel".
function show(view: OrderDetailView, viewer?: OrderViewer) {
  const onClose = vi.fn();
  const onRetry = vi.fn();
  render(
    <MemoryRouter>
      <button type="button">Fora do painel</button>
      <OrderDetailDrawer
        view={view}
        viewer={viewer}
        onClose={onClose}
        onRetry={onRetry}
      />
    </MemoryRouter>,
  );
  return { onClose, onRetry, user: userEvent.setup() };
}

function ready(order: OrderDetail): OrderDetailView {
  return { kind: "ready", order };
}

// Base UI's focus guards sit at the panel's edges and send the focus back in
// on the next tick, so the check waits for it.
const stillInside = (dialog: HTMLElement) =>
  vi.waitFor(() =>
    expect(dialog).toContainElement(document.activeElement as HTMLElement),
  );

const panel = (name: string) => screen.findByRole("dialog", { name });

describe("OrderDetailDrawer", () => {
  it("Detalhe: shows the header, the items, the history, and the receivables", async () => {
    show(ready(sentDetail));

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(dialog).toHaveTextContent("C0001");
    expect(dialog).toHaveTextContent("Faturado");
    expect(dialog).toHaveTextContent("70412");
    expect(dialog).toHaveTextContent("R$ 18.200,00");
    expect(
      within(dialog).getByText(
        "O ERP registrou R$ 18.210,00, R$ 10,00 a mais que o portal",
      ),
    ).toBeInTheDocument();

    const items = within(dialog).getByRole("table", {
      name: "Itens do pedido",
    });
    const [cabo] = within(items).getAllByRole("row").slice(1);
    for (const text of [
      "P0012",
      "Cabo flexível 2,5 mm² 750 V",
      "rolo 100 m",
      "50",
      "R$ 280,00",
      "R$ 14.000,00",
    ]) {
      expect(cabo).toHaveTextContent(text);
    }

    const history = within(
      within(dialog).getByRole("list", { name: "Histórico" }),
    ).getAllByRole("listitem");
    expect(history.map((entry) => entry.textContent)).toEqual([
      "01/12 09:00 · Patrícia Lima · Rascunho",
      "01/12 09:10 · Patrícia Lima · Rascunho → Enviando",
      "01/12 09:10 · Patrícia Lima · Enviando → Enviado ao ERPPedido 70412 recebido pelo ERP",
      "01/12 11:05 · sistema · Enviado ao ERP → FaturadoTítulo 905501 emitido pelo ERP",
    ]);

    const receivables = within(dialog).getByRole("table", {
      name: "Títulos gerados",
    });
    const [first, second] = within(receivables).getAllByRole("row").slice(1);
    for (const text of ["905501", "1/2", "R$ 9.105,00", "31/12/2026", "Pago"]) {
      expect(first).toHaveTextContent(text);
    }
    expect(second).toHaveTextContent("905502");
    expect(second).toHaveTextContent("31/01/2027");
    expect(second).toHaveTextContent("Em aberto");
  });

  it.each([
    [
      1_819_000,
      -1_000,
      "O ERP registrou R$ 18.190,00, R$ 10,00 a menos que o portal",
    ],
    [1_820_000, 0, "O ERP registrou R$ 18.200,00, o mesmo total do portal"],
  ])(
    "says how the ERP total compares: %i",
    async (erpTotalCents, erpTotalDifferenceCents, text) => {
      show(ready({ ...sentDetail, erpTotalCents, erpTotalDifferenceCents }));

      expect(
        within(await panel("Construtora Maracatu Ltda")).getByText(text),
      ).toBeInTheDocument();
    },
  );

  // Spec: my-orders — "Layout and accessibility of my orders". Below 760 px
  // the secondary columns hide, and their content shows under the first one.
  it("Celular: the panel's tables keep their main columns, with the rest under the first", async () => {
    show(ready(sentDetail));
    const dialog = await panel("Construtora Maracatu Ltda");
    const narrowOnly = (text: string, scope: HTMLElement) =>
      within(scope).getByText(text).closest(".tablet\\:hidden");

    const items = within(dialog).getByRole("table", {
      name: "Itens do pedido",
    });
    for (const header of ["Descrição", "Qtd.", "Preço"]) {
      expect(
        within(items).getByRole("columnheader", { name: header }),
      ).toHaveClass("max-tablet:hidden");
    }
    expect(
      within(items).getByRole("columnheader", { name: "Subtotal" }),
    ).not.toHaveClass("max-tablet:hidden");
    const [cabo] = within(items).getAllByRole("row").slice(1);
    const product = within(cabo!).getAllByRole("cell")[0]!;
    expect(narrowOnly("Produto", items)).not.toBeNull();
    for (const text of [
      "Cabo flexível 2,5 mm² 750 V",
      "P0012 · rolo 100 m",
      "50 × R$ 280,00",
    ]) {
      expect(narrowOnly(text, product)).not.toBeNull();
    }

    const receivables = within(dialog).getByRole("table", {
      name: "Títulos gerados",
    });
    for (const header of ["Parcela", "Vencimento"]) {
      expect(
        within(receivables).getByRole("columnheader", { name: header }),
      ).toHaveClass("max-tablet:hidden");
    }
    for (const header of ["Valor", "Status"]) {
      expect(
        within(receivables).getByRole("columnheader", { name: header }),
      ).not.toHaveClass("max-tablet:hidden");
    }
    const [first] = within(receivables).getAllByRole("row").slice(1);
    expect(
      narrowOnly(
        "Parcela 1/2 · vence 31/12/2026",
        within(first!).getAllByRole("cell")[0]!,
      ),
    ).not.toBeNull();
  });

  it("Sem total do ERP: a draft has no ERP total and no receivable yet", async () => {
    show(ready(draftDetail));

    const dialog = await panel("Comercial Surubim Ltda");
    expect(
      within(dialog).queryByText(/O ERP registrou/),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByText("Nenhum título gerado ainda."),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("table", { name: "Títulos gerados" }),
    ).not.toBeInTheDocument();
  });

  it("shows a receivable status it does not know as it came", async () => {
    show(
      ready({
        ...sentDetail,
        receivables: [{ ...sentDetail.receivables[0]!, status: "PROTESTADO" }],
      }),
    );

    const receivables = within(
      await panel("Construtora Maracatu Ltda"),
    ).getByRole("table", { name: "Títulos gerados" });
    expect(receivables).toHaveTextContent("PROTESTADO");
  });

  it("Pedido não encontrado: shows nothing of an order", async () => {
    show({ kind: "not-found" });

    const dialog = await panel("Pedido não encontrado");
    expect(dialog).not.toHaveTextContent("R$");
  });

  it("Erro no detalhe: says so and tries again", async () => {
    const { onRetry, user } = show({ kind: "error" });

    const dialog = await panel("Pedido indisponível");
    expect(dialog).toHaveTextContent("Não foi possível abrir o pedido agora.");
    await user.click(
      within(dialog).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows a loading panel while the order comes", async () => {
    show({ kind: "loading" });

    expect(await panel("Carregando pedido")).toBeInTheDocument();
  });

  it("Fecha no Esc: Escape asks to close", async () => {
    const { onClose, user } = show(ready(sentDetail));
    await panel("Construtora Maracatu Ltda");

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on its close button", async () => {
    const { onClose, user } = show(ready(sentDetail));

    await user.click(
      within(await panel("Construtora Maracatu Ltda")).getByRole("button", {
        name: "Fechar",
      }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Foco preso: Tab never leaves the panel", async () => {
    const { user } = show(ready(sentDetail));
    const dialog = await panel("Construtora Maracatu Ltda");

    for (let press = 0; press < 8; press += 1) {
      await user.tab();
      await stillInside(dialog);
    }
    for (let press = 0; press < 8; press += 1) {
      await user.tab({ shift: true });
      await stillInside(dialog);
    }
  });

  it("shows nothing when closed", () => {
    show({ kind: "closed" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  // Spec: my-orders — "Open the order from its detail".
  it.each(["CREDIT_BLOCKED", "SEND_ERROR", "REFUSED"])(
    "Abrir pedido: offers the way back to the order when it is %s",
    async (status) => {
      show(ready({ ...sentDetail, status }));

      const dialog = await panel("Construtora Maracatu Ltda");
      expect(
        within(dialog).getByRole("link", { name: "Abrir pedido" }),
      ).toHaveAttribute("href", `/pedidos/${sentDetail.id}/editar`);
    },
  );

  it.each([
    "DRAFT",
    "AWAITING_FINANCE",
    "SENT_TO_ERP",
    "INVOICED",
    "CANCELLED",
  ])("Abrir pedido: is not offered when the order is %s", async (status) => {
    show(ready({ ...sentDetail, status }));

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(
      within(dialog).queryByRole("link", { name: "Abrir pedido" }),
    ).toBeNull();
  });

  // S3-15: the manager and finance read any order; only its owner acts on it.
  it("Vendedor: shows who owns the order", async () => {
    show(ready(sentDetail), asManager);

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(dialog).toHaveTextContent("Vendedor");
    expect(dialog).toHaveTextContent("Patrícia Lima");
  });

  it("Abrir pedido: the owner still has it", async () => {
    show(ready({ ...sentDetail, status: "SEND_ERROR" }), asPatricia);

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(
      within(dialog).getByRole("link", { name: "Abrir pedido" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["the manager, on another seller's order", asManager],
    ["finance", asFinance],
    ["a seller, on another seller's order", { ...asPatricia, userId: rui.id }],
  ])("Somente leitura: %s gets no action", async (_who, viewer) => {
    show(ready({ ...sentDetail, status: "SEND_ERROR" }), viewer);

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(
      within(dialog).queryByRole("link", { name: "Abrir pedido" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: /editar|enviar|cancelar/i }),
    ).toBeNull();
    expect(dialog).toHaveTextContent("Somente leitura");
  });

  it("Somente leitura: finance gets no action even on a manager's own order", async () => {
    show(
      ready({
        ...sentDetail,
        status: "SEND_ERROR",
        seller: { id: asFinance.userId, name: "Ana Souza" },
      }),
      asFinance,
    );

    const dialog = await panel("Construtora Maracatu Ltda");
    expect(
      within(dialog).queryByRole("link", { name: "Abrir pedido" }),
    ).toBeNull();
  });
});
