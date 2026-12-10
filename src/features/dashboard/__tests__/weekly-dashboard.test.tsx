import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { WeeklyDashboard } from "../components/weekly-dashboard";

import {
  API_URL,
  WEEK_URL,
  currentWeek,
  previousWeek,
} from "./dashboard-fixtures";

// Spec: dashboard — "Weekly dashboard".

// Text with ordinary spaces, as Intl puts a no-break space after "R$".
const plain = (text: string | null | undefined) =>
  text?.replace(/\s/g, " ") ?? "";

function serveWeeks() {
  const asked: (string | null)[] = [];
  server.use(
    http.get(WEEK_URL, ({ request }) => {
      const week = new URL(request.url).searchParams.get("week");
      asked.push(week);
      return HttpResponse.json(
        week === "2026-11-30" ? previousWeek : currentWeek,
      );
    }),
  );
  return asked;
}

function renderDashboard() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <WeeklyDashboard client={createApiClient({ baseUrl: API_URL })} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe("WeeklyDashboard", () => {
  it("shows the week's sales as the main number with the change", async () => {
    serveWeeks();
    renderDashboard();

    const sales = await screen.findByTestId("week-sales");
    expect(plain(sales.textContent)).toContain("R$ 1.500,00");
    const change = screen.getByTestId("week-change");
    expect(plain(change.textContent)).toContain("+R$ 500,00");
    expect(plain(change.textContent)).toContain("+50,0%");
    expect(screen.getByText("07/12/2026 a 13/12/2026")).toBeInTheDocument();
  });

  it("shows portal orders, sellers, states, and the last sync", async () => {
    serveWeeks();
    renderDashboard();

    const portal = await screen.findByTestId("portal-orders");
    expect(within(portal).getByText("Pedidos pelo portal")).toBeInTheDocument();
    expect(within(portal).getByText("3")).toBeInTheDocument();

    const sellers = screen.getByRole("table", { name: "Vendas por vendedor" });
    expect(within(sellers).getByText("Bruno")).toBeInTheDocument();
    expect(within(sellers).getByText("V99 (sem cadastro)")).toBeInTheDocument();
    expect(plain(sellers.textContent)).toContain("R$ 1.200,00");

    const states = screen.getByRole("table", { name: "Vendas por estado" });
    expect(within(states).getByText("PB")).toBeInTheDocument();
    expect(plain(states.textContent)).toContain("R$ 500,00");

    expect(
      screen.getByText("Atualizado em 08/12/2026, 07:00"),
    ).toBeInTheDocument();
  });

  it("asks for the previous week and shows a dash without a base", async () => {
    const asked = serveWeeks();
    const user = renderDashboard();
    await screen.findByText("07/12/2026 a 13/12/2026");

    await user.click(screen.getByRole("button", { name: "Semana anterior" }));

    expect(
      await screen.findByText("30/11/2026 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(asked).toContain("2026-11-30");
    expect(plain(screen.getByTestId("week-sales").textContent)).toContain(
      "R$ 1.000,00",
    );
    expect(screen.getByTestId("week-change").textContent).toContain("—");

    await user.click(screen.getByRole("button", { name: "Semana atual" }));
    expect(
      await screen.findByText("07/12/2026 a 13/12/2026"),
    ).toBeInTheDocument();
  });

  it("offers a retry when the API fails", async () => {
    server.use(
      http.get(WEEK_URL, () => new HttpResponse(null, { status: 500 })),
    );
    renderDashboard();

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });
});
