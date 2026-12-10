import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { OrderReview } from "../components/order-review";
import {
  ORDER_POLL_MS,
  READING_WAIT_LIMIT_MS,
} from "../queries/order-proposal-queries";
import type { ChosenProduct } from "../components/order-review";

import {
  API_URL,
  confirmUrl,
  extractionUrl,
  line,
  proposal,
  proposalUrl,
  rollLine,
} from "./order-proposal-fixtures";

const PRICE_TEXT =
  "O preço do PDF é diferente do ERP; o pedido usa o preço do ERP";
const CREATE = "Criar rascunho e abrir o pedido";

function serve(answer: object) {
  server.use(http.get(proposalUrl, () => HttpResponse.json(answer)));
}

// The page passes the product search of `orders`; here a button stands in.
function chooser(onChoose: (chosen: ChosenProduct) => Promise<unknown>) {
  return (
    <button
      type="button"
      onClick={() => void onChoose({ productCode: "P00004", quantity: 2 })}
    >
      Escolher P00004
    </button>
  );
}

function renderReview(pollMs = 20) {
  const client = createApiClient({ baseUrl: API_URL });
  const onConfirmed = vi.fn();
  const view = render(
    <MemoryRouter>
      <QueryClientProvider client={createQueryClient()}>
        <OrderReview
          client={client}
          documentId="d-1"
          pollMs={pollMs}
          renderProductChooser={chooser}
          onConfirmed={onConfirmed}
          orderHref={(id) => `/pedidos/${id}`}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { ...view, onConfirmed, user: userEvent.setup() };
}

function captureConfirm() {
  const bodies: unknown[] = [];
  server.use(
    http.post(confirmUrl, async ({ request }) => {
      bodies.push(await request.json());
      await delay(30);
      return HttpResponse.json(
        proposal({ status: "CONFIRMED", orderId: "o-1" }),
      );
    }),
  );
  return bodies;
}

describe("OrderReview", () => {
  it("shows the customer, the excerpts, the ERP prices, the review reason and the total", async () => {
    serve(
      proposal({
        lines: [line(), rollLine],
        observations: [
          { text: "Desconto de 5% combinado", fromDocument: true },
        ],
      }),
    );
    renderReview();

    expect(await screen.findByText(/Mercado Palmares/)).toBeInTheDocument();
    expect(screen.getByText(/C0018/)).toBeInTheDocument();
    const items = within(
      screen.getByRole("list", { name: "Itens lidos" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("No documento: 50 interruptor simples");
    expect(items[0]).toHaveTextContent("Interruptor simples 10A");
    expect(items[0]).toHaveTextContent("P00049");
    expect(items[0]).toHaveTextContent("50 UN");
    expect(items[0]).toHaveTextContent("R$ 8,50");
    expect(items[1]).toHaveTextContent("não fecha rolo de 100 m");
    expect(screen.getByText("1 para revisar")).toBeInTheDocument();
    expect(screen.getByText("R$ 425,00")).toBeInTheDocument();
    expect(
      screen.getByText("Observação do documento, só para leitura"),
    ).toBeInTheDocument();
    expect(screen.getByText("Desconto de 5% combinado")).toBeInTheDocument();
  });

  it("names each Remover by its line and shows the total apart", async () => {
    serve(
      proposal({
        lines: [
          line(),
          line({
            product: null,
            review: "NO_MATCH",
            excerpts: ["cabo PP 3x2,5"],
          }),
        ],
      }),
    );
    renderReview();

    expect(
      await screen.findByRole("button", {
        name: "Remover Interruptor simples 10A",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover cabo PP 3x2,5" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("R$ 425,00")).toBeInTheDocument();
  });

  it("renders the model's text as text", async () => {
    serve(
      proposal({
        lines: [line({ excerpts: ["<b>50</b> interruptor"] })],
      }),
    );
    const { container } = renderReview();

    expect(
      await screen.findByText("No documento: <b>50</b> interruptor"),
    ).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
  });

  it("shows the price alert and only the ERP price", async () => {
    serve(proposal({ lines: [line({ alerts: ["PRICE_DIFFERS"] })] }));
    renderReview();

    expect(await screen.findByText(PRICE_TEXT)).toBeInTheDocument();
    expect(screen.getAllByText(/R\$ 8,50/).length).toBeGreaterThan(0);
  });

  it("waits while the order is being read, then shows the lines", async () => {
    let reads = 0;
    server.use(
      http.get(proposalUrl, () => {
        reads += 1;
        return HttpResponse.json(
          reads === 1
            ? proposal({ status: "EXTRACTING", lines: [] })
            : proposal(),
        );
      }),
    );
    renderReview();

    expect(
      await screen.findByText("Lendo os itens do pedido…"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("No documento: 50 interruptor simples"),
    ).toBeInTheDocument();
  });

  describe("a reading that takes too long", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("stops asking after 2 minutes and offers to read again", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      let reads = 0;
      let asked = 0;
      server.use(
        http.get(proposalUrl, () => {
          reads += 1;
          return HttpResponse.json(
            proposal({ status: "EXTRACTING", lines: [] }),
          );
        }),
        http.post(extractionUrl, () => {
          asked += 1;
          return HttpResponse.json(proposal());
        }),
      );
      const { user } = renderReview(ORDER_POLL_MS);

      expect(
        await screen.findByText("Lendo os itens do pedido…"),
      ).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(READING_WAIT_LIMIT_MS);

      expect(
        await screen.findByText("A leitura está demorando. Tente de novo."),
      ).toBeInTheDocument();
      const readsAtLimit = reads;
      await vi.advanceTimersByTimeAsync(10 * ORDER_POLL_MS);
      expect(reads).toBe(readsAtLimit);

      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
      expect(asked).toBe(1);
      expect(
        await screen.findByText("No documento: 50 interruptor simples"),
      ).toBeInTheDocument();
    });
  });

  it.each([
    [
      "a failed reading",
      () => HttpResponse.json(proposal({ status: "FAILED", lines: [] })),
    ],
    [
      "a proposal that does not exist yet",
      () =>
        HttpResponse.json(
          {
            type: "about:blank",
            title: "x",
            status: 404,
            code: "proposal_not_found",
          },
          { status: 404 },
        ),
    ],
  ])("offers to read again after %s", async (_name, answer) => {
    let asked = false;
    server.use(
      http.get(proposalUrl, () =>
        asked ? HttpResponse.json(proposal()) : answer(),
      ),
      http.post(extractionUrl, () => {
        asked = true;
        return HttpResponse.json(proposal({ status: "EXTRACTING", lines: [] }));
      }),
    );
    const { user } = renderReview();

    expect(
      await screen.findByText("Não foi possível ler os itens do pedido."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(asked).toBe(true);
    expect(
      await screen.findByText("No documento: 50 interruptor simples"),
    ).toBeInTheDocument();
  });

  it("keeps the button locked until the line for review is removed", async () => {
    serve(proposal({ lines: [line(), rollLine] }));
    const bodies = captureConfirm();
    const { user, onConfirmed } = renderReview();

    const create = await screen.findByRole("button", { name: CREATE });
    expect(create).toBeDisabled();
    expect(
      screen.getByText("Revise 1 linha para liberar."),
    ).toBeInTheDocument();

    const items = screen.getAllByRole("listitem");
    await user.click(
      within(items[1]).getByRole("button", { name: /^Remover/ }),
    );
    expect(create).toBeEnabled();
    await user.click(create);

    await vi.waitFor(() => expect(onConfirmed).toHaveBeenCalledWith("o-1"));
    expect(bodies).toEqual([
      { lines: [{ action: "keep" }, { action: "remove" }] },
    ]);
  });

  it("locks the button once the only line is removed", async () => {
    serve(proposal({ lines: [line()] }));
    const { user } = renderReview();

    const create = await screen.findByRole("button", { name: CREATE });
    expect(create).toBeEnabled();
    await user.click(screen.getByRole("button", { name: /^Remover/ }));

    expect(create).toBeDisabled();
  });

  it("replaces the total read once a line is removed", async () => {
    serve(proposal({ lines: [line(), rollLine] }));
    const { user } = renderReview();

    expect(await screen.findByText("R$ 425,00")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    await user.click(
      within(items[0]).getByRole("button", { name: /^Remover/ }),
    );

    expect(screen.queryByText("R$ 425,00")).toBeNull();
    expect(
      screen.getByText(
        "O total é calculado com o preço do ERP ao criar o rascunho.",
      ),
    ).toBeInTheDocument();
  });

  it("shows only the chosen product of a line given another product", async () => {
    serve(proposal({ lines: [rollLine] }));
    const { user } = renderReview();

    await user.click(
      await screen.findByRole("button", { name: "Escolher P00004" }),
    );

    const [item] = screen.getAllByRole("listitem");
    expect(item).toHaveTextContent("Escolhido: P00004 · 2");
    expect(item).not.toHaveTextContent("Cabo flexível 750V 2,5mm rolo 100m");
    expect(item).not.toHaveTextContent("R$ 189,00");
    expect(
      screen.getByText(
        "O total é calculado com o preço do ERP ao criar o rascunho.",
      ),
    ).toBeInTheDocument();
  });

  it("sets the chosen product and quantity of a line for review", async () => {
    serve(proposal({ lines: [rollLine] }));
    const bodies = captureConfirm();
    const { user, onConfirmed } = renderReview();

    await user.click(
      await screen.findByRole("button", { name: "Escolher P00004" }),
    );
    expect(screen.queryByText(/para revisar/)).toBeNull();
    await user.click(screen.getByRole("button", { name: CREATE }));

    await vi.waitFor(() => expect(onConfirmed).toHaveBeenCalledOnce());
    expect(bodies).toEqual([
      { lines: [{ action: "set", productCode: "P00004", quantity: 2 }] },
    ]);
  });

  it("checks a sum of repeated lines with Conferir", async () => {
    serve(
      proposal({
        lines: [
          line({ sourceLines: [0, 2], sumToConfirm: true, quantity: 70 }),
        ],
      }),
    );
    const bodies = captureConfirm();
    const { user } = renderReview();

    const create = await screen.findByRole("button", { name: CREATE });
    expect(create).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Conferir" }));
    expect(screen.getByText("Conferido")).toBeInTheDocument();
    await user.click(create);

    await vi.waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({
      lines: [{ action: "set", productCode: "P00049", quantity: 70 }],
    });
  });

  it("sends the confirmation once on a double click", async () => {
    serve(proposal());
    const bodies = captureConfirm();
    const { user, onConfirmed } = renderReview();

    await user.dblClick(await screen.findByRole("button", { name: CREATE }));

    await vi.waitFor(() => expect(onConfirmed).toHaveBeenCalledOnce());
    expect(bodies).toHaveLength(1);
  });

  it("locks the button for a customer who cannot buy", async () => {
    serve(proposal({ alerts: ["CUSTOMER_NOT_ACTIVE", "OVERDUE_RECEIVABLES"] }));
    renderReview();

    expect(
      await screen.findByText(
        "Cliente bloqueado ou inativo: o pedido não pode ser criado.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("O cliente tem títulos vencidos."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: CREATE })).toBeDisabled();
  });

  it("shows only the name of a customer of another portfolio", async () => {
    serve(
      proposal({
        customer: { name: "Elétrica Sertão", outsidePortfolio: true },
      }),
    );
    renderReview();

    expect(await screen.findByText(/Elétrica Sertão/)).toBeInTheDocument();
    expect(screen.getByText("Cliente de outra carteira")).toBeInTheDocument();
    expect(screen.queryByText(/C0018/)).toBeNull();
    expect(screen.getByRole("button", { name: CREATE })).toBeDisabled();
  });

  it("shows the draft already created", async () => {
    serve(proposal({ status: "CONFIRMED", orderId: "o-9" }));
    renderReview();

    expect(await screen.findByText("Rascunho criado")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir o pedido" }),
    ).toHaveAttribute("href", "/pedidos/o-9");
    expect(screen.queryByRole("button", { name: CREATE })).toBeNull();
  });

  it("shows the draft created without a link when the answer has no order", async () => {
    serve(proposal({ status: "CONFIRMED", orderId: null }));
    renderReview();

    expect(await screen.findByText("Rascunho criado")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button", { name: CREATE })).toBeNull();
  });

  it("shows the Portuguese text of a refusal and keeps the lines", async () => {
    serve(proposal());
    server.use(
      http.post(confirmUrl, () =>
        HttpResponse.json(
          {
            type: "about:blank",
            title: "x",
            status: 422,
            code: "customer_not_active",
            detail: "Customer C0018 is BLOQUEADO",
          },
          { status: 422 },
        ),
      ),
    );
    const { user, onConfirmed } = renderReview();

    await user.click(await screen.findByRole("button", { name: CREATE }));

    expect(
      await screen.findByText(
        "O cliente está bloqueado ou inativo e não pode comprar.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/BLOQUEADO/)).toBeNull();
    expect(
      screen.getByText("No documento: 50 interruptor simples"),
    ).toBeInTheDocument();
    expect(onConfirmed).not.toHaveBeenCalled();
  });
});
