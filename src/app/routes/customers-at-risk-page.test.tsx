import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/session";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import { SessionUserContext } from "../session-user";

import { CustomersAtRiskPage } from "./customers-at-risk-page";

// Spec: customer-risk — "Customers at risk screen", "Filters", and "Contact and
// the 5 business days". Fetch is injected, as in the other page tests. Every
// customer is invented.
const API_URL = "http://localhost:3001";
const CALCULATED_AT = "2026-12-14T09:15:00.000Z";

const MARACATU = {
  customerCode: "C0001",
  customerName: "Construtora Maracatu Ltda",
  sellerCode: "V07",
  sellerName: "Patrícia Lins",
  segment: "Construção",
  band: "HIGH",
  reason: "Está há 61 dias sem comprar.",
  reasons: [
    { code: "SILENCE_LONG", text: "Está há 61 dias sem comprar." },
    { code: "OVERDUE_OPEN", text: "Tem R$ 800,00 vencidos há 20 dias." },
  ],
  lastPurchaseOn: "2026-10-14",
  revenue12MonthsCents: 12_000_000,
  highSince: "2026-12-07",
  lastContactAt: null,
  lastContactBy: null,
  needsContact: true,
};
const SURUBIM = {
  ...MARACATU,
  customerCode: "C0002",
  customerName: "Comercial Surubim Ltda",
  sellerCode: "V08",
  sellerName: "Carlos Mendes",
  segment: "Varejo",
  band: "MEDIUM",
  reason: "Compra a cada 14 dias e está há 40 sem comprar.",
  reasons: [
    {
      code: "SILENCE_ABOVE_HABIT",
      text: "Compra a cada 14 dias e está há 40 sem comprar.",
    },
  ],
  lastPurchaseOn: "2026-11-04",
  revenue12MonthsCents: 3_450_000,
  highSince: null,
  needsContact: false,
};

type Answer = () => Response;

function list(items: unknown[], calculatedAt: string | null = CALCULATED_AT) {
  return Response.json({ calculatedAt, items });
}

function open(
  role: UserRole = "SALES_MANAGER",
  address = "/clientes-em-risco",
  answer: Answer = () => list([MARACATU, SURUBIM]),
) {
  let respond = answer;
  const contacts: string[] = [];
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : null;
      const url = new URL(request?.url ?? String(input));
      const method = request?.method ?? init?.method ?? "GET";
      if (url.pathname === "/api/v1/risk/customers" && method === "GET") {
        return respond();
      }
      const contact = /^\/api\/v1\/risk\/customers\/([^/]+)\/contacts$/.exec(
        url.pathname,
      );
      if (contact && method === "POST") {
        contacts.push(contact[1] ?? "");
        return Response.json(
          { customerCode: contact[1], contactedAt: "2026-12-15T15:00:00.000Z" },
          { status: 201 },
        );
      }
      return Response.json({ status: 404 }, { status: 404 });
    },
  );
  const apiClient = createApiClient({ baseUrl: API_URL, fetch: fetchMock });
  const router = createMemoryRouter(
    [
      {
        path: "/clientes-em-risco",
        element: <CustomersAtRiskPage apiClient={apiClient} />,
      },
      { path: "/clientes/:code", element: <p>Ficha do cliente</p> },
    ],
    { initialEntries: [address] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext
        value={{
          id: "00000000-0000-4000-8000-000000000001",
          name: "Pessoa",
          email: "pessoa@example.com",
          role,
        }}
      >
        <RouterProvider router={router} />
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return {
    user: userEvent.setup(),
    contacts,
    search: () => new URLSearchParams(router.state.location.search),
    respondWith(next: Answer) {
      respond = next;
    },
  };
}

const card = (name: string) =>
  screen.findByRole("article", { name: new RegExp(name) });

describe("CustomersAtRiskPage", () => {
  it("lists each customer with band, reason, last purchase, and revenue", async () => {
    open();

    const maracatu = within(await card("Construtora Maracatu"));
    expect(maracatu.getByText("Risco alto")).toBeInTheDocument();
    expect(
      maracatu.getByText("Está há 61 dias sem comprar."),
    ).toBeInTheDocument();
    expect(
      maracatu.getByText(/Última compra 14\/10\/2026/),
    ).toBeInTheDocument();
    expect(maracatu.getByText(/R\$\s120\.000,00/)).toBeInTheDocument();
    expect(
      maracatu.getByText(/C0001 · Patrícia Lins · Construção/),
    ).toBeInTheDocument();
    expect(
      maracatu.getByRole("link", { name: "Abrir cliente" }),
    ).toHaveAttribute("href", "/clientes/C0001");
    expect(
      within(await card("Comercial Surubim")).getByText("Risco médio"),
    ).toBeInTheDocument();
    expect(screen.getByText("2 clientes")).toBeInTheDocument();
    expect(screen.getByText(/Calculado em 14\/12\/2026/)).toBeInTheDocument();
  });

  it("highlights who needs contact", async () => {
    open();

    expect(
      within(await card("Construtora Maracatu")).getByText(
        "Risco alto sem contato há mais de 5 dias úteis",
      ),
    ).toBeInTheDocument();
    expect(
      within(await card("Comercial Surubim")).queryByText(
        /sem contato há mais/,
      ),
    ).not.toBeInTheDocument();
  });

  it("says when the risk was not calculated yet", async () => {
    open("SALES_MANAGER", "/clientes-em-risco", () => list([], null));

    expect(
      await screen.findByText("O risco ainda não foi calculado"),
    ).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    const page = open("SALES_MANAGER", "/clientes-em-risco", () =>
      Response.json({ status: 503 }, { status: 503 }),
    );

    const retry = await screen.findByRole("button", { name: "Tentar de novo" });
    page.respondWith(() => list([MARACATU]));
    await page.user.click(retry);

    expect(await card("Construtora Maracatu")).toBeInTheDocument();
  });

  it.each([
    ["last purchase", { lastPurchaseOn: "14/10/2026" }],
    ["entry in HIGH", { highSince: "2026-02-30" }],
    ["last contact", { lastContactAt: "ontem" }],
  ])(
    "shows the error, without breaking, when the %s is not a date",
    async (_, broken) => {
      open("SALES_MANAGER", "/clientes-em-risco", () =>
        list([{ ...MARACATU, ...broken }]),
      );

      expect(
        await screen.findByRole("button", { name: "Tentar de novo" }),
      ).toBeInTheDocument();
    },
  );

  it("shows the error when the calculation time is not a date", async () => {
    open("SALES_MANAGER", "/clientes-em-risco", () =>
      list([MARACATU], "segunda"),
    );

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });

  it("filters by seller, segment, and need of contact in the address", async () => {
    const page = open();
    await card("Construtora Maracatu");

    await page.user.selectOptions(
      screen.getByRole("combobox", { name: "Carteira" }),
      "V08",
    );
    expect(page.search().get("vendedor")).toBe("V08");
    expect(screen.queryByRole("article", { name: /Maracatu/ })).toBeNull();
    expect(screen.getByText("1 cliente")).toBeInTheDocument();

    await page.user.selectOptions(
      screen.getByRole("combobox", { name: "Carteira" }),
      "",
    );
    await page.user.selectOptions(
      screen.getByRole("combobox", { name: "Segmento" }),
      "Construção",
    );
    expect(page.search().get("segmento")).toBe("Construção");
    expect(screen.queryByRole("article", { name: /Surubim/ })).toBeNull();

    await page.user.click(
      screen.getByRole("checkbox", { name: "Só quem precisa de contato" }),
    );
    expect(page.search().get("contato")).toBe("pendente");
  });

  it("says when no customer matches the filters", async () => {
    open(
      "SALES_MANAGER",
      "/clientes-em-risco?segmento=Varejo&contato=pendente",
    );

    expect(
      await screen.findByText("Nenhum cliente com esses filtros"),
    ).toBeInTheDocument();
  });

  it("records the manager's contact and shows it from the new list", async () => {
    const page = open();
    const maracatu = within(await card("Construtora Maracatu"));
    page.respondWith(() =>
      list([
        {
          ...MARACATU,
          lastContactAt: "2026-12-15T15:00:00.000Z",
          lastContactBy: "Fernanda Rocha",
          needsContact: false,
        },
        SURUBIM,
      ]),
    );

    await page.user.click(
      maracatu.getByRole("button", { name: "Registrar contato" }),
    );

    expect(
      await within(await card("Construtora Maracatu")).findByText(
        "Último contato em 15/12/2026, por Fernanda Rocha",
      ),
    ).toBeInTheDocument();
    expect(page.contacts).toEqual(["C0001"]);
  });

  it("lets a seller record a contact, without the portfolio filter", async () => {
    // Every action on a portfolio customer is for sellers and managers, and the
    // API keeps a seller to their portfolio (spec customer-risk, API side).
    const page = open("SELLER");
    const maracatu = within(await card("Construtora Maracatu"));

    await page.user.click(
      maracatu.getByRole("button", { name: "Registrar contato" }),
    );

    expect(page.contacts).toEqual(["C0001"]);
    expect(screen.queryByRole("combobox", { name: "Carteira" })).toBeNull();
  });
});
