import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionUser } from "@/features/auth/types/session";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";
import { ToastProvider } from "@/shared/ui/toast";

import {
  API_URL,
  CONTRACTS_URL,
  contractList,
} from "@/features/contracts/__tests__/contracts-fixtures";
import {
  PALMARES_DOCUMENT,
  PROPOSALS_URL,
  documentFileUrl,
  palmaresContract,
  palmaresProposal,
  problem,
  proposalUrl,
  queue,
  surubimProposal,
} from "@/features/contracts/__tests__/proposal-fixtures";

import { SessionUserContext } from "../session-user";

import { ContractReviewPage } from "./contract-review-page";
import { ContractsPage } from "./contracts-page";
import { TriagePage } from "./triage-page";

// Spec: contracts — "Review a proposal next to its PDF", "Save and discard a
// proposal" and "Review errors by code". MSW only answers HTTP; the page,
// its queries and its components are real.
const MANAGER: SessionUser = {
  id: "00000000-0000-4000-8000-000000000009",
  name: "Marina Lima",
  email: "marina@example.com",
  role: "SALES_MANAGER",
};
const NO_ACCESS = "Você não tem acesso a esta página";
const ENGLISH = "An English detail the screen must never show.";

beforeEach(() => {
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: () => "blob:http://localhost/1",
      revokeObjectURL: vi.fn(),
    }),
  );
  // jsdom does not scroll.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

type Calls = { save: unknown[]; discard: number; extraction: number };

function answer(proposal: JsonBodyType, documentId = PALMARES_DOCUMENT) {
  const calls: Calls = { save: [], discard: 0, extraction: 0 };
  server.use(
    http.get(proposalUrl(documentId), () => HttpResponse.json(proposal)),
    http.get(documentFileUrl(documentId), () =>
      HttpResponse.arrayBuffer(new Uint8Array([37, 80, 68, 70, 45]).buffer, {
        headers: { "Content-Type": "application/pdf" },
      }),
    ),
    http.get(CONTRACTS_URL, () => HttpResponse.json(contractList([]))),
    http.get(PROPOSALS_URL, () => HttpResponse.json(queue([]))),
  );
  return calls;
}

function answerSave(
  calls: Calls,
  respond: () => Response | Promise<Response> = () =>
    HttpResponse.json({ ...palmaresProposal, status: "SAVED" }),
  documentId = PALMARES_DOCUMENT,
) {
  server.use(
    http.post(proposalUrl(documentId, "save"), async ({ request }) => {
      calls.save.push(await request.json());
      return respond();
    }),
  );
}

function open(documentId = PALMARES_DOCUMENT, fakeTimers = false) {
  const apiClient = createApiClient({ baseUrl: API_URL });
  const router = createMemoryRouter(
    [
      {
        path: "/contratos/conferir/:documentId",
        element: <ContractReviewPage apiClient={apiClient} />,
      },
      { path: "/contratos", element: <ContractsPage apiClient={apiClient} /> },
      { path: "/triagem", element: <TriagePage apiClient={apiClient} /> },
    ],
    { initialEntries: [`/contratos/conferir/${documentId}`] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <SessionUserContext.Provider value={MANAGER}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionUserContext.Provider>
    </QueryClientProvider>,
  );
  const user = fakeTimers
    ? userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    : userEvent.setup();
  return { user, router };
}

// /triagem for the same document: a contract whose customer is outside the
// uploader's portfolio, which only the sales manager may choose (B4).
function answerTriage() {
  const outside = {
    code: "C0187",
    name: "Atacado Sertão",
    outsidePortfolio: true,
  };
  const triage = {
    documentId: PALMARES_DOCUMENT,
    runId: "r-1",
    documentType: "CONTRACT",
    reason: "Contrato de fornecimento.",
    customer: outside,
    candidates: [],
    observations: [],
    steps: [],
    costUsd: 0.001,
  };
  const documents = `${API_URL}/api/v1/documents`;
  const chosen: unknown[] = [];
  server.use(
    http.get(`${documents}/quota`, () =>
      HttpResponse.json({ limit: 30, usedToday: 0 }),
    ),
    http.get(`${documents}/${PALMARES_DOCUMENT}`, () =>
      HttpResponse.json({
        id: PALMARES_DOCUMENT,
        status: "READ",
        originalName: "contrato-palmares.pdf",
        sizeBytes: 5,
        pageCount: 1,
        readable: true,
        uploadedAt: "2026-12-07T13:00:00.000Z",
        readAt: "2026-12-07T13:00:11.000Z",
      }),
    ),
    http.post(`${documents}/${PALMARES_DOCUMENT}/triage`, () =>
      HttpResponse.json(triage),
    ),
    http.post(
      `${documents}/${PALMARES_DOCUMENT}/customer`,
      async ({ request }) => {
        chosen.push(await request.json());
        server.use(
          http.get(proposalUrl(PALMARES_DOCUMENT), () =>
            HttpResponse.json({
              ...palmaresProposal,
              customer: { code: outside.code, name: outside.name },
            }),
          ),
        );
        return HttpResponse.json(triage);
      },
    ),
  );
  return chosen;
}

// Each contract and amendment is a section titled outside its box.
async function group(name: string | RegExp) {
  return screen.findByRole("region", { name });
}

// A save or discard error is said twice: on the page and in the bottom
// message. Page texts are looked up in the page.
async function inPage(text: string) {
  return within(await screen.findByRole("main")).findByText(text);
}

function computed(scope: HTMLElement, term: string) {
  return within(scope).getByText(term, { selector: "dt" }).nextElementSibling
    ?.textContent;
}

describe("ContractReviewPage — review next to the PDF", () => {
  it("shows the title, the file name, the PDF and the customer read only", async () => {
    answer(palmaresProposal);
    const chosen = answerTriage();
    const { user } = open();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Conferir contrato",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByTitle("Prévia de contrato-palmares.pdf"),
    ).toBeInTheDocument();
    const customer = screen.getByRole("region", { name: "Cliente" });
    expect(
      within(customer).getByText("Serviços Elétricos Palmares Ltda"),
    ).toBeInTheDocument();
    expect(within(customer).getByText("C0107")).toBeInTheDocument();
    expect(within(customer).queryByRole("textbox")).not.toBeInTheDocument();
    await user.click(
      within(customer).getByRole("link", { name: "Trocar cliente" }),
    );
    await user.click(await screen.findByRole("button", { name: "É este" }));
    await user.click(
      await screen.findByRole("link", { name: "Conferir contrato" }),
    );

    expect(chosen).toEqual([{ customerCode: "C0187" }]);
    expect(await screen.findByText("Atacado Sertão")).toBeInTheDocument();
  });

  it("opens the review with a warning the portal does not know, leaving it out", async () => {
    answer({
      ...palmaresProposal,
      flags: [
        { code: "SOMETHING_NEW", item: 0 },
        { code: "TERM_DISAGREES", item: 0 },
      ],
    });
    open();

    expect(
      await screen.findByText(
        "O fim escrito e o prazo em meses não batem; vale o fim escrito.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    expect(screen.queryByText(/SOMETHING_NEW/)).not.toBeInTheDocument();
  });

  it("titles each contract as a section with its line, above the box and not inside it", async () => {
    answer(palmaresProposal);
    open();

    const contract = await group("Contrato CF-2026-005");
    const title = within(contract).getByRole("heading", {
      level: 2,
      name: "Contrato CF-2026-005",
    });
    expect(contract).toHaveClass("border-t-2");
    expect(title.closest("fieldset")).toBeNull();
    expect(contract.querySelector("legend")).toBeNull();
  });

  it("fills each field with the API value and shows the document's text below it", async () => {
    answer(palmaresProposal);
    open();

    const contract = await group("Contrato CF-2026-005");
    const start = within(contract).getByLabelText("Início");
    expect(start).toHaveValue("2026-03-01");
    expect(start).toHaveAccessibleDescription(
      expect.stringContaining("No documento: 1º de março de 2026"),
    );
    expect(start).toHaveAccessibleDescription(
      expect.stringContaining(
        "Trecho: vigência a partir de 1º de março de 2026",
      ),
    );
    expect(within(contract).getByLabelText("Número do contrato")).toHaveValue(
      "CF-2026-005",
    );
    expect(within(contract).getByLabelText("Fim")).toHaveValue("2027-02-28");
    expect(within(contract).getByLabelText("Aviso prévio (dias)")).toHaveValue(
      60,
    );
    expect(
      within(contract).getByLabelText("Renovação automática"),
    ).toHaveDisplayValue("Sim");
    expect(
      within(contract).getByLabelText("Volume mínimo mensal (R$)"),
    ).toHaveValue("15.000,00");
    expect(
      within(contract).getByLabelText("Assinado em"),
    ).toHaveAccessibleDescription("Não encontrado no documento");
    expect(
      within(contract).queryByLabelText("Número do aditivo"),
    ).not.toBeInTheDocument();
  });

  it("shows the end in force and the notice deadline the API computed", async () => {
    answer(palmaresProposal);
    open();

    const contract = await group("Contrato CF-2026-005");
    expect(computed(contract, "Fim da vigência")).toBe("28/02/2027");
    expect(computed(contract, "Data limite de aviso")).toBe("30/12/2026");
  });

  it("does not recompute the deadline when a field changes", async () => {
    answer(palmaresProposal);
    const { user } = open();

    const contract = await group("Contrato CF-2026-005");
    const notice = within(contract).getByLabelText("Aviso prévio (dias)");
    await user.clear(notice);
    await user.type(notice, "90");
    expect(computed(contract, "Data limite de aviso")).toBe("30/12/2026");
  });

  it("says A calcular when the API computed no deadline", async () => {
    answer({
      ...palmaresProposal,
      items: [
        {
          ...palmaresContract,
          conditions: {
            ...palmaresContract.conditions,
            endDate: null,
            noticeDeadline: null,
          },
        },
      ],
    });
    open();

    const contract = await group("Contrato CF-2026-005");
    expect(computed(contract, "Fim da vigência")).toBe("A calcular");
    expect(computed(contract, "Data limite de aviso")).toBe("A calcular");
  });

  it("shows markup from the document as text", async () => {
    const markup = "<img src=x onerror=alert(1)>";
    answer({
      ...palmaresProposal,
      items: [
        {
          ...palmaresContract,
          paymentTerms: { value: "Boleto", text: markup, excerpt: markup },
        },
      ],
      observations: [{ text: markup, fromDocument: true }],
    });
    open();

    const contract = await group("Contrato CF-2026-005");
    expect(
      within(contract).getByLabelText("Condição de pagamento"),
    ).toHaveAccessibleDescription(expect.stringContaining(`Trecho: ${markup}`));
    expect(
      screen.getAllByText(markup, { exact: false }).length,
    ).toBeGreaterThan(0);
    expect(document.querySelector("img")).toBeNull();
  });

  it("titles an amendment, leaves out its start and marks the inherited conditions", async () => {
    answer(surubimProposal);
    open();

    expect(await group("Contrato CF-2025-016")).toBeInTheDocument();
    const amendment = await group("Aditivo nº 1 do contrato CF-2025-016");
    expect(
      within(amendment).queryByLabelText("Início"),
    ).not.toBeInTheDocument();
    expect(within(amendment).getByLabelText("Número do aditivo")).toHaveValue(
      1,
    );
    expect(
      within(amendment).getByLabelText("Aviso prévio (dias)"),
    ).toHaveAccessibleDescription("Vem do contrato");
    expect(computed(amendment, "Fim da vigência")).toBe("15/05/2027");
    expect(computed(amendment, "Data limite de aviso")).toBe("15/04/2027");
  });

  it("says Sem número where a number is missing", async () => {
    answer({
      ...palmaresProposal,
      items: [
        {
          ...palmaresContract,
          number: { value: null, text: null, excerpt: null },
        },
      ],
    });
    open();

    expect(await group("Contrato sem número")).toBeInTheDocument();
  });

  it("shows Sem cliente, the observations and the warnings of the proposal", async () => {
    answer({
      ...surubimProposal,
      flags: [
        ...surubimProposal.flags,
        { code: "TERM_DISAGREES", item: 0 },
        { code: "EXCERPT_NOT_FOUND", item: 1, field: "number" },
      ],
    });
    open();

    const customer = await screen.findByRole("region", { name: "Cliente" });
    expect(within(customer).getByText("Sem cliente")).toBeInTheDocument();
    expect(
      screen.getByText("O aditivo cita o contrato em duas linhas."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O fim escrito e o prazo em meses não batem; vale o fim escrito.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Um campo foi deixado em branco porque o trecho não estava no documento.",
      ),
    ).toBeInTheDocument();
  });
});

describe("ContractReviewPage — states of the proposal", () => {
  it("says the contract is being read, without the form, and asks again until it is ready", async () => {
    let calls = 0;
    answer(palmaresProposal);
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () => {
        calls += 1;
        return HttpResponse.json({
          ...palmaresProposal,
          status: calls === 1 ? "EXTRACTING" : "READY",
        });
      }),
    );
    open();

    expect(
      await screen.findByText(
        "Lendo o contrato. Isso pode levar alguns segundos.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Salvar" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Salvar" }, { timeout: 5_000 }),
    ).toBeInTheDocument();
  });

  it("offers Tentar de novo and Descartar when the reading failed", async () => {
    const calls = answer({ ...palmaresProposal, status: "FAILED", items: [] });
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "extraction"), () => {
        calls.extraction += 1;
        return HttpResponse.json({ ...palmaresProposal, status: "EXTRACTING" });
      }),
    );
    const { user } = open();

    expect(
      await screen.findByText("Não foi possível ler o contrato."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Descartar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Salvar" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(
      await screen.findByText(
        "Lendo o contrato. Isso pode levar alguns segundos.",
      ),
    ).toBeInTheDocument();
    expect(calls.extraction).toBe(1);
  });

  it("shows the read-again limit in Portuguese", async () => {
    answer({ ...palmaresProposal, status: "FAILED", items: [] });
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "extraction"), () =>
        HttpResponse.json(problem(429, "extraction_retry_limit"), {
          status: 429,
        }),
      ),
    );
    const { user } = open();

    await user.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );
    expect(
      await inPage(
        "Este contrato atingiu o limite de leituras de hoje. Tente amanhã.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["SAVED", "Este contrato já foi salvo."],
    ["DISCARDED", "Esta proposta foi descartada."],
  ])("says a %s proposal is decided, with no buttons", async (status, text) => {
    answer({ ...palmaresProposal, status });
    open();

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar aos contratos" }),
    ).toHaveAttribute("href", "/contratos");
    expect(
      screen.queryByRole("button", { name: "Salvar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Descartar" }),
    ).not.toBeInTheDocument();
  });

  it("says the document has no contract to review on a 404", async () => {
    answer(palmaresProposal);
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () =>
        HttpResponse.json(problem(404, "proposal_not_found"), { status: 404 }),
      ),
    );
    open();

    expect(
      await screen.findByText("Este documento não tem contrato para conferir."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar aos contratos" }),
    ).toBeInTheDocument();
  });

  it("shows the no-access page when the API refuses the proposal", async () => {
    answer(palmaresProposal);
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () =>
        HttpResponse.json(problem(403), { status: 403 }),
      ),
    );
    open();

    expect(await screen.findByText(NO_ACCESS)).toBeInTheDocument();
  });
});

describe("ContractReviewPage — save and discard", () => {
  it("saves the reviewed values without a customer and goes to the list with Contrato salvo.", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls);
    const { user, router } = open();

    const contract = await group("Contrato CF-2026-005");
    const notice = within(contract).getByLabelText("Aviso prévio (dias)");
    await user.clear(notice);
    await user.type(notice, "90");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Contrato salvo.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/contratos");
    expect(calls.save).toEqual([
      {
        items: [
          {
            kind: "CONTRACT",
            number: "CF-2026-005",
            startDate: "2026-03-01",
            endDate: "2027-02-28",
            noticeDays: 90,
            autoRenewal: true,
            minMonthlyVolumeCents: 1_500_000,
          },
        ],
      },
    ]);
  });

  it("leaves out a cleared field and sends the term in months and Não", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls);
    const { user } = open();

    const contract = await group("Contrato CF-2026-005");
    await user.clear(
      within(contract).getByLabelText("Volume mínimo mensal (R$)"),
    );
    await user.clear(within(contract).getByLabelText("Fim"));
    await user.type(within(contract).getByLabelText("Prazo em meses"), "12");
    await user.selectOptions(
      within(contract).getByLabelText("Renovação automática"),
      "Não",
    );
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await screen.findByText("Contrato salvo.");
    expect(calls.save).toEqual([
      {
        items: [
          {
            kind: "CONTRACT",
            number: "CF-2026-005",
            startDate: "2026-03-01",
            durationMonths: 12,
            noticeDays: 60,
            autoRenewal: false,
          },
        ],
      },
    ]);
  });

  it("sends one item per extracted item, in order, the amendment without a start", async () => {
    const calls = answer(surubimProposal, surubimProposal.documentId);
    answerSave(calls, undefined, surubimProposal.documentId);
    const { user } = open(surubimProposal.documentId);

    await group("Aditivo nº 1 do contrato CF-2025-016");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await screen.findByText("Contrato salvo.");
    expect(calls.save).toEqual([
      {
        items: [
          {
            kind: "CONTRACT",
            number: "CF-2025-016",
            startDate: "2025-11-16",
            endDate: "2026-11-15",
            noticeDays: 30,
            autoRenewal: false,
            paymentTerms: "Boleto 28 dias",
          },
          {
            kind: "AMENDMENT",
            number: "CF-2025-016",
            amendmentNumber: 1,
            endDate: "2027-05-15",
          },
        ],
      },
    ]);
  });

  it("refuses an invalid volume in the field without calling the API", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls);
    const { user } = open();

    const contract = await group("Contrato CF-2026-005");
    const volume = within(contract).getByLabelText("Volume mínimo mensal (R$)");
    await user.clear(volume);
    await user.type(volume, "15.000,999");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(volume).toHaveAccessibleDescription(
      expect.stringContaining("Use o formato 1.234,56."),
    );
    expect(volume).toHaveAttribute("aria-invalid", "true");
    expect(calls.save).toEqual([]);
  });

  it("disables the buttons while saving", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls, async () => {
      await delay("infinite");
      return HttpResponse.json(palmaresProposal);
    });
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled(),
    );
    expect(screen.getByRole("button", { name: "Descartar" })).toBeDisabled();
  });

  it("discards only after confirming, and goes to the list with Contrato descartado.", async () => {
    const calls = answer(palmaresProposal);
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "discard"), () => {
        calls.discard += 1;
        return HttpResponse.json({ ...palmaresProposal, status: "DISCARDED" });
      }),
    );
    const { user, router } = open();

    await user.click(await screen.findByRole("button", { name: "Descartar" }));
    const confirm = screen.getByRole("alertdialog", {
      name: "Descartar este contrato? O PDF continua na triagem.",
    });
    await user.click(within(confirm).getByRole("button", { name: "Voltar" }));
    expect(calls.discard).toBe(0);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Descartar" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Descartar",
      }),
    );

    expect(await screen.findByText("Contrato descartado.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/contratos");
    expect(calls.discard).toBe(1);
  });
});

describe("ContractReviewPage — errors by code", () => {
  it("names the missing fields and keeps the typed values", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls, () =>
      HttpResponse.json(
        problem(422, "proposal_incomplete", {
          fields: [{ item: 0, field: "startDate" }],
        }),
        { status: 422 },
      ),
    );
    const { user } = open();

    const contract = await group("Contrato CF-2026-005");
    const start = within(contract).getByLabelText("Início");
    await user.clear(start);
    const notice = within(contract).getByLabelText("Aviso prévio (dias)");
    await user.clear(notice);
    await user.type(notice, "75");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await inPage("Preencha os campos obrigatórios."),
    ).toBeInTheDocument();
    expect(start).toHaveAccessibleDescription(
      expect.stringContaining("Obrigatório."),
    );
    expect(start).toHaveAttribute("aria-invalid", "true");
    expect(notice).toHaveValue(75);
  });

  it("names the contract an amendment waits for", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls, () =>
      HttpResponse.json(
        problem(409, "base_contract_not_saved", { number: "CF-2025-016" }),
        { status: 409 },
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Salvar" }));
    expect(
      await inPage("O contrato CF-2025-016 deste aditivo ainda não foi salvo."),
    ).toBeInTheDocument();
  });

  it("keeps the form when contracts cannot be saved yet", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls, () =>
      HttpResponse.json(problem(503, "contracts_unavailable"), { status: 503 }),
    );
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Salvar" }));
    expect(
      await inPage("Não é possível salvar contratos agora. Tente mais tarde."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Início")).toHaveValue("2026-03-01");
    expect(screen.queryByText(ENGLISH)).not.toBeInTheDocument();
  });

  it("offers Trocar cliente when the customer is missing, and saves after the choice", async () => {
    const calls = answer({ ...palmaresProposal, customer: null });
    const chosen = answerTriage();
    answerSave(calls, () =>
      HttpResponse.json(problem(409, "proposal_customer_missing"), {
        status: 409,
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Salvar" }));
    const alert = await within(await screen.findByRole("main")).findByRole(
      "alert",
    );
    expect(
      within(alert).getByText(
        "Escolha o cliente do documento antes de salvar.",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(alert).getByRole("link", { name: "Trocar cliente" }),
    );
    await user.click(await screen.findByRole("button", { name: "É este" }));
    await user.click(
      await screen.findByRole("link", { name: "Conferir contrato" }),
    );
    expect(chosen).toEqual([{ customerCode: "C0187" }]);
    expect(await screen.findByText("Atacado Sertão")).toBeInTheDocument();
    answerSave(calls);
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Contratos" }),
    ).toBeInTheDocument();
    expect(calls.save).toHaveLength(2);
  });

  it.each([
    [409, "contract_duplicate", "Este contrato ou aditivo já está salvo."],
    [409, "contract_customer_mismatch", "O contrato salvo é de outro cliente."],
    [
      422,
      "contract_invalid_dates",
      "As datas ou o aviso prévio não são válidos.",
    ],
    [
      409,
      "proposal_not_pending",
      "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página.",
    ],
    [400, undefined, "Algum valor não pode ser salvo. Confira os campos."],
  ])(
    "shows %i %s in Portuguese, never the English detail",
    async (status, code, text) => {
      const calls = answer(palmaresProposal);
      answerSave(calls, () =>
        HttpResponse.json(problem(status, code), { status }),
      );
      const { user } = open();

      await user.click(await screen.findByRole("button", { name: "Salvar" }));
      expect(await inPage(text)).toBeInTheDocument();
      expect(screen.queryByText(ENGLISH)).not.toBeInTheDocument();
    },
  );

  it("shows the no-access page when the API refuses the save", async () => {
    const calls = answer(palmaresProposal);
    answerSave(calls, () => HttpResponse.json(problem(403), { status: 403 }));
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Salvar" }));
    expect(await inPage(NO_ACCESS)).toBeInTheDocument();
  });

  it("shows a refused discard in Portuguese", async () => {
    answer(palmaresProposal);
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "discard"), () =>
        HttpResponse.json(problem(409, "proposal_not_pending"), {
          status: 409,
        }),
      ),
    );
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Descartar" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Descartar",
      }),
    );
    expect(
      await inPage(
        "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ["save", "Não é possível salvar contratos agora. Tente mais tarde."],
    [
      "discard",
      "Este contrato já foi salvo ou descartado, ou ainda está sendo lido. Recarregue a página.",
    ],
  ])(
    "shows a %s error in the bottom message and takes focus and scroll to the page alert",
    async (action, text) => {
      const calls = answer(palmaresProposal);
      answerSave(calls, () =>
        HttpResponse.json(problem(503, "contracts_unavailable"), {
          status: 503,
        }),
      );
      server.use(
        http.post(proposalUrl(PALMARES_DOCUMENT, "discard"), () =>
          HttpResponse.json(problem(409, "proposal_not_pending"), {
            status: 409,
          }),
        ),
      );
      const { user } = open();

      if (action === "save") {
        await user.click(await screen.findByRole("button", { name: "Salvar" }));
      } else {
        await user.click(
          await screen.findByRole("button", { name: "Descartar" }),
        );
        await user.click(
          within(screen.getByRole("alertdialog")).getByRole("button", {
            name: "Descartar",
          }),
        );
      }

      const messages = screen.getByRole("region", { name: "Mensagens" });
      expect(await within(messages).findByText(text)).toBeInTheDocument();
      const alert = within(screen.getByRole("main")).getByRole("alert");
      expect(within(alert).getByText(text)).toBeInTheDocument();
      await waitFor(() => {
        expect(document.activeElement).toContainElement(alert);
      });
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    },
  );
});

describe("ContractReviewPage — waiting for the reading", () => {
  const READING = "Lendo o contrato. Isso pode levar alguns segundos.";
  const SLOW = "A leitura está demorando. Tente de novo.";

  function alwaysReading() {
    const seen = { gets: 0, extraction: 0 };
    answer(palmaresProposal);
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () => {
        seen.gets += 1;
        return HttpResponse.json({ ...palmaresProposal, status: "EXTRACTING" });
      }),
      http.post(proposalUrl(PALMARES_DOCUMENT, "extraction"), () => {
        seen.extraction += 1;
        return HttpResponse.json({ ...palmaresProposal, status: "EXTRACTING" });
      }),
    );
    return seen;
  }

  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks every 3 seconds, stops after 2 minutes and offers Tentar de novo", async () => {
    const seen = alwaysReading();
    const { user } = open(PALMARES_DOCUMENT, true);

    expect(await screen.findByText(READING)).toBeInTheDocument();
    const first = seen.gets;
    await advance(9_000);
    expect(seen.gets).toBeGreaterThanOrEqual(first + 3);

    await advance(120_000);
    expect(await screen.findByText(SLOW)).toBeInTheDocument();
    expect(screen.queryByText(READING)).not.toBeInTheDocument();
    const stopped = seen.gets;
    await advance(30_000);
    expect(seen.gets).toBe(stopped);

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText(READING)).toBeInTheDocument();
    expect(seen.extraction).toBe(1);
    await advance(6_000);
    expect(seen.gets).toBeGreaterThan(stopped);
  });

  it("stops asking when the manager leaves the page", async () => {
    const seen = alwaysReading();
    const { router } = open(PALMARES_DOCUMENT, true);

    expect(await screen.findByText(READING)).toBeInTheDocument();
    await act(async () => {
      await router.navigate("/contratos");
    });
    const left = seen.gets;
    await advance(30_000);
    expect(seen.gets).toBe(left);
  });
});
