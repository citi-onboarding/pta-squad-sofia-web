import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { setErrorReporter } from "@/shared/lib/report-error";
import { server } from "@/shared/testing/msw/server";

import { CustomerList } from "../components/customer-list";
import type { ViewerRole } from "../types/customer";

import {
  API_URL,
  SEARCH_URL,
  maracatuSummary,
  sobralSummary,
} from "./customer-fixtures";

// Spec: customers — "Customer list on opening", "Customer row", "List states".

function answer(items: unknown[], total = items.length) {
  server.use(http.get(SEARCH_URL, () => HttpResponse.json({ items, total })));
}

function setup(role: ViewerRole = "SELLER") {
  const onSelect = vi.fn();
  render(
    <QueryClientProvider client={createQueryClient()}>
      <CustomerList
        client={createApiClient({ baseUrl: API_URL })}
        role={role}
        onSelect={onSelect}
      />
    </QueryClientProvider>,
  );
  return { onSelect };
}

describe("CustomerList", () => {
  afterEach(() => setErrorReporter(() => undefined));

  it("tells a seller how many customers the portfolio has", async () => {
    answer([maracatuSummary, sobralSummary]);
    setup("SELLER");

    expect(
      await screen.findByText("Sua carteira tem 2 clientes."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("uses the singular for one customer", async () => {
    answer([maracatuSummary]);
    setup("SELLER");

    expect(
      await screen.findByText("Sua carteira tem 1 cliente."),
    ).toBeInTheDocument();
  });

  it.each<ViewerRole>(["SALES_MANAGER", "FINANCE"])(
    "tells %s the count of every portfolio",
    async (role) => {
      answer([maracatuSummary], 120);
      setup(role);

      expect(
        await screen.findByText(
          "Todos os clientes, de todas as carteiras (120).",
        ),
      ).toBeInTheDocument();
    },
  );

  it("says how many are shown when there are more", async () => {
    answer([maracatuSummary, sobralSummary], 120);
    setup("SALES_MANAGER");

    expect(
      await screen.findByText("Mostrando 2 de 120. Refine a busca."),
    ).toBeInTheDocument();
  });

  it("shows no 'Mostrando' note when everything is listed", async () => {
    answer([maracatuSummary]);
    setup("SELLER");

    await screen.findByText("Sua carteira tem 1 cliente.");
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
  });

  it("shows initials, name, code, city and state, and an arrow", async () => {
    answer([maracatuSummary]);
    setup();

    const row = await screen.findByRole("button", {
      name: /Construtora Maracatu Ltda/,
    });
    expect(within(row).getByText("CM")).toBeInTheDocument();
    expect(within(row).getByText("C0001 · Recife/PE")).toBeInTheDocument();
    expect(row.querySelector("svg")).not.toBeNull();
  });

  it("shows the situation only when it is not ATIVO", async () => {
    answer([maracatuSummary, sobralSummary]);
    setup();

    const [active, blocked] = await screen.findAllByRole("listitem");
    expect(within(active).queryByText("Ativo")).not.toBeInTheDocument();
    expect(within(blocked).getByText("Bloqueado")).toBeInTheDocument();
  });

  it("does not show available credit or filter chips", async () => {
    answer([maracatuSummary]);
    setup();

    await screen.findByRole("button", { name: /Maracatu/ });
    expect(screen.queryByText(/disponível/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Em risco/)).not.toBeInTheDocument();
  });

  it("opens the chosen customer", async () => {
    answer([maracatuSummary]);
    const { onSelect } = setup();

    await userEvent
      .setup()
      .click(
        await screen.findByRole("button", {
          name: /Construtora Maracatu Ltda/,
        }),
      );

    expect(onSelect).toHaveBeenCalledWith("C0001");
  });

  it("shows a loading state first", () => {
    answer([maracatuSummary]);
    setup();

    expect(screen.getByRole("status")).toHaveTextContent(/Carregando/);
  });

  it("shows the empty list, by role", async () => {
    answer([]);
    setup("SELLER");
    expect(
      await screen.findByText("Nenhum cliente encontrado na sua carteira"),
    ).toBeInTheDocument();
  });

  it("shows the empty list to a manager without the portfolio", async () => {
    answer([]);
    setup("SALES_MANAGER");
    expect(
      await screen.findByText("Nenhum cliente encontrado"),
    ).toBeInTheDocument();
  });

  it("shows the error and repeats the request with Tentar de novo", async () => {
    server.use(
      http.get(SEARCH_URL, () => new HttpResponse(null, { status: 503 })),
    );
    setup();
    const user = userEvent.setup();

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes. Tente de novo.",
      ),
    ).toBeInTheDocument();

    answer([maracatuSummary]);
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("button", { name: /Maracatu/ }),
    ).toBeInTheDocument();
  });

  it("shows the error for an answer without total", async () => {
    server.use(
      http.get(SEARCH_URL, () =>
        HttpResponse.json({ items: [maracatuSummary] }),
      ),
    );
    setup();

    expect(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Maracatu/)).not.toBeInTheDocument();
  });
});
