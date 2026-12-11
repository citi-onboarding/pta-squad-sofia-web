import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { SellerRiskHome } from "./seller-risk-home";

// S3-12 / US-028: the seller's home lists their HIGH-risk customers, with the
// main reason. RN-08: the API answers only the seller's portfolio, so the
// screen never asks for a portfolio. Every customer is invented.
const API_URL = "http://localhost:3001";
const RISK_URL = `${API_URL}/api/v1/risk/customers`;
const CALCULATED_AT = "2026-12-07T09:15:00.000Z";
const NO_CONTACT = "Risco alto sem contato há mais de 5 dias úteis";

type Band = "HIGH" | "MEDIUM";

function customer(
  index: number,
  band: Band = "HIGH",
  needsContact = false,
): Record<string, unknown> {
  const code = `C${String(index).padStart(4, "0")}`;
  return {
    customerCode: code,
    customerName: `Cliente Inventado ${index}`,
    sellerCode: "V07",
    sellerName: "Vendedora Inventada",
    segment: "Construção",
    band,
    reason: `Motivo principal ${index}.`,
    reasons: [{ code: "SILENCE_LONG", text: `Motivo principal ${index}.` }],
    lastPurchaseOn: "2026-10-14",
    revenue12MonthsCents: 1_000_000,
    highSince: band === "HIGH" ? "2026-11-30" : null,
    lastContactAt: null,
    lastContactBy: null,
    needsContact,
  };
}

function list(items: unknown[], calculatedAt: string | null = CALCULATED_AT) {
  return HttpResponse.json({ calculatedAt, items }) as Response;
}

function open(answer: () => Response = () => list([customer(1)])) {
  const requests: URL[] = [];
  server.use(
    http.get(RISK_URL, ({ request }) => {
      requests.push(new URL(request.url));
      return answer();
    }),
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <SellerRiskHome client={createApiClient({ baseUrl: API_URL })} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), requests };
}

const section = () => screen.getByRole("region", { name: "Clientes em risco" });

async function rows() {
  const area = section();
  await within(area).findByRole("list");
  return within(area).getAllByRole("listitem");
}

describe("SellerRiskHome", () => {
  it("shows a loading state inside the section before the answer", () => {
    open();

    expect(section()).toHaveAttribute("aria-busy", "true");
  });

  it("links to every customer at risk", () => {
    open();

    expect(
      within(section()).getByRole("link", { name: "Ver todos" }),
    ).toHaveAttribute("href", "/clientes-em-risco");
  });

  it("lists only HIGH customers, at most 5, in the API's priority order", async () => {
    // The API already ranks: HIGH first, then who needs contact, then the
    // oldest in HIGH. The home keeps that order.
    open(() =>
      list([
        customer(3, "HIGH", true),
        customer(1),
        customer(6),
        customer(2),
        customer(5),
        customer(4),
        customer(9, "MEDIUM"),
      ]),
    );

    const names = (await rows()).map(
      (row) => /Cliente Inventado \d+/.exec(row.textContent ?? "")?.[0],
    );
    expect(names).toEqual([
      "Cliente Inventado 3",
      "Cliente Inventado 1",
      "Cliente Inventado 6",
      "Cliente Inventado 2",
      "Cliente Inventado 5",
    ]);
    expect(section()).not.toHaveTextContent("Cliente Inventado 4");
    expect(section()).not.toHaveTextContent("Cliente Inventado 9");
  });

  it("shows each customer's main reason", async () => {
    open(() => list([customer(1), customer(2)]));

    const [first, second] = await rows();
    expect(first).toHaveTextContent("Motivo principal 1.");
    expect(second).toHaveTextContent("Motivo principal 2.");
  });

  it("highlights the customer without contact for over 5 business days", async () => {
    open(() => list([customer(1, "HIGH", true), customer(2)]));

    const [late, onTime] = await rows();
    expect(late).toHaveTextContent(NO_CONTACT);
    expect(onTime).not.toHaveTextContent(NO_CONTACT);
  });

  it("says so when the portfolio has no HIGH customer", async () => {
    open(() => list([customer(1, "MEDIUM")]));

    expect(
      await within(section()).findByText(
        "Nenhum cliente da sua carteira em risco alto.",
      ),
    ).toBeInTheDocument();
    expect(within(section()).queryByRole("list")).not.toBeInTheDocument();
  });

  it("says so when the risk was never calculated", async () => {
    open(() => list([], null));

    expect(
      await within(section()).findByText("O risco ainda não foi calculado."),
    ).toBeInTheDocument();
  });

  it("offers to try again after an error, and then lists", async () => {
    let fail = true;
    const { user } = open(() =>
      fail
        ? (HttpResponse.json({ status: 500 }, { status: 500 }) as Response)
        : list([customer(1)]),
    );

    const retry = await within(section()).findByRole("button", {
      name: "Tentar de novo",
    });
    fail = false;
    await user.click(retry);

    expect(await rows()).toHaveLength(1);
  });

  it("never asks the API for a portfolio (RN-08)", async () => {
    const { requests } = open(() => list([customer(1)]));

    await rows();
    expect(requests.length).toBeGreaterThan(0);
    for (const url of requests) {
      expect(url.pathname).toBe("/api/v1/risk/customers");
      expect(url.search).toBe("");
    }
  });
});
