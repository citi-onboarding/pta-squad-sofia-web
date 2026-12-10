import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { OverdueCustomers } from "../components/overdue-customers";

import {
  API_URL,
  OVERDUE_URL,
  maracatuOverdue,
  overdueList,
} from "./dashboard-fixtures";

// Spec: dashboard — "Overdue customers".

const plain = (text: string | null | undefined) =>
  text?.replace(/\s/g, " ") ?? "";

function serveOverdue() {
  const sellers: (string | null)[] = [];
  server.use(
    http.get(OVERDUE_URL, ({ request }) => {
      const sellerCode = new URL(request.url).searchParams.get("sellerCode");
      sellers.push(sellerCode);
      return HttpResponse.json({
        ...overdueList,
        customers: overdueList.customers.filter(
          (customer) =>
            sellerCode === null || customer.sellerCode === sellerCode,
        ),
      });
    }),
    http.get(`${OVERDUE_URL}/C0001`, () => HttpResponse.json(maracatuOverdue)),
  );
  return sellers;
}

function renderOverdue() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <OverdueCustomers client={createApiClient({ baseUrl: API_URL })} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

function customerRows() {
  const table = screen.getByRole("table", { name: "Clientes em atraso" });
  return within(table).getAllByRole("row").slice(1);
}

describe("OverdueCustomers", () => {
  it("lists customers from the longest delay with amount and seller", async () => {
    serveOverdue();
    renderOverdue();

    await screen.findByText("Construções Sobral Ltda");
    const [first, second] = customerRows();
    expect(first).toHaveTextContent("Construções Sobral Ltda");
    expect(first).toHaveTextContent("40 dias");
    expect(first).toHaveTextContent("Bruno");
    expect(plain(second?.textContent)).toContain("R$ 900,00");
  });

  it("filters by seller through the API", async () => {
    const asked = serveOverdue();
    const user = renderOverdue();
    await screen.findByText("Construções Sobral Ltda");

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Vendedor" }),
      "V02",
    );

    await screen.findByText("1 cliente");
    expect(asked).toContain("V02");
    expect(customerRows()).toHaveLength(1);
    expect(screen.queryByText("Construtora Maracatu Ltda")).toBeNull();
  });

  it("shows the overdue titles of the chosen customer", async () => {
    serveOverdue();
    const user = renderOverdue();

    await user.click(
      await screen.findByRole("button", { name: /Construtora Maracatu Ltda/ }),
    );

    const titles = await screen.findByRole("table", {
      name: "Títulos vencidos de Construtora Maracatu Ltda",
    });
    expect(within(titles).getByText("500")).toBeInTheDocument();
    expect(within(titles).getByText("30/11/2026")).toBeInTheDocument();
    expect(plain(titles.textContent)).toContain("R$ 600,00");
    expect(titles).toHaveTextContent("10 dias");
  });
});
