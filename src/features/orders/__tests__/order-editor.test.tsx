import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { OrderEditor } from "../components/order-editor";

import {
  API_URL,
  ORDER_ID,
  PRODUCTS_URL,
  cabo,
  caboLine,
  disjuntor,
  draftWithCabo,
  emptyDraft,
  itemUrl,
  orderUrl,
  orderWith,
  problem,
} from "./order-fixtures";
import type { OrderFixture } from "./order-fixtures";

// Spec: orders — "Opening a draft", "Items", "Total and available credit",
// "Order that is not a draft", and "Send area and screen rules".

type Seen = { method: string; url: URL; body: unknown };

function setup(first: OrderFixture = emptyDraft) {
  const reads: OrderFixture[] = [first];
  const seen: Seen[] = [];
  let reply: () => Response = () =>
    HttpResponse.json(draftWithCabo as JsonBodyType);
  async function record(request: Request) {
    const text = await request.text();
    seen.push({
      method: request.method,
      url: new URL(request.url),
      body: text ? (JSON.parse(text) as unknown) : undefined,
    });
    return reply();
  }
  server.use(
    http.get(orderUrl(), () =>
      HttpResponse.json((reads.length > 1 ? reads.shift() : reads[0]) ?? first),
    ),
    http.get(PRODUCTS_URL, () =>
      HttpResponse.json({ items: [cabo, disjuntor] }),
    ),
    http.post(`${orderUrl()}/items`, ({ request }) => record(request)),
    http.patch(`${orderUrl()}/items/:code`, ({ request }) => record(request)),
    http.delete(`${orderUrl()}/items/:code`, ({ request }) => record(request)),
  );
  const user = userEvent.setup();

  render(
    <QueryClientProvider client={createQueryClient()}>
      <OrderEditor
        client={createApiClient({ baseUrl: API_URL })}
        orderId={ORDER_ID}
        sendArea={<section aria-label="Envio do pedido" />}
        onCancelled={vi.fn()}
      />
    </QueryClientProvider>,
  );

  return {
    user,
    seen,
    // What the API answers to the next item change.
    replyWith(next: () => Response) {
      reply = next;
    },
    // What the next reads of the order return, in order.
    thenRead(...orders: OrderFixture[]) {
      reads.splice(0, reads.length, ...orders);
    },
  };
}

const opened = () =>
  screen.findByRole("heading", { level: 1, name: "Novo pedido" });
const itemsTable = () => screen.getByRole("table", { name: "Itens do pedido" });
const caboQuantity = () =>
  screen.getByRole("textbox", { name: "Quantidade de Cabo flexível 2,5 mm²" });

function cellOf(row: HTMLElement, column: number) {
  const cell = within(row).getAllByRole("cell")[column];
  if (!cell) throw new Error(`No cell ${String(column)} in the row.`);
  return cell;
}

// Cells after the product: Quantidade, Preço unitário, Subtotal, removal.
const QUANTITY = 0;
const UNIT_PRICE = 1;
const SUBTOTAL = 2;

async function include(
  user: ReturnType<typeof userEvent.setup>,
  quantity: string,
) {
  await user.type(
    screen.getByRole("combobox", { name: "Buscar produto" }),
    "cabo",
  );
  await user.click(
    await screen.findByRole(
      "option",
      { name: /Cabo flexível 2,5 mm²/ },
      { timeout: 2_000 },
    ),
  );
  const field = await screen.findByRole("textbox", { name: "Quantidade" });
  await user.clear(field);
  await user.type(field, `${quantity}{Enter}`);
}

describe("OrderEditor", () => {
  describe("opening", () => {
    it("shows the customer and each line with quantity, unit, price, and subtotal", async () => {
      setup(draftWithCabo);
      await opened();

      expect(
        screen.getByText("Construtora Maracatu Ltda · C0001"),
      ).toBeInTheDocument();
      const [, row] = within(itemsTable()).getAllByRole("row");
      expect(within(row).getByRole("rowheader")).toHaveTextContent(
        "Cabo flexível 2,5 mm²",
      );
      expect(within(row).getByRole("rowheader")).toHaveTextContent("P0012");
      expect(caboQuantity()).toHaveValue("20");
      expect(caboQuantity()).toHaveAccessibleDescription("rolo 100 m");
      expect(cellOf(row, UNIT_PRICE)).toHaveTextContent(/R\$\s289,90/);
      expect(cellOf(row, SUBTOTAL)).toHaveTextContent(/R\$\s5\.798,00/);
    });

    it("says when the draft has no item", async () => {
      setup();
      await opened();

      expect(screen.getByText("Nenhum item ainda")).toBeInTheDocument();
    });

    it("says the order was not found, for an unknown order or another person's", async () => {
      server.use(
        http.get(orderUrl(), () =>
          HttpResponse.json(problem(404, "order_not_found"), { status: 404 }),
        ),
      );
      render(
        <QueryClientProvider client={createQueryClient()}>
          <OrderEditor
            client={createApiClient({ baseUrl: API_URL })}
            orderId={ORDER_ID}
            onCancelled={vi.fn()}
          />
        </QueryClientProvider>,
      );

      expect(
        await screen.findByText("Pedido não encontrado"),
      ).toBeInTheDocument();
    });

    it("offers to try again when the order cannot be read", async () => {
      let fail = true;
      server.use(
        http.get(orderUrl(), () =>
          fail
            ? new HttpResponse(null, { status: 503 })
            : HttpResponse.json(draftWithCabo),
        ),
      );
      render(
        <QueryClientProvider client={createQueryClient()}>
          <OrderEditor
            client={createApiClient({ baseUrl: API_URL })}
            orderId={ORDER_ID}
            onCancelled={vi.fn()}
          />
        </QueryClientProvider>,
      );

      expect(
        await screen.findByText(
          "Não foi possível abrir o pedido agora. Tente de novo.",
          {},
          { timeout: 3_000 },
        ),
      ).toBeInTheDocument();
      fail = false;
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Tentar de novo" }));

      expect(await opened()).toBeInTheDocument();
    });
  });

  describe("items", () => {
    it("includes a product with the current version and shows the order the API returns", async () => {
      const { user, seen } = setup();
      await opened();

      await include(user, "20");

      await waitFor(() => expect(seen).toHaveLength(1));
      expect(seen[0]?.method).toBe("POST");
      expect(seen[0]?.body).toEqual({
        productCode: "P0012",
        quantity: 20,
        expectedVersion: 1,
      });
      const [, row] = within(await screen.findByRole("table")).getAllByRole(
        "row",
      );
      expect(cellOf(row, SUBTOTAL)).toHaveTextContent(/R\$\s5\.798,00/);
    });

    it("keeps one line when the product is included again", async () => {
      const { user, replyWith } = setup(draftWithCabo);
      await opened();
      replyWith(() =>
        HttpResponse.json(
          orderWith({
            contentVersion: 3,
            items: [{ ...caboLine, quantity: 25, subtotalCents: 724_750 }],
            totalCents: 724_750,
          }),
        ),
      );

      await include(user, "5");

      await waitFor(() => expect(caboQuantity()).toHaveValue("25"));
      expect(within(itemsTable()).getAllByRole("row")).toHaveLength(2);
    });

    it("changes a line's quantity with Enter, sending the current version", async () => {
      const { user, seen } = setup(draftWithCabo);
      await opened();

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");

      await waitFor(() => expect(seen).toHaveLength(1));
      expect(seen[0]?.method).toBe("PATCH");
      expect(seen[0]?.url.pathname).toBe(new URL(itemUrl("P0012")).pathname);
      expect(seen[0]?.body).toEqual({ quantity: 30, expectedVersion: 2 });
    });

    it("changes a line's quantity when the field loses focus", async () => {
      const { user, seen } = setup(draftWithCabo);
      await opened();

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30");
      await user.tab();

      await waitFor(() => expect(seen).toHaveLength(1));
      expect(seen[0]?.body).toEqual({ quantity: 30, expectedVersion: 2 });
    });

    it("sends nothing when the quantity did not change", async () => {
      const { user, seen } = setup(draftWithCabo);
      await opened();

      await user.click(caboQuantity());
      await user.tab();

      expect(seen).toEqual([]);
    });

    it.each(["0", "10000", "0,5"])(
      "refuses the line quantity %j before any request (RN-06)",
      async (text) => {
        const { user, seen } = setup(draftWithCabo);
        await opened();

        await user.clear(caboQuantity());
        await user.type(caboQuantity(), `${text}{Enter}`);

        expect(seen).toEqual([]);
        expect(caboQuantity()).toHaveAttribute("aria-invalid", "true");
        expect(caboQuantity()).toHaveAccessibleDescription(
          "rolo 100 m Informe um número inteiro de 1 a 9999",
        );
      },
    );

    it("removes a line with the version in the address", async () => {
      const { user, seen, replyWith } = setup(draftWithCabo);
      await opened();
      replyWith(() => HttpResponse.json(orderWith({ contentVersion: 3 })));

      await user.click(
        screen.getByRole("button", { name: "Remover Cabo flexível 2,5 mm²" }),
      );

      await waitFor(() => expect(seen).toHaveLength(1));
      expect(seen[0]?.method).toBe("DELETE");
      expect(seen[0]?.url.searchParams.get("expectedVersion")).toBe("2");
      expect(await screen.findByText("Nenhum item ainda")).toBeInTheDocument();
    });

    it("sends the version the API returned last", async () => {
      const { user, seen, replyWith } = setup();
      await opened();

      await include(user, "20");
      await waitFor(() => expect(caboQuantity()).toHaveValue("20"));
      replyWith(() => HttpResponse.json(orderWith({ contentVersion: 3 })));
      await user.click(
        screen.getByRole("button", { name: "Remover Cabo flexível 2,5 mm²" }),
      );

      await waitFor(() => expect(seen).toHaveLength(2));
      expect(seen[1]?.url.searchParams.get("expectedVersion")).toBe("2");
    });

    it("never sends a price (RN-04)", async () => {
      const { user, seen } = setup(draftWithCabo);
      await opened();

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");
      await include(user, "5");

      await waitFor(() => expect(seen).toHaveLength(2));
      for (const { body } of seen) {
        expect(JSON.stringify(body)).not.toMatch(/price|cents/i);
      }
    });
  });

  describe("errors", () => {
    it.each([
      ["items_limit", 422, "O pedido pode ter no máximo 50 itens"],
      ["product_unavailable", 422, "Produto indisponível"],
      ["quantity_limit", 422, "A quantidade deste item passaria de 9999"],
    ])("shows %s as %j", async (code, status, message) => {
      const { user, replyWith } = setup(draftWithCabo);
      await opened();
      replyWith(() => HttpResponse.json(problem(status, code), { status }));

      await include(user, "5");

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
    });

    it("shows a failure without a code as the fallback message", async () => {
      const { user, replyWith } = setup(draftWithCabo);
      await opened();
      replyWith(() => new HttpResponse(null, { status: 500 }));

      await include(user, "5");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível salvar agora. Tente de novo em instantes.",
      );
    });

    it("reloads the order after a version conflict", async () => {
      const { user, replyWith, thenRead } = setup(draftWithCabo);
      await opened();
      replyWith(() =>
        HttpResponse.json(problem(409, "version_conflict"), { status: 409 }),
      );
      const changedElsewhere = orderWith({
        contentVersion: 5,
        items: [{ ...caboLine, quantity: 40, subtotalCents: 1_159_600 }],
        totalCents: 1_159_600,
      });
      thenRead(changedElsewhere);

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "O pedido mudou em outra aba",
      );
      await waitFor(() => expect(caboQuantity()).toHaveValue("40"));
    });

    // Task owner, 2026-12-03: the message stays after the reload, until the
    // next change or "Fechar".
    it("keeps the conflict message after the reload until the person closes it", async () => {
      const { user, replyWith, thenRead } = setup(draftWithCabo);
      await opened();
      replyWith(() =>
        HttpResponse.json(problem(409, "version_conflict"), { status: 409 }),
      );
      thenRead(
        orderWith({
          contentVersion: 5,
          items: [{ ...caboLine, quantity: 40, subtotalCents: 1_159_600 }],
          totalCents: 1_159_600,
        }),
      );

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");
      await waitFor(() => expect(caboQuantity()).toHaveValue("40"));

      const message = screen.getByRole("alert");
      expect(message).toHaveTextContent("O pedido mudou em outra aba");
      await user.click(within(message).getByRole("button", { name: "Fechar" }));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("takes the message away at the next change", async () => {
      const { user, replyWith } = setup(draftWithCabo);
      await opened();
      replyWith(() => new HttpResponse(null, { status: 500 }));
      await include(user, "5");
      expect(await screen.findByRole("alert")).toBeInTheDocument();

      replyWith(() => HttpResponse.json(draftWithCabo as JsonBodyType));
      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");

      await waitFor(() =>
        expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
      );
    });

    it("reloads the order when the item is no longer in it", async () => {
      const { user, replyWith, thenRead } = setup(draftWithCabo);
      await opened();
      replyWith(() =>
        HttpResponse.json(problem(404, "item_not_found"), { status: 404 }),
      );
      thenRead(orderWith({ contentVersion: 4 }));

      await user.click(
        screen.getByRole("button", { name: "Remover Cabo flexível 2,5 mm²" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Este item não está mais no pedido",
      );
      expect(await screen.findByText("Nenhum item ainda")).toBeInTheDocument();
    });

    it("reloads a draft that stopped being one, which becomes read-only", async () => {
      const { user, replyWith, thenRead } = setup(draftWithCabo);
      await opened();
      replyWith(() =>
        HttpResponse.json(problem(409, "not_draft"), { status: 409 }),
      );
      thenRead({ ...draftWithCabo, status: "CREDIT_BLOCKED" });

      await user.clear(caboQuantity());
      await user.type(caboQuantity(), "30{Enter}");

      await waitFor(() =>
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument(),
      );
      expect(
        screen.getAllByText("Só o rascunho pode ser editado").length,
      ).toBeGreaterThan(0);
    });
  });

  describe("read-only order", () => {
    it("shows an order that is not a draft without any editing control", async () => {
      setup({ ...draftWithCabo, status: "CREDIT_BLOCKED" });
      await screen.findByRole("heading", { level: 1, name: "Pedido" });

      expect(
        screen.getByText("Só o rascunho pode ser editado"),
      ).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Remover/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cancelar rascunho" }),
      ).not.toBeInTheDocument();
      const [, row] = within(itemsTable()).getAllByRole("row");
      expect(cellOf(row, QUANTITY)).toHaveTextContent("20 rolo 100 m");
      expect(cellOf(row, SUBTOTAL)).toHaveTextContent(/R\$\s5\.798,00/);
      expect(
        screen.getByRole("region", { name: "Envio do pedido" }),
      ).toBeInTheDocument();
    });
  });

  describe("total and available credit", () => {
    it("shows the total and the available credit as the API returns them", async () => {
      setup(draftWithCabo);
      await opened();

      const summary = screen.getByRole("complementary", {
        name: "Resumo do pedido",
      });
      expect(within(summary).getByText("Total")).toBeInTheDocument();
      expect(within(summary).getByText(/R\$\s5\.798,00/)).toBeInTheDocument();
      expect(within(summary).getByText("Disponível")).toBeInTheDocument();
      expect(within(summary).getByText(/R\$\s22\.000,00/)).toBeInTheDocument();
    });

    it("keeps the total and the available credit in a strip for small screens", async () => {
      setup(draftWithCabo);
      await opened();

      const strip = screen.getByRole("region", { name: "Total e disponível" });
      expect(strip).toHaveTextContent(/Total\s*R\$\s5\.798,00/);
      expect(strip).toHaveTextContent(/Disponível\s*R\$\s22\.000,00/);
    });

    it("warns when the total passes the available credit, and blocks nothing", async () => {
      setup(
        orderWith({
          contentVersion: 11,
          items: [{ ...caboLine, quantity: 81, subtotalCents: 2_350_000 }],
          totalCents: 2_350_000,
          availableCents: 2_200_000,
        }),
      );
      await opened();

      const notice = screen
        .getByText(/O total passa o limite disponível/)
        .closest("[role='status']");
      // The S2-01 Alert puts the title and the text in separate elements.
      expect(notice).toHaveTextContent(
        "O total passa o limite disponível em R$ 1.500,00.",
      );
      expect(notice).toHaveTextContent(
        "Você ainda pode enviar: o pedido vai ser barrado e poderá ir ao financeiro.",
      );
      for (const button of screen.getAllByRole("button")) {
        expect(button).toBeEnabled();
        expect(button).not.toHaveAttribute("aria-disabled");
      }
      expect(screen.getByRole("combobox")).toBeEnabled();
      expect(caboQuantity()).toBeEnabled();
    });

    it("does not warn within the limit", async () => {
      setup(draftWithCabo);
      await opened();

      expect(
        screen.queryByText(/O total passa o limite disponível/),
      ).not.toBeInTheDocument();
    });

    it("does not warn about an empty draft, even with a negative available credit", async () => {
      setup(orderWith({ availableCents: -50_000 }));
      await opened();

      expect(
        screen.queryByText(/O total passa o limite disponível/),
      ).not.toBeInTheDocument();
    });

    it("counts the excess from a negative available credit", async () => {
      setup(
        orderWith({
          contentVersion: 2,
          items: [{ ...caboLine, quantity: 1, subtotalCents: 100_000 }],
          totalCents: 100_000,
          availableCents: -50_000,
        }),
      );
      await opened();

      expect(
        screen.getByText(
          /O total passa o limite disponível em R\$\s1\.500,00\./,
        ),
      ).toBeInTheDocument();
    });
  });

  describe("screen rules", () => {
    it("puts the send area on the page, below the total", async () => {
      setup(draftWithCabo);
      await opened();

      const summary = screen.getByRole("complementary", {
        name: "Resumo do pedido",
      });
      expect(
        within(summary).getByRole("region", { name: "Envio do pedido" }),
      ).toBeInTheDocument();
    });

    // DESIGN.md: one orange button per screen, and this screen's is S2-07's
    // "Enviar ao ERP". The primary variant is the only one with bg-accent.
    it("has no orange button", async () => {
      setup(draftWithCabo);
      await opened();

      for (const button of screen.getAllByRole("button")) {
        expect(button.className).not.toMatch(/\bbg-accent\b/);
      }
    });
  });
});
