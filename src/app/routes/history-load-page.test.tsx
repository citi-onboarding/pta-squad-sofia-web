import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  API_URL,
  CUSTOMERS,
  HISTORY_LOAD_URL,
  historyLoad,
  ORDERS,
  TITLES,
} from "@/features/historical-load/__tests__/history-load-fixtures";

import { HistoryLoadPage } from "./history-load-page";

// Spec: historical-load. MSW only answers the HTTP call.
function answer(resolver: Parameters<typeof http.get>[1]) {
  server.use(http.get(HISTORY_LOAD_URL, resolver));
}

function open(report: unknown = historyLoad()) {
  if (report !== null) {
    answer(() => HttpResponse.json(report as object));
  }
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <HistoryLoadPage apiClient={createApiClient({ baseUrl: API_URL })} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const block = (file: string) => screen.findByRole("region", { name: file });
const stat = (area: HTMLElement, label: string) =>
  within(area).getByText(label, { selector: "dt" }).nextElementSibling;
const texts = (area: HTMLElement, name: string) =>
  within(within(area).getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);

describe("HistoryLoadPage", () => {
  it("shows the title, the sentence and when the load ran", async () => {
    open();

    expect(
      screen.getByRole("heading", { level: 1, name: "Carga do histórico" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Última carga em 09/12/2026 às 07:40. Rodar de novo com os mesmos arquivos dá o mesmo resultado.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Clientes, pedidos e títulos de antes de 01\/10\/2026/),
    ).toBeInTheDocument();
  });

  it.each([
    ["RUNNING", "Carga em andamento", "info"],
    ["FAILED", "A última carga falhou", "error"],
    ["PAUSED", "Situação da última carga desconhecida", "neutral"],
  ])("says the situation of a %s load", async (status, label, tone) => {
    const report = historyLoad();
    report.run.status = status;
    open(report);

    const mark = await screen.findByText(label);
    expect(mark.parentElement).toHaveAttribute("data-tone", tone);
  });

  it("says no situation of a successful load", async () => {
    open();
    await block(CUSTOMERS);

    expect(
      screen.queryByText(
        /Carga em andamento|A última carga falhou|desconhecida/,
      ),
    ).not.toBeInTheDocument();
  });

  it("shows the counts of the three files and says Confere", async () => {
    open();

    const customers = await block(CUSTOMERS);
    expect(stat(customers, "Lidas")).toHaveTextContent("1.200");
    expect(stat(customers, "Carregadas")).toHaveTextContent("1.198");
    expect(stat(customers, "Descartadas")).toHaveTextContent("1");
    expect(stat(customers, "Pendentes")).toHaveTextContent("1");
    expect(within(customers).getByText("3 corrigidas")).toBeInTheDocument();
    expect(
      within(await block(ORDERS)).getByText("1 corrigida"),
    ).toBeInTheDocument();
    for (const file of [CUSTOMERS, ORDERS, TITLES]) {
      expect(
        within(await block(file)).getByText("Confere"),
      ).toBeInTheDocument();
    }
  });

  it("does not say Confere when a sum does not match", async () => {
    const report = historyLoad();
    report.files[1]!.rows = 4;
    open(report);

    expect(
      within(await block(ORDERS)).queryByText("Confere"),
    ).not.toBeInTheDocument();
    expect(
      within(await block(TITLES)).getByText("Confere"),
    ).toBeInTheDocument();
  });

  it("groups the reasons of each file, in Portuguese, with their counts", async () => {
    open();

    expect(texts(await block(CUSTOMERS), `Motivos de ${CUSTOMERS}`)).toEqual([
      "PendenteCNPJ inválido1",
      "DescartadaLinha em branco1",
    ]);
    expect(texts(await block(ORDERS), `Motivos de ${ORDERS}`)).toEqual([
      "PendenteProduto sem correspondência no catálogo2",
    ]);
  });

  it("shows the rule impacts only in the titles file", async () => {
    open();

    const titles = await block(TITLES);
    expect(
      within(titles).getByText("Correções e descartes"),
    ).toBeInTheDocument();
    expect(texts(titles, "Regras aplicadas")).toEqual([
      expect.stringMatching(
        /^Situação definida pela data de pagamento2 linhas · R\$\s1\.500,00$/,
      ),
      expect.stringMatching(/^A_RULE_OF_TOMORROW1 linha · R\$\s1,00$/),
    ]);
    expect(
      within(await block(CUSTOMERS)).queryByRole("list", {
        name: "Regras aplicadas",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows a pending row with its reason and, on demand, the original row", async () => {
    const user = open();
    const list = within(await block(CUSTOMERS)).getByRole("list", {
      name: `Linhas de ${CUSTOMERS}`,
    });
    const first = within(list).getAllByRole("listitem")[0]!;

    expect(first).toHaveTextContent("CNPJ inválido");
    expect(first).toHaveTextContent("linha 4");
    expect(first).toHaveTextContent("Pendente");
    expect(screen.queryByText("Loja Inventada")).not.toBeInTheDocument();

    await user.click(
      within(first).getByRole("button", { name: /^Ver linha original/ }),
    );
    expect(first).toHaveTextContent("Nome: Loja Inventada");
    expect(first).toHaveTextContent("CNPJ: 000");
    expect(first).toHaveTextContent("Obs: (vazio)");

    await user.click(within(first).getByRole("button", { name: /^Fechar/ }));
    expect(screen.queryByText("Loja Inventada")).not.toBeInTheDocument();
  });

  it("shows only the chosen file", async () => {
    const user = open();
    await block(CUSTOMERS);

    await user.selectOptions(screen.getByLabelText("Arquivo"), ORDERS);

    expect(await block(ORDERS)).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: CUSTOMERS }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: TITLES }),
    ).not.toBeInTheDocument();
  });

  it("shows only the rows of the chosen destination", async () => {
    const user = open();
    await block(CUSTOMERS);

    await user.selectOptions(screen.getByLabelText("Destino"), "DISCARDED");

    const customers = await block(CUSTOMERS);
    expect(texts(customers, `Linhas de ${CUSTOMERS}`)).toHaveLength(1);
    expect(
      within(customers).getByRole("list", { name: `Linhas de ${CUSTOMERS}` }),
    ).toHaveTextContent("Linha em branco");
    expect(
      within(await block(ORDERS)).getByText("Nenhuma linha neste filtro."),
    ).toBeInTheDocument();
  });

  it("says how many rows exist when more than 500", async () => {
    const report = historyLoad();
    report.files[0] = {
      ...report.files[0]!,
      rows: 2000,
      discarded: 700,
      pending: 102,
    };
    open(report);

    expect(
      await screen.findByText("Mostrando as 500 primeiras de 806 linhas"),
    ).toBeInTheDocument();
  });

  it("says nothing about a cut when every row is listed", async () => {
    open();
    await block(CUSTOMERS);

    expect(screen.queryByText(/^Mostrando as/)).not.toBeInTheDocument();
  });

  it("says how the line number counts", async () => {
    open();

    expect(
      await screen.findByText(
        "A linha conta a partir da primeira depois do cabeçalho.",
      ),
    ).toBeInTheDocument();
  });

  it("says when the rows of a file were all left out by the cut", async () => {
    const report = historyLoad();
    report.files[2] = { ...report.files[2]!, rows: 700, discarded: 699 };
    report.rows = report.rows.filter((row) => row.file !== TITLES);
    open(report);

    expect(
      within(await block(TITLES)).getByText(
        "As linhas deste arquivo ficaram fora das 500 primeiras.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the command when the load never ran", async () => {
    answer(() => HttpResponse.json({ status: 404 }, { status: 404 }));
    open(null);

    expect(
      await screen.findByText("A carga ainda não rodou"),
    ).toBeInTheDocument();
    expect(screen.getByText("pnpm history:load")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says it is loading", async () => {
    answer(async () => {
      await delay("infinite");
      return HttpResponse.json(historyLoad());
    });
    open(null);

    expect(await screen.findByRole("status")).toHaveTextContent("Carregando");
  });

  it("offers to try again after a failure", async () => {
    answer(() => HttpResponse.json({ status: 500 }, { status: 500 }));
    const user = open(null);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar",
    );
    answer(() => HttpResponse.json(historyLoad()));
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await block(CUSTOMERS)).toBeInTheDocument();
  });
});
