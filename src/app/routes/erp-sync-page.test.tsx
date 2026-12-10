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
  ERP_DOWN_LABEL,
  SYNC_RUNS_URL,
  syncRun,
  syncRuns,
} from "@/features/erp-sync/__tests__/sync-runs-fixtures";

import { ErpSyncPage } from "./erp-sync-page";

// Spec: erp-sync. MSW only answers the HTTP call.
function answer(resolver: Parameters<typeof http.get>[1]) {
  server.use(http.get(SYNC_RUNS_URL, resolver));
}

function open(runs: unknown = syncRuns()) {
  if (runs !== null) {
    answer(() => HttpResponse.json(runs as object));
  }
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <ErpSyncPage apiClient={createApiClient({ baseUrl: API_URL })} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const table = (name: string) => screen.findByRole("table", { name });
const bodyRows = (element: HTMLElement) =>
  within(element).getAllByRole("row").slice(1);

describe("ErpSyncPage", () => {
  it("shows the last successful run above the title and the sentence", async () => {
    open();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "A cada hora o portal busca no ERP só o que mudou. Toda madrugada confere tudo.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Última rodada que deu certo: 10/12 14:02"),
    ).toBeInTheDocument();
  });

  it("shows start, end, counts and situation of each synchronization", async () => {
    open();

    const [failed, succeeded] = bodyRows(await table("Sincronizações"));
    expect(failed).toHaveTextContent("10/12 14:00");
    expect(failed).toHaveTextContent("até 10/12 14:01");
    expect(failed).toHaveTextContent("Produtos e preços");
    expect(failed).toHaveTextContent(`Falhou · ${ERP_DOWN_LABEL}`);
    expect(succeeded).toHaveTextContent("Clientes");
    expect(succeeded).toHaveTextContent("312 lidos · 18 gravados");
    expect(within(succeeded!).getByText("OK")).toBeInTheDocument();
  });

  it("shows the jobs in a second table with their origin and error", async () => {
    open();

    const [reconcile, stuck] = bodyRows(await table("Jobs"));
    expect(reconcile).toHaveTextContent("Conferência completa");
    expect(reconcile).toHaveTextContent("Agendada");
    expect(reconcile).toHaveTextContent(`Falhou · ${ERP_DOWN_LABEL}`);
    expect(stuck).toHaveTextContent("Pedidos presos no envio");
    expect(stuck).toHaveTextContent("Manual");
    expect(stuck).toHaveTextContent("sem fim registrado");
  });

  it("keeps only the failures in both tables when Só falhas is on", async () => {
    const user = open();
    await table("Jobs");
    const chip = screen.getByRole("button", { name: "Só falhas" });
    expect(chip).toHaveAttribute("aria-pressed", "false");

    await user.click(chip);

    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(bodyRows(await table("Sincronizações"))).toHaveLength(1);
    expect(bodyRows(await table("Jobs"))).toHaveLength(1);
  });

  it("says when a list is cut at the 50 most recent", async () => {
    open({
      ...syncRuns(),
      syncRuns: Array.from({ length: 50 }, (_, index) =>
        syncRun(
          "customers",
          new Date(Date.UTC(2026, 11, 1, index)).toISOString(),
        ),
      ),
    });
    await table("Sincronizações");

    // Only the synchronizations are at the limit; the jobs are not.
    expect(screen.getAllByText("As 50 mais recentes")).toHaveLength(1);
    expect(screen.queryByText(/de cada rotina/)).not.toBeInTheDocument();
  });

  it("says when some job is cut at its 20 most recent", async () => {
    const [reconcile, stuck] = syncRuns().jobRuns;
    open({
      ...syncRuns(),
      jobRuns: [...Array.from({ length: 20 }, () => stuck), reconcile],
    });
    await table("Jobs");

    expect(
      screen.getByText("As 20 mais recentes de cada rotina"),
    ).toBeInTheDocument();
    expect(screen.queryByText("As 50 mais recentes")).not.toBeInTheDocument();
  });

  it("says that nothing was recorded", async () => {
    open({ lastSuccessAt: null, syncRuns: [], jobRuns: [] });

    expect(
      await screen.findByText("Nenhuma sincronização registrada"),
    ).toBeInTheDocument();
    expect(screen.getByText("Nenhum job registrado")).toBeInTheDocument();
    expect(
      screen.getByText("Ainda não houve rodada completa que deu certo"),
    ).toBeInTheDocument();
  });

  it("says it is loading", async () => {
    answer(async () => {
      await delay("infinite");
      return HttpResponse.json(syncRuns());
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
    answer(() => HttpResponse.json(syncRuns()));
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await table("Jobs")).toBeInTheDocument();
  });
});
