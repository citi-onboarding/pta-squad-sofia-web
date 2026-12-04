import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import { MyOrdersPage } from "./my-orders-page";

// Spec: my-orders — "Listing one's own orders" and "Filtering and paging one's
// own orders". Time is fake so the 300 ms pause of the customer filter is
// controlled; fetch is injected, as in the S2-05 customer search tests.
const API_URL = "http://localhost:3001";
const SYNCED_AT = "2026-12-01T14:00:00Z";

const SENT_ID = "0b6c3a52-7f0e-4d8a-9c1e-5a2b3c4d5e61";
const DRAFT_ID = "1c7d4b63-8a1f-4e9b-8d2f-6b3c4d5e6f72";

const SENT = {
  id: SENT_ID,
  customer: { code: "C0001", legalName: "Construtora Maracatu Ltda" },
  createdAt: "2026-12-01T12:10:00.000Z",
  totalCents: 1_800_000,
  status: "SENT_TO_ERP",
  erpOrderNumber: 70_412,
};
const DRAFT = {
  id: DRAFT_ID,
  customer: { code: "C0002", legalName: "Comercial Surubim Ltda" },
  createdAt: "2026-12-01T13:00:00.000Z",
  totalCents: 430_000,
  status: "DRAFT",
  erpOrderNumber: null,
};

type ListAnswer = (params: URLSearchParams) => Response | Promise<Response>;

function page(items: unknown[], { page = 1, total = items.length } = {}) {
  return Response.json({ items, page, pageSize: 20, total });
}

function open(
  address = "/pedidos",
  answer: ListAnswer = () => page([SENT, DRAFT]),
) {
  const requests: URLSearchParams[] = [];
  let respond = answer;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname === "/api/v1/erp-sync/status") {
      return Response.json({ lastSuccessfulSyncAt: SYNCED_AT });
    }
    if (url.pathname === "/api/v1/orders") {
      requests.push(url.searchParams);
      return respond(url.searchParams);
    }
    return new Response(null, { status: 404 });
  });
  const apiClient = createApiClient({ baseUrl: API_URL, fetch: fetchMock });
  const router = createMemoryRouter(
    [
      { path: "/pedidos", element: <MyOrdersPage apiClient={apiClient} /> },
      { path: "/pedidos/:id", element: <MyOrdersPage apiClient={apiClient} /> },
      { path: "/pedidos/:id/editar", element: <p>Editar pedido</p> },
      { path: "/clientes", element: <p>Busca de clientes</p> },
    ],
    { initialEntries: [address] },
  );
  const user = userEvent.setup({
    advanceTimers: (ms) => vi.advanceTimersByTime(ms),
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return {
    user,
    requests,
    lastRequest: () => Object.fromEntries(requests.at(-1) ?? []),
    at: () =>
      `${router.state.location.pathname}${router.state.location.search}`,
    search: () => new URLSearchParams(router.state.location.search),
    respondWith(next: ListAnswer) {
      respond = next;
    },
  };
}

const table = () => screen.findByRole("table", { name: "Meus pedidos" });
const bodyRows = async () =>
  within(await table())
    .getAllByRole("row")
    .slice(1);

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("MyOrdersPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date("2026-12-01T15:00:00Z"),
      shouldAdvanceTime: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("list", () => {
    it("Lista: shows the orders in the API order with customer, date, total, status, and ERP number", async () => {
      open();

      expect(
        await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
      ).toBeInTheDocument();
      const [sent, draft] = await bodyRows();
      expect(sent).toHaveTextContent("Construtora Maracatu Ltda");
      expect(sent).toHaveTextContent("C0001");
      expect(sent).toHaveTextContent("01/12/2026");
      expect(sent).toHaveTextContent("R$ 18.000,00");
      expect(sent).toHaveTextContent("Enviado ao ERP");
      expect(sent).toHaveTextContent("70412");
      expect(draft).toHaveTextContent("Comercial Surubim Ltda");
      expect(draft).toHaveTextContent("R$ 4.300,00");
      expect(draft).toHaveTextContent("Rascunho");
      expect(
        within(sent!).queryByRole("button", { name: "Continuar" }),
      ).not.toBeInTheDocument();
      expect(await screen.findByText(/Atualizado em/)).toBeInTheDocument();
    });

    it("Continuar: a draft goes to its edit page without opening the detail", async () => {
      const { user, at } = open();
      const [, draft] = await bodyRows();

      await user.click(
        within(draft!).getByRole("button", { name: "Continuar" }),
      );

      expect(await screen.findByText("Editar pedido")).toBeInTheDocument();
      expect(at()).toBe(`/pedidos/${DRAFT_ID}/editar`);
    });

    it("opens the detail address of a row, keeping the filters", async () => {
      const { user, at } = open("/pedidos?status=SENT_TO_ERP&pagina=2", () =>
        page([SENT], { page: 2, total: 21 }),
      );
      const [sent] = await bodyRows();

      await user.click(
        within(sent!).getByRole("button", { name: /Construtora Maracatu/ }),
      );

      expect(at()).toBe(`/pedidos/${SENT_ID}?status=SENT_TO_ERP&pagina=2`);
    });

    it("Vazio: without orders says so and offers the customer search", async () => {
      const { user, at } = open("/pedidos", () => page([]));

      expect(
        await screen.findByText("Você ainda não fez pedidos"),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("link", { name: "Buscar cliente" }));

      expect(at()).toBe("/clientes");
    });

    it("Vazio: a filter with no order shows the same message", async () => {
      open("/pedidos?status=INVOICED", () => page([]));

      expect(
        await screen.findByText("Você ainda não fez pedidos"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Buscar cliente" }),
      ).toBeInTheDocument();
    });

    it("Erro na lista: says the orders could not be loaded and tries again", async () => {
      const { user, respondWith } = open(
        "/pedidos",
        () => new Response(null, { status: 500 }),
      );

      expect(
        await screen.findByText(/Não foi possível carregar os pedidos/),
      ).toBeInTheDocument();
      respondWith(() => page([SENT]));
      await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

      const [sent] = await bodyRows();
      expect(sent).toHaveTextContent("Construtora Maracatu Ltda");
    });
  });

  describe("filters and pages", () => {
    it("Filtros: the status goes to the address and the request, and the old rows never show", async () => {
      let release: (response: Response) => void = () => undefined;
      const { user, at, lastRequest, respondWith } = open();
      await bodyRows();
      respondWith(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      );

      await user.selectOptions(
        screen.getByRole("combobox", { name: "Status" }),
        "Rascunho",
      );

      expect(at()).toBe("/pedidos?status=DRAFT");
      expect(lastRequest()).toEqual({ status: "DRAFT", page: "1" });
      expect(
        screen.queryByText("Construtora Maracatu Ltda"),
      ).not.toBeInTheDocument();
      await act(async () => {
        release(page([DRAFT]));
        await vi.advanceTimersByTimeAsync(0);
      });
      const rows = await bodyRows();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveTextContent("Comercial Surubim Ltda");
    });

    it("Filtros: offers every status and all of them", async () => {
      open();
      await bodyRows();

      const options = within(
        screen.getByRole("combobox", { name: "Status" }),
      ).getAllByRole("option");
      expect(options.map((option) => option.textContent)).toEqual([
        "Todos os status",
        "Rascunho",
        "Enviando",
        "Enviado ao ERP",
        "Faturado",
        "Erro de envio",
        "Recusado pelo ERP",
        "Bloqueado por crédito",
        "Aguardando financeiro",
        "Aprovado",
        "Recusado pelo financeiro",
        "Cancelado",
      ]);
    });

    it("Cliente: sends the text after the pause and only from 2 characters", async () => {
      const { user, at, requests, lastRequest } = open();
      await bodyRows();
      const field = screen.getByRole("textbox", { name: "Cliente" });

      await user.type(field, "m");
      await advance(300);
      expect(at()).toBe("/pedidos");
      const afterOneLetter = requests.length;

      await user.type(field, "araca");
      // Well inside the pause: the fake clock also moves with real time.
      await advance(200);
      expect(requests).toHaveLength(afterOneLetter);
      await advance(100);

      expect(at()).toBe("/pedidos?cliente=maraca");
      expect(lastRequest()).toEqual({ customer: "maraca", page: "1" });
      expect(field).toHaveValue("maraca");
    });

    it("Paginação: goes to the next page through the address", async () => {
      const { user, at, lastRequest, respondWith } = open(
        "/pedidos",
        (params) =>
          page([SENT], { page: Number(params.get("page")), total: 25 }),
      );
      await bodyRows();
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
      respondWith((params) =>
        page([DRAFT], { page: Number(params.get("page")), total: 25 }),
      );

      await user.click(screen.getByRole("button", { name: "Próxima" }));

      expect(await screen.findByText("Página 2 de 2")).toBeInTheDocument();
      expect(at()).toBe("/pedidos?pagina=2");
      expect(lastRequest()).toEqual({ page: "2" });
      expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Anterior" })).toBeEnabled();
    });

    it("Filtros no endereço: a reload keeps the status, the customer, and the page", async () => {
      const { lastRequest } = open(
        "/pedidos?status=DRAFT&cliente=maraca&pagina=2",
        () => page([DRAFT], { page: 2, total: 21 }),
      );
      await bodyRows();

      expect(
        screen.getByRole("combobox", { name: "Status" }),
      ).toHaveDisplayValue("Rascunho");
      expect(screen.getByRole("textbox", { name: "Cliente" })).toHaveValue(
        "maraca",
      );
      expect(lastRequest()).toEqual({
        customer: "maraca",
        status: "DRAFT",
        page: "2",
      });
    });

    it("changing a filter goes back to page 1", async () => {
      const { user, at } = open("/pedidos?cliente=maraca&pagina=2", () =>
        page([SENT], { page: 2, total: 21 }),
      );
      await bodyRows();

      await user.selectOptions(
        screen.getByRole("combobox", { name: "Status" }),
        "Enviado ao ERP",
      );

      expect(at()).toBe("/pedidos?cliente=maraca&status=SENT_TO_ERP");
    });

    it("ignores a status or page in the address that the API would refuse", async () => {
      const { lastRequest } = open("/pedidos?status=ON_HOLD&pagina=0");
      await bodyRows();

      expect(lastRequest()).toEqual({ page: "1" });
      expect(
        screen.getByRole("combobox", { name: "Status" }),
      ).toHaveDisplayValue("Todos os status");
    });
  });
});
