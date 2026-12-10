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
  API_URL,
  CONTRACTS_URL,
  contractList,
  sixContracts,
} from "@/features/contracts/__tests__/contracts-fixtures";
import {
  PROPOSALS_URL,
  palmaresQueueItem,
  problem,
  queue,
  surubimQueueItem,
} from "@/features/contracts/__tests__/proposal-fixtures";

import { ContractsPage } from "./contracts-page";

// Spec: contracts — "Contracts waiting for review". MSW only answers HTTP.
function answerQueue(resolver: Parameters<typeof http.get>[1]) {
  server.use(
    http.get(CONTRACTS_URL, () =>
      HttpResponse.json(contractList(sixContracts)),
    ),
    http.get(PROPOSALS_URL, resolver),
  );
}

function open() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={["/contratos"]}>
        <ContractsPage apiClient={createApiClient({ baseUrl: API_URL })} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

async function section() {
  return screen.findByRole("region", { name: "Para conferir" });
}

// The proposals only, not the warnings listed inside each one.
async function proposals() {
  const list = await within(await section()).findByRole("list", {
    name: "Contratos para conferir",
  });
  return within(list)
    .getAllByRole("listitem")
    .filter((item) => item.parentElement === list);
}

describe("ContractsPage — Para conferir", () => {
  it("shows the oldest upload first, whatever order the API sends", async () => {
    answerQueue(() =>
      HttpResponse.json(queue([palmaresQueueItem, surubimQueueItem])),
    );
    open();

    const items = await proposals();
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining("contrato-surubim.pdf"),
      expect.stringContaining("contrato-palmares.pdf"),
    ]);
  });

  it("shows each proposal with its number, customer, sender, day, state and warnings", async () => {
    answerQueue(() => HttpResponse.json(queue([surubimQueueItem])));
    open();

    const [item] = await proposals();
    const surubim = within(item!);
    expect(surubim.getByText("contrato-surubim.pdf")).toBeInTheDocument();
    expect(surubim.getByText("CF-2025-016")).toBeInTheDocument();
    expect(surubim.getByText("Ana Souza · Vendedor")).toBeInTheDocument();
    expect(surubim.getByText("05/12/2026")).toBeInTheDocument();
    expect(surubim.getByText("Pronto para conferir")).toBeInTheDocument();
    const warnings = within(surubim.getByRole("list", { name: "Avisos" }))
      .getAllByRole("listitem")
      .map((warning) => warning.textContent);
    expect(warnings).toEqual(["Sem cliente", "Aditivo aguardando o contrato"]);
    expect(surubim.getByRole("link", { name: /Conferir/ })).toHaveAttribute(
      "href",
      `/contratos/conferir/${surubimQueueItem.documentId}`,
    );
  });

  it("shows the queue with a warning the portal does not know, leaving it out", async () => {
    answerQueue(() =>
      HttpResponse.json(
        queue([
          { ...surubimQueueItem, flags: ["SOMETHING_NEW", "NO_CUSTOMER"] },
        ]),
      ),
    );
    open();

    const [item] = await proposals();
    const warnings = within(within(item!).getByRole("list", { name: "Avisos" }))
      .getAllByRole("listitem")
      .map((warning) => warning.textContent);
    expect(warnings).toEqual(["Sem cliente"]);
  });

  it("shows the customer name, its code when the name is blank, and the sales manager role", async () => {
    answerQueue(() =>
      HttpResponse.json(
        queue([
          palmaresQueueItem,
          {
            ...surubimQueueItem,
            customer: { code: "C0042", name: "  " },
            contractNumber: null,
            status: "FAILED",
            flags: [],
          },
        ]),
      ),
    );
    open();

    const region = await section();
    expect(
      await within(region).findByText("Serviços Elétricos Palmares Ltda"),
    ).toBeInTheDocument();
    expect(
      within(region).getByText("Marina Lima · Gerente comercial"),
    ).toBeInTheDocument();
    expect(within(region).getByText("C0042")).toBeInTheDocument();
    expect(within(region).getByText("Sem número")).toBeInTheDocument();
    expect(within(region).getByText("Leitura falhou")).toBeInTheDocument();
  });

  it.each([
    ["EXTRACTING", "Lendo o contrato"],
    ["READY", "Pronto para conferir"],
    ["FAILED", "Leitura falhou"],
  ])("names the state %s as %j", async (status, label) => {
    answerQueue(() =>
      HttpResponse.json(queue([{ ...palmaresQueueItem, status }])),
    );
    open();

    expect(await within(await section()).findByText(label)).toBeInTheDocument();
  });

  it.each([
    ["NO_CUSTOMER", "Sem cliente"],
    ["DUPLICATE_CONTRACT", "Contrato já salvo"],
    ["DUPLICATE_AMENDMENT", "Aditivo já salvo"],
    ["WAITING_FOR_CONTRACT", "Aditivo aguardando o contrato"],
    ["MISSING_FIELDS", "Campos a preencher"],
    ["TERM_DISAGREES", "Fim e prazo em meses não batem"],
  ])("writes the warning %s as %j", async (flag, text) => {
    answerQueue(() =>
      HttpResponse.json(queue([{ ...palmaresQueueItem, flags: [flag] }])),
    );
    open();

    const warnings = await within(await section()).findByRole("list", {
      name: "Avisos",
    });
    expect(within(warnings).getByText(text)).toBeInTheDocument();
  });

  it("says when nothing waits for review and still shows the list", async () => {
    answerQueue(() => HttpResponse.json(queue([])));
    open();

    expect(
      await within(await section()).findByText(
        "Nenhum contrato para conferir.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Serviços Elétricos Palmares Ltda"),
    ).toBeInTheDocument();
  });

  it("offers Tentar de novo when the queue fails, and still shows the list", async () => {
    let calls = 0;
    answerQueue(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(problem(500), { status: 500 })
        : HttpResponse.json(queue([palmaresQueueItem]));
    });
    const user = open();

    const region = await section();
    expect(
      await within(region).findByText(
        "Não foi possível carregar os contratos para conferir.",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("table", { name: "Contratos" }),
    ).toBeInTheDocument();

    await user.click(
      within(region).getByRole("button", { name: "Tentar de novo" }),
    );
    expect(
      await within(region).findByText("contrato-palmares.pdf"),
    ).toBeInTheDocument();
  });

  it("puts the section above the contracts list", async () => {
    answerQueue(() => HttpResponse.json(queue([palmaresQueueItem])));
    open();

    const region = await section();
    const table = await screen.findByRole("table", { name: "Contratos" });
    expect(
      region.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
