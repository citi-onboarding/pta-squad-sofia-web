import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  ERP_DOWN_LABEL,
  SYNC_RUNS_URL,
  syncRun,
  syncRuns,
} from "@/features/erp-sync/__tests__/sync-runs-fixtures";
import {
  API_URL,
  HISTORY_LOAD_URL,
  historyLoad,
} from "@/features/historical-load/__tests__/history-load-fixtures";

import { SessionUserContext } from "../session-user";
import { AdminHome } from "./admin-home";

const user = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Lucas Inventado",
  email: "lucas@example.com",
  role: "ADMIN" as const,
};

const healthy = {
  ...syncRuns(),
  syncRuns: [syncRun("products", "2026-12-10T17:00:00.000Z")],
};

function open({
  load = () => HttpResponse.json(historyLoad()) as Response,
  runs = () => HttpResponse.json(syncRuns()) as Response,
} = {}) {
  server.use(http.get(HISTORY_LOAD_URL, load), http.get(SYNC_RUNS_URL, runs));
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext value={user}>
        <MemoryRouter>
          <AdminHome apiClient={createApiClient({ baseUrl: API_URL })} />
        </MemoryRouter>
      </SessionUserContext>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const needs = () => screen.findByRole("region", { name: "Precisa de você" });

describe("AdminHome", () => {
  it("is titled Início, with the person above it", () => {
    open();

    expect(
      screen.getByRole("heading", { level: 1, name: "Início" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Lucas Inventado · \d/)).toBeInTheDocument();
  });

  it("lists the failed synchronization and the pending rows", async () => {
    open();
    const area = await needs();

    expect(
      await within(area).findByText("Sincronização com falha"),
    ).toBeInTheDocument();
    expect(area).toHaveTextContent(`Última falha: ${ERP_DOWN_LABEL}.`);
    expect(area).toHaveTextContent("3 linhas para conferir em 3 arquivos.");
    expect(area).toHaveTextContent("2itens");
    expect(
      within(area).getByRole("link", { name: "Ver pendências da carga" }),
    ).toHaveAttribute("href", "/carga-do-historico");
    expect(
      within(area).getByRole("link", { name: "Ver sincronização" }),
    ).toHaveAttribute("href", "/sincronizacao");
  });

  it("says Tudo em dia when nothing is pending and the sync recovered", async () => {
    open({
      load: () => HttpResponse.json({ status: 404 }, { status: 404 }),
      runs: () =>
        HttpResponse.json({
          ...healthy,
          syncRuns: [
            ...healthy.syncRuns,
            syncRun("products", "2026-12-10T16:00:00.000Z", "FAILED"),
          ],
        }),
    });

    expect(await screen.findByText("Tudo em dia.")).toBeInTheDocument();
    expect(screen.getByText("nada pendente")).toBeInTheDocument();
  });

  it("looks past a run still going to the last finished one of each data", async () => {
    open({
      runs: () =>
        HttpResponse.json({
          ...healthy,
          syncRuns: [
            {
              ...syncRun("products", "2026-12-10T18:00:00.000Z", "RUNNING"),
              finishedAt: null,
            },
            syncRun("customers", "2026-12-10T17:30:00.000Z"),
            syncRun("products", "2026-12-10T17:00:00.000Z", "FAILED"),
          ],
        }),
    });

    expect(
      await screen.findByText("Sincronização com falha"),
    ).toBeInTheDocument();
  });

  it("links to the two administrator screens only", async () => {
    open();

    expect(
      await screen.findByRole("link", {
        name: /Carga do histórico Última em 09\/12, 07:40/,
      }),
    ).toHaveAttribute("href", "/carga-do-historico");
    expect(
      await screen.findByRole("link", {
        name: /Sincronização com o ERP Última que deu certo: 10\/12 14:02/,
      }),
    ).toHaveAttribute("href", "/sincronizacao");
    expect(screen.queryByText("Usuários")).not.toBeInTheDocument();
    expect(screen.queryByText("Auditoria")).not.toBeInTheDocument();
  });

  it("does not say Tudo em dia when a report cannot be read, and tries again", async () => {
    const person = open({
      load: () => HttpResponse.json({ status: 500 }, { status: 500 }),
      runs: () => HttpResponse.json(healthy),
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar",
    );
    expect(screen.queryByText("Tudo em dia.")).not.toBeInTheDocument();
    server.use(
      http.get(HISTORY_LOAD_URL, () =>
        HttpResponse.json({ status: 404 }, { status: 404 }),
      ),
    );
    await person.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(await screen.findByText("Tudo em dia.")).toBeInTheDocument();
  });
});
