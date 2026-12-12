import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import {
  API_URL,
  CONTRACTS_URL,
  contractList,
  sixContracts,
  surubim,
} from "@/features/contracts/__tests__/contracts-fixtures";

import { ContractsPage } from "./contracts-page";

// Spec: contracts — "Contracts list", "Amendments" and "List states". MSW only
// answers the HTTP calls; the page, its query and its components are real.
const DESCRIPTION =
  "Ordenados pela data limite de aviso. Data limite = fim da vigência − aviso prévio.";

// The notices block asks for its own list; most tests here do not care.
beforeEach(() => {
  server.use(
    http.get(`${API_URL}/api/v1/contracts/notices`, () =>
      HttpResponse.json(contractList([])),
    ),
  );
});

function answer(resolver: Parameters<typeof http.get>[1]) {
  server.use(http.get(CONTRACTS_URL, resolver));
}

function open() {
  const apiClient = createApiClient({ baseUrl: API_URL });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={["/contratos"]}>
        <ContractsPage apiClient={apiClient} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const customers = () =>
  within(screen.getByRole("table", { name: "Contratos" }))
    .getAllByRole("rowheader")
    .map((cell) => cell.textContent?.split("C0")[0]);

describe("ContractsPage", () => {
  it("shows the title, the sentence and the contracts in the API order", async () => {
    answer(() => HttpResponse.json(contractList(sixContracts)));
    open();

    expect(
      screen.getByRole("heading", { level: 1, name: "Contratos" }),
    ).toBeInTheDocument();
    expect(screen.getByText(DESCRIPTION)).toBeInTheDocument();
    await waitFor(() =>
      expect(customers()).toEqual([
        "Construções Ipojuca S.A.",
        "Construções Sobral S.A.",
        "Serviços Elétricos Palmares Ltda",
        "Comercial Surubim Ltda",
        "Materiais Belo Jardim S.A.",
        "Construtora Maracatu Ltda",
      ]),
    );
    expect(screen.getByText("Avisar até 30/12/2026")).toBeInTheDocument();
  });

  it("marks the table busy while the list has not answered", async () => {
    answer(async () => {
      await delay("infinite");
      return HttpResponse.json(contractList([]));
    });
    open();

    expect(await screen.findByRole("table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("shows the empty state when there is no contract", async () => {
    answer(() => HttpResponse.json(contractList([])));
    open();

    expect(
      await screen.findByText("Nenhum contrato salvo"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Os contratos entram pela triagem de documentos."),
    ).toBeInTheDocument();
  });

  it("shows the error with Tentar de novo, and the list after the retry", async () => {
    let failing = true;
    answer(() =>
      failing
        ? HttpResponse.json(
            { type: "about:blank", title: "Error", status: 500 },
            { status: 500 },
          )
        : HttpResponse.json(contractList(sixContracts)),
    );
    const user = open();

    expect(
      await screen.findByText("Contratos indisponíveis"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Não foi possível carregar os contratos agora. Tente de novo.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    failing = false;
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => expect(customers()).toHaveLength(6));
    expect(
      screen.queryByText("Contratos indisponíveis"),
    ).not.toBeInTheDocument();
  });

  it("shows the error instead of a partial list for an answer outside the contract", async () => {
    answer(() =>
      HttpResponse.json(
        contractList([
          ...sixContracts.slice(0, 5),
          { ...surubim, noticeDays: "30" },
        ]),
      ),
    );
    open();

    expect(
      await screen.findByText("Contratos indisponíveis"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("opens the Surubim amendments from the list and closes them with Esc", async () => {
    answer(() => HttpResponse.json(contractList(sixContracts)));
    const user = open();

    const [wide] = await screen.findAllByRole("button", {
      name: "1 aditivo do contrato CF-2025-016",
    });
    await user.click(wide!);

    const dialog = await screen.findByRole("dialog", {
      name: "Aditivos do CF-2025-016",
    });
    expect(dialog).toHaveTextContent("03/11/2026");

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(wide).toHaveFocus());
  });
});

// Spec: contracts — "Contract notices for the manager": the block sits above
// the list.
describe("ContractsPage notices", () => {
  it("shows the contract notices above the list", async () => {
    answer(() => HttpResponse.json(contractList(sixContracts)));
    server.use(
      http.get(`${API_URL}/api/v1/contracts/notices`, () =>
        HttpResponse.json(contractList([sixContracts[0]])),
      ),
    );
    open();

    const region = await screen.findByRole("region", {
      name: "Avisos de contrato",
    });
    expect(
      await within(region).findByText("Prazo de aviso vencido"),
    ).toBeInTheDocument();
  });
});
