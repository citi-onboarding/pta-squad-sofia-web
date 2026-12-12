import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import {
  draftDetail,
  draftOfRui,
  OTHER_ID,
  patricia,
  rui,
  sentDetail,
} from "@/features/my-orders/__tests__/my-orders-fixtures";
import type { SessionUser } from "@/features/auth/types/session";

import { SessionUserContext } from "../session-user";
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
  seller: patricia,
};
const DRAFT = {
  id: DRAFT_ID,
  customer: { code: "C0002", legalName: "Comercial Surubim Ltda" },
  createdAt: "2026-12-01T13:00:00.000Z",
  totalCents: 430_000,
  status: "DRAFT",
  erpOrderNumber: null,
  seller: patricia,
};

// S3-15: who is signed in. Fictional people.
const SELLER: SessionUser = {
  id: patricia.id,
  name: patricia.name,
  email: "patricia@distrilux.test",
  role: "SELLER",
};
const MANAGER: SessionUser = {
  id: "5ab18fa7-2e5d-4cd3-9b6d-af7a8b9cadb6",
  name: "Gerente Comercial",
  email: "gerente@distrilux.test",
  role: "SALES_MANAGER",
};
const FINANCE: SessionUser = {
  id: "6bc29ab8-3f6e-4de4-8c7e-b08b9cadbec7",
  name: "Financeiro",
  email: "financeiro@distrilux.test",
  role: "FINANCE",
};

const DETAILS: Record<string, unknown> = {
  [SENT_ID]: sentDetail,
  [DRAFT_ID]: draftDetail,
};
const CARLOS_ORDER = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

type ListAnswer = (params: URLSearchParams) => Response | Promise<Response>;

function page(items: unknown[], { page = 1, total = items.length } = {}) {
  return Response.json({ items, page, pageSize: 20, total });
}

function open(
  address = "/pedidos",
  answer: ListAnswer = () => page([SENT, DRAFT]),
  signedIn: SessionUser = SELLER,
) {
  const requests: URLSearchParams[] = [];
  let respond = answer;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname === "/api/v1/erp-sync/status") {
      return Response.json({ lastSuccessfulSyncAt: SYNCED_AT });
    }
    if (url.pathname === "/api/v1/orders/sellers") {
      return Response.json({ sellers: [patricia, rui] });
    }
    if (url.pathname === "/api/v1/orders") {
      requests.push(url.searchParams);
      return respond(url.searchParams);
    }
    // The API's owner rule: another person's order is a 404.
    const detail = DETAILS[url.pathname.replace("/api/v1/orders/", "")];
    return detail
      ? Response.json(detail)
      : Response.json(
          { status: 404, code: "order_not_found" },
          { status: 404 },
        );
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
    <SessionUserContext.Provider value={signedIn}>
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </SessionUserContext.Provider>,
  );

  return {
    user,
    requests,
    lastRequest: () => Object.fromEntries(requests.at(-1) ?? []),
    at: () =>
      `${router.state.location.pathname}${router.state.location.search}`,
    search: () => new URLSearchParams(router.state.location.search),
    back: () => router.navigate(-1),
    respondWith(next: ListAnswer) {
      respond = next;
    },
  };
}

const table = () => screen.findByRole("table", { name: /pedidos/i });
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

    // Below 1024 px "Continuar" is under the customer; from 1024 px it is in
    // the "Ações" column. CSS shows one of them.
    it.each([
      ["under the customer", 0],
      ["in the Ações column", 1],
    ])(
      "Continuar (%s): a draft goes to its edit page without opening the detail",
      async (_place, index) => {
        const { user, at } = open();
        const [, draft] = await bodyRows();

        await user.click(
          within(draft!).getAllByRole("button", { name: "Continuar" })[index]!,
        );

        expect(await screen.findByText("Editar pedido")).toBeInTheDocument();
        expect(at()).toBe(`/pedidos/${DRAFT_ID}/editar`);
      },
    );

    it("Lista no celular: the customer cell has the code, the date, the ERP number, and Continuar outside the row button", async () => {
      open();
      const [sent, draft] = await bodyRows();

      const sentCustomer = within(sent!).getByRole("rowheader");
      expect(sentCustomer).toHaveTextContent("C0001");
      expect(sentCustomer).toHaveTextContent("01/12/2026");
      expect(sentCustomer).toHaveTextContent("70412");

      const draftCustomer = within(draft!).getByRole("rowheader");
      const rowButton = within(draftCustomer).getByRole("button", {
        name: /Comercial Surubim/,
      });
      const continuar = within(draftCustomer).getByRole("button", {
        name: "Continuar",
      });
      expect(rowButton).not.toContainElement(continuar);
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

  describe("detail panel", () => {
    const dialog = (name: string) => screen.findByRole("dialog", { name });

    it("Detalhe: a click on the row opens the panel, keeping the filters", async () => {
      const { user, at } = open("/pedidos?status=INVOICED", () => page([SENT]));
      const [sent] = await bodyRows();

      await user.click(
        within(sent!).getByRole("button", { name: /Construtora Maracatu/ }),
      );

      const panel = await dialog("Construtora Maracatu Ltda");
      expect(at()).toBe(`/pedidos/${SENT_ID}?status=INVOICED`);
      expect(
        within(panel).getByText(
          "O ERP registrou R$ 18.210,00, R$ 10,00 a mais que o portal",
        ),
      ).toBeInTheDocument();
      expect(
        within(panel).getByRole("table", { name: "Títulos gerados" }),
      ).toHaveTextContent("905501");
    });

    it("Detalhe: Enter on the row opens the panel", async () => {
      const { user } = open();
      const [sent] = await bodyRows();

      within(sent!)
        .getByRole("button", { name: /Construtora Maracatu/ })
        .focus();
      await user.keyboard("{Enter}");

      expect(await dialog("Construtora Maracatu Ltda")).toBeInTheDocument();
    });

    it("Fecha no Esc: Escape closes the panel and keeps the filters", async () => {
      const { user, at } = open(`/pedidos/${SENT_ID}?status=INVOICED&pagina=2`);
      await dialog("Construtora Maracatu Ltda");

      await user.keyboard("{Escape}");

      expect(at()).toBe("/pedidos?status=INVOICED&pagina=2");
      await vi.waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });

    it("closes on its close button, keeping the filters", async () => {
      const { user, at } = open(`/pedidos/${SENT_ID}?cliente=maraca`);

      await user.click(
        within(await dialog("Construtora Maracatu Ltda")).getByRole("button", {
          name: "Fechar",
        }),
      );

      expect(at()).toBe("/pedidos?cliente=maraca");
    });

    it("Endereço: opening /pedidos/<id> shows the list with the panel open", async () => {
      open(`/pedidos/${DRAFT_ID}`);

      expect(await dialog("Comercial Surubim Ltda")).toBeInTheDocument();
      expect(
        await screen.findByRole("table", {
          name: "Meus pedidos",
          hidden: true,
        }),
      ).toBeInTheDocument();
    });

    it("going back to /pedidos closes the panel", async () => {
      const { user, back } = open("/pedidos");
      const [sent] = await bodyRows();
      await user.click(
        within(sent!).getByRole("button", { name: /Construtora Maracatu/ }),
      );
      await dialog("Construtora Maracatu Ltda");

      await act(async () => {
        await back();
        await vi.advanceTimersByTimeAsync(0);
      });

      await vi.waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });

    it("Pedido não encontrado: another person's order shows nothing of it", async () => {
      open(`/pedidos/${CARLOS_ORDER}`);

      expect(await dialog("Pedido não encontrado")).toBeInTheDocument();
    });
  });

  // S3-15 (spec: orders — "All-sellers view for the manager and finance",
  // "Seller and period filters", "Another seller's order is read only").
  describe("all sellers", () => {
    const everyone = () => page([SENT, draftOfRui]);

    it.each([
      ["the manager", MANAGER],
      ["finance", FINANCE],
    ])(
      "%s opens on every seller, with the seller of each order",
      async (_, user) => {
        const { lastRequest } = open("/pedidos", everyone, user);

        expect(
          await screen.findByRole("heading", { level: 1, name: "Pedidos" }),
        ).toBeInTheDocument();
        expect(
          within(await table()).getByRole("columnheader", { name: "Vendedor" }),
        ).toBeInTheDocument();
        expect(lastRequest()).toMatchObject({ scope: "all" });
        const [, other] = await bodyRows();
        expect(other).toHaveTextContent("Rui Barros");
      },
    );

    it("the manager switches between every seller and their own", async () => {
      open("/pedidos", everyone, MANAGER);

      expect(
        await screen.findByRole("button", { name: "Todos os vendedores" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: "Os meus" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
    });

    // Finance creates no order: "Os meus" would always be empty.
    it("finance has no view switch, only every seller", async () => {
      open("/pedidos", everyone, FINANCE);

      await bodyRows();
      expect(
        screen.queryByRole("button", { name: "Os meus" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("combobox", { name: "Vendedor" }),
      ).toBeInTheDocument();
    });

    it("the seller sees no view, no seller filter, and no seller column", async () => {
      const { lastRequest } = open();

      await bodyRows();
      expect(
        screen.queryByRole("group", { name: "Visão" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("combobox", { name: "Vendedor" }),
      ).not.toBeInTheDocument();
      expect(
        within(await table()).queryByRole("columnheader", { name: "Vendedor" }),
      ).not.toBeInTheDocument();
      expect(lastRequest()).not.toHaveProperty("scope");
    });

    it("keeps the chosen seller in the address and asks from page 1", async () => {
      const { user, at, lastRequest } = open(
        "/pedidos?pagina=2",
        everyone,
        MANAGER,
      );
      const seller = await screen.findByRole("combobox", { name: "Vendedor" });
      await vi.waitFor(() =>
        expect(
          within(seller).getByRole("option", { name: "Rui Barros" }),
        ).toBeInTheDocument(),
      );

      await user.selectOptions(seller, rui.id);

      await vi.waitFor(() => expect(at()).toBe(`/pedidos?vendedor=${rui.id}`));
      await vi.waitFor(() =>
        expect(lastRequest()).toMatchObject({
          scope: "all",
          sellerId: rui.id,
          page: "1",
        }),
      );
    });

    it("keeps the period in the address", async () => {
      const { at, lastRequest } = open(
        "/pedidos?de=2026-12-01&ate=2026-12-02",
        everyone,
        MANAGER,
      );

      expect(await screen.findByLabelText("De")).toHaveValue("2026-12-01");
      expect(screen.getByLabelText("Até")).toHaveValue("2026-12-02");
      await vi.waitFor(() =>
        expect(lastRequest()).toMatchObject({
          scope: "all",
          from: "2026-12-01",
          to: "2026-12-02",
        }),
      );
      expect(at()).toBe("/pedidos?de=2026-12-01&ate=2026-12-02");
    });

    it("ignores a seller or a day the API would refuse", async () => {
      const { lastRequest } = open(
        "/pedidos?vendedor=abc&de=2026-13-40&ate=ontem",
        everyone,
        MANAGER,
      );

      await bodyRows();
      const sent = lastRequest();
      expect(sent).not.toHaveProperty("sellerId");
      expect(sent).not.toHaveProperty("from");
      expect(sent).not.toHaveProperty("to");
    });

    it("changes the period from page 1", async () => {
      const { at } = open("/pedidos?pagina=3", everyone, MANAGER);
      const from = await screen.findByLabelText("De");

      fireEvent.change(from, { target: { value: "2026-12-01" } });

      await vi.waitFor(() => expect(at()).toBe("/pedidos?de=2026-12-01"));
    });

    it("Os meus: the manager's own orders, without the seller column", async () => {
      const { user, at, lastRequest } = open("/pedidos", everyone, MANAGER);

      await user.click(await screen.findByRole("button", { name: "Os meus" }));

      await vi.waitFor(() => expect(at()).toBe("/pedidos?visao=meus"));
      await vi.waitFor(() =>
        expect(lastRequest()).toMatchObject({ scope: "mine" }),
      );
      expect(
        within(await table()).queryByRole("columnheader", { name: "Vendedor" }),
      ).not.toBeInTheDocument();
    });

    it("offers no Continuar on another seller's draft", async () => {
      open("/pedidos", everyone, MANAGER);
      const [, other] = await bodyRows();

      expect(other).toHaveTextContent("Rascunho");
      expect(
        within(other!).queryAllByRole("button", { name: "Continuar" }),
      ).toHaveLength(0);
    });

    it("opens another seller's order read only, with its seller", async () => {
      open(`/pedidos/${SENT_ID}`, everyone, FINANCE);

      const panel = await screen.findByRole("dialog", {
        name: "Construtora Maracatu Ltda",
      });
      expect(panel).toHaveTextContent(patricia.name);
      expect(
        within(panel).queryByRole("link", { name: /editar|continuar/i }),
      ).not.toBeInTheDocument();
    });

    it("leaves the detail address of an unknown order as not found", async () => {
      open(`/pedidos/${OTHER_ID}`, everyone, MANAGER);

      expect(
        await screen.findByRole("dialog", { name: "Pedido não encontrado" }),
      ).toBeInTheDocument();
    });
  });
});
