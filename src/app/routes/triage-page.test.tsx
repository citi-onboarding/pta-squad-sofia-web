import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionUser } from "@/features/auth/types/session";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import {
  DOCUMENT_ID,
  metadata,
  problem,
} from "@/features/documents/__tests__/document-fixtures";

import { SessionUserContext } from "../session-user";

import { TriagePage } from "./triage-page";

// Spec: documents — "Triage entry", "Reading and refusal feedback" and
// "Authorized original beside the result area"; triage — the result block in
// the result area (S3-02b). fetch is injected, as in the other page tests.
const API_URL = "http://localhost:3001";
const CHOOSE = "Arraste o documento aqui ou clique para escolher";
const READING = "Lendo o documento…";
const DEFAULT_RESULT = "A leitura do documento aparece aqui";
const TRIAGE_REASON = "Contrato de fornecimento com vigência e aviso prévio.";

function triageResult() {
  return {
    documentId: DOCUMENT_ID,
    runId: "r-1",
    documentType: "CONTRACT",
    reason: TRIAGE_REASON,
    customer: {
      code: "C0042",
      name: "Mercado Boa Vista",
      outsidePortfolio: false,
    },
    candidates: [],
    observations: [],
    steps: [{ tool: "responder", summary: "Respondeu.", refused: false }],
    costUsd: 0.001,
  };
}
const PROTECTION =
  "Os dados do documento ficam protegidos: CNPJ, endereço, CPF e RG são escondidos antes da análise.";

const PATRICIA: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Patrícia",
  email: "patricia@example.com",
  role: "SELLER",
};
const CARLOS: SessionUser = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Carlos",
  email: "carlos@example.com",
  role: "SELLER",
};

const MARINA: SessionUser = {
  id: "00000000-0000-4000-8000-000000000009",
  name: "Marina",
  email: "marina@example.com",
  role: "SALES_MANAGER",
};

// body: what the client gave fetch, before any conversion between realms.
type Handler = (
  request: Request,
  body?: BodyInit | null,
) => Response | Promise<Response>;

const created: Blob[] = [];
beforeEach(() => {
  created.length = 0;
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        created.push(blob);
        return `blob:http://localhost/${created.length}`;
      },
      revokeObjectURL: vi.fn(),
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function original(type = "application/pdf") {
  return new Response(new Uint8Array([1, 2, 3]), {
    headers: { "Content-Type": type },
  });
}

function open({
  address = "/triagem",
  user = PATRICIA,
  quota = () => json({ limit: 30, usedToday: 2 }),
  upload = () => json(metadata(), 201),
  document = () => json(metadata()),
  file = () => original(),
  triage = () => json(triageResult()),
  proposal = () => json({}, 404),
}: {
  address?: string;
  user?: SessionUser;
  quota?: Handler;
  upload?: Handler;
  document?: Handler;
  file?: Handler;
  triage?: Handler;
  proposal?: Handler;
} = {}) {
  const calls = {
    quota: 0,
    upload: 0,
    document: 0,
    file: 0,
    triage: [] as string[],
  };
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const { pathname } = new URL(request.url);
      if (pathname === "/api/v1/documents/quota") {
        calls.quota += 1;
        return quota(request);
      }
      if (pathname === "/api/v1/documents" && request.method === "POST") {
        calls.upload += 1;
        return upload(request, init?.body);
      }
      if (pathname.endsWith("/triage") && request.method === "POST") {
        calls.triage.push(pathname);
        return triage(request);
      }
      if (pathname.startsWith("/api/v1/order-proposals/")) {
        return proposal(request);
      }
      if (pathname.endsWith("/file")) {
        calls.file += 1;
        return file(request);
      }
      calls.document += 1;
      return document(request);
    },
  );
  const apiClient = createApiClient({ baseUrl: API_URL, fetch: fetchMock });
  const queryClient = createQueryClient();
  const router = createMemoryRouter(
    [
      { path: "/triagem", element: <TriagePage apiClient={apiClient} /> },
      { path: "/pedidos/:id", element: <p>Pedido aberto</p> },
    ],
    { initialEntries: [address] },
  );
  const view = render(
    <QueryClientProvider client={queryClient}>
      <SessionUserContext.Provider value={user}>
        <RouterProvider router={router} />
      </SessionUserContext.Provider>
    </QueryClientProvider>,
  );
  return {
    calls,
    router,
    rerenderAs(next: SessionUser) {
      view.rerender(
        <QueryClientProvider client={queryClient}>
          <SessionUserContext.Provider value={next}>
            <RouterProvider router={router} />
          </SessionUserContext.Provider>
        </QueryClientProvider>,
      );
    },
  };
}

function fileInput() {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input missing");
  return input;
}

const pdf = new File(["%PDF-"], "contrato-palmares.pdf", {
  type: "application/pdf",
});

describe("triage entry", () => {
  it("shows the prototype layout with the card's limits and protection line", async () => {
    open();

    expect(
      screen.getByRole("heading", { level: 1, name: "Triagem de documentos" }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Envie o pedido ou o contrato que chegou em PDF ou foto.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: CHOOSE })).toBeVisible();
    expect(
      screen.getByText("PDF, JPG ou PNG · até 10 MB e 10 páginas"),
    ).toBeVisible();
    expect(
      await screen.findByText("Você pode enviar mais 28 hoje"),
    ).toBeVisible();
    expect(screen.getByText(PROTECTION)).toBeVisible();
    expect(screen.queryByText("Enviados recentemente")).toBeNull();
    expect(screen.queryByRole("region", { name: "Resultado" })).toBeNull();
  });

  it("never shows a negative remaining count", async () => {
    open({ quota: () => json({ limit: 30, usedToday: 31 }) });

    expect(
      await screen.findByText("Você pode enviar mais 0 hoje"),
    ).toBeVisible();
  });

  it("hides the remaining line when the quota cannot be read", async () => {
    const { calls } = open({ quota: () => json(problem(500), 500) });

    await waitFor(() => expect(calls.quota).toBeGreaterThan(0));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.queryByText(/Você pode enviar mais/)).toBeNull();
    expect(screen.getByRole("button", { name: CHOOSE })).toBeEnabled();
  });
});

describe("upload", () => {
  it("reads a PDF, shows it beside the triage result and refreshes the quota", async () => {
    let finish!: () => void;
    const answered = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const sent: (FormDataEntryValue | null)[] = [];
    const { calls, router } = open({
      upload: async (_request, body) => {
        sent.push(body instanceof FormData ? body.get("file") : null);
        await answered;
        return json(metadata(), 201);
      },
    });
    const user = userEvent.setup();
    await screen.findByText("Você pode enviar mais 28 hoje");

    await user.upload(fileInput(), pdf);

    expect(await screen.findByText(READING)).toBeVisible();
    expect(screen.getByRole("button", { name: CHOOSE })).toBeDisabled();
    finish();
    const frame = await screen.findByTitle("Prévia de contrato-palmares.pdf");
    expect(frame).toHaveAttribute("src", "blob:http://localhost/1#view=FitH");
    const result = screen.getByRole("region", { name: "Resultado" });
    expect(await within(result).findByText(TRIAGE_REASON)).toBeVisible();
    expect(result).not.toHaveTextContent(DEFAULT_RESULT);
    expect(calls.triage).toEqual([`/api/v1/documents/${DOCUMENT_ID}/triage`]);
    expect(router.state.location.search).toBe(`?documento=${DOCUMENT_ID}`);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ name: "contrato-palmares.pdf" });
    await waitFor(() => expect(calls.quota).toBe(2));
    expect(screen.queryByText(READING)).toBeNull();
  });

  it("shows a photo in an image with alternative text", async () => {
    open({
      upload: () =>
        json(metadata({ originalName: "pedido.jpg", pageCount: 1 }), 201),
      file: () => original("image/jpeg"),
    });
    const user = userEvent.setup();

    await user.upload(
      fileInput(),
      new File(["jpeg"], "pedido.jpg", { type: "image/jpeg" }),
    );

    expect(
      await screen.findByRole("img", { name: "Foto enviada: pedido.jpg" }),
    ).toHaveAttribute("src", "blob:http://localhost/1");
  });

  it("shows the unreadable message with the original beside the result, without a triage", async () => {
    const { calls } = open({
      upload: () => json(metadata({ status: "UNREADABLE" }), 201),
    });
    const user = userEvent.setup();

    await user.upload(fileInput(), pdf);

    expect(
      await screen.findByText("Não foi possível ler este arquivo"),
    ).toBeVisible();
    expect(
      await screen.findByTitle("Prévia de contrato-palmares.pdf"),
    ).toBeVisible();
    expect(screen.getByRole("region", { name: "Resultado" })).toHaveTextContent(
      DEFAULT_RESULT,
    );
    expect(calls.triage).toEqual([]);
  });

  it.each([
    [413, "file_too_large", "O arquivo passa de 10 MB."],
    [415, "unsupported_media_type", "Só aceitamos PDF, JPG ou PNG."],
    [422, "pdf_page_limit_exceeded", "O PDF passa de 10 páginas."],
    [429, "daily_upload_limit", "Você atingiu o limite de envios de hoje."],
  ])(
    "shows %i %s, keeps the address and refreshes the quota",
    async (status, code, message) => {
      const { calls, router } = open({
        upload: () => json(problem(status, code), status),
      });
      const user = userEvent.setup();
      await screen.findByText("Você pode enviar mais 28 hoje");

      await user.upload(fileInput(), pdf);

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Não foi possível enviar o documento");
      expect(alert).toHaveTextContent(message);
      expect(router.state.location.search).toBe("");
      await waitFor(() => expect(calls.quota).toBe(2));
      expect(calls.upload).toBe(1);
    },
  );

  it("sends the same file once more after 3 seconds when reading is briefly unavailable", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { calls } = open({
      upload: () =>
        calls.upload === 1
          ? json(problem(503, "document_reading_unavailable"), 503)
          : json(metadata(), 200),
    });
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });

    await user.upload(fileInput(), pdf);
    await waitFor(() => expect(calls.upload).toBe(1));
    await act(() => vi.advanceTimersByTimeAsync(2_900));
    expect(calls.upload).toBe(1);
    expect(screen.getByText(READING)).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(
      await screen.findByTitle("Prévia de contrato-palmares.pdf"),
    ).toBeVisible();
    expect(calls.upload).toBe(2);
  });

  it("shows the resend message when the second try is also unavailable", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { calls } = open({
      upload: () => json(problem(503, "document_reading_unavailable"), 503),
    });
    const user = userEvent.setup({
      advanceTimers: (ms) => vi.advanceTimersByTime(ms),
    });

    await user.upload(fileInput(), pdf);
    await act(() => vi.advanceTimersByTimeAsync(3_100));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.",
    );
    expect(calls.upload).toBe(2);
  });

  it("does not retry an active read", async () => {
    const { calls } = open({
      upload: () => json(problem(409, "document_reading_in_progress"), 409),
    });
    const user = userEvent.setup();

    await user.upload(fileInput(), pdf);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A leitura deste documento está em andamento ou bloqueada. Tente novamente mais tarde.",
    );
    expect(calls.upload).toBe(1);
  });

  it("shows the no-access state when the API refuses the role", async () => {
    open({ upload: () => json({ status: 403 }, 403) });
    const user = userEvent.setup();

    await user.upload(fileInput(), pdf);

    expect(
      await screen.findByRole("heading", {
        name: "Você não tem acesso a esta página",
      }),
    ).toBeVisible();
  });
});

describe("reload", () => {
  it("rebuilds the view from ?documento=<id> without uploading", async () => {
    const { calls } = open({ address: `/triagem?documento=${DOCUMENT_ID}` });

    expect(
      await screen.findByTitle("Prévia de contrato-palmares.pdf"),
    ).toBeVisible();
    expect(screen.getByText("contrato-palmares.pdf")).toBeVisible();
    expect(
      await within(
        screen.getByRole("region", { name: "Resultado" }),
      ).findByText(TRIAGE_REASON),
    ).toBeVisible();
    expect(calls.upload).toBe(0);
  });

  it("says a missing or foreign document was not found", async () => {
    const { calls } = open({
      address: `/triagem?documento=${DOCUMENT_ID}`,
      document: () => json(problem(404, "document_not_found"), 404),
    });

    expect(await screen.findByText("Documento não encontrado.")).toBeVisible();
    expect(calls.file).toBe(0);
    expect(document.querySelector("iframe")).toBeNull();
  });

  it("asks to try again when the original cannot be opened", async () => {
    open({
      address: `/triagem?documento=${DOCUMENT_ID}`,
      file: () => json(problem(500), 500),
    });

    // The file request is retried once before the failure is shown.
    expect(
      await screen.findByText(
        "Não foi possível abrir o documento. Tente de novo.",
        undefined,
        { timeout: 5_000 },
      ),
    ).toBeVisible();
  });

  it("never shows the previous session's document to the next person", async () => {
    const view = open({
      address: `/triagem?documento=${DOCUMENT_ID}`,
      // The API answers Carlos with the uniform 404 for Patrícia's document.
      document: () =>
        view.calls.document > 1
          ? json(problem(404, "document_not_found"), 404)
          : json(metadata()),
    });
    await screen.findByTitle("Prévia de contrato-palmares.pdf");

    view.rerenderAs(CARLOS);

    expect(await screen.findByText("Documento não encontrado.")).toBeVisible();
    expect(screen.queryByTitle("Prévia de contrato-palmares.pdf")).toBeNull();
  });

  describe("order review on /triagem", () => {
    const readyProposal = {
      documentId: DOCUMENT_ID,
      status: "READY",
      document: {
        originalName: "pedido.pdf",
        uploadedAt: "2026-12-09T10:00:00.000Z",
        uploadedBy: { name: "Patrícia", role: "SELLER" },
      },
      customer: {
        code: "C0042",
        name: "Mercado Boa Vista",
        status: "ATIVO",
        outsidePortfolio: false,
      },
      lines: [
        {
          sourceLines: [0],
          texts: ["50 interruptor simples"],
          excerpts: ["50 interruptor simples"],
          product: {
            code: "P00049",
            description: "Interruptor simples 10A",
            unit: "UN",
            priceCents: 850,
            active: true,
          },
          quantity: 50,
          unit: "UN",
          review: null,
          sumToConfirm: false,
          alerts: [],
        },
      ],
      alerts: [],
      observations: [],
      totalCents: 42_500,
      orderId: null,
    };

    it("shows the proposed order of an order and opens the created draft", async () => {
      const user = userEvent.setup();
      const { router } = open({
        address: `/triagem?documento=${DOCUMENT_ID}`,
        triage: () => json({ ...triageResult(), documentType: "ORDER" }),
        proposal: (request) =>
          request.method === "POST"
            ? json({ ...readyProposal, status: "CONFIRMED", orderId: "o-1" })
            : json(readyProposal),
      });

      expect(
        await screen.findByText("No documento: 50 interruptor simples"),
      ).toBeVisible();
      await user.click(
        screen.getByRole("button", { name: "Criar rascunho e abrir o pedido" }),
      );

      expect(await screen.findByText("Pedido aberto")).toBeVisible();
      expect(router.state.location.pathname).toBe("/pedidos/o-1");
    });

    it("does not read an order proposal for a contract", async () => {
      let proposalReads = 0;
      open({
        address: `/triagem?documento=${DOCUMENT_ID}`,
        proposal: () => {
          proposalReads += 1;
          return json(readyProposal);
        },
      });

      expect(await screen.findByText(TRIAGE_REASON)).toBeVisible();
      expect(proposalReads).toBe(0);
    });
  });
});

// Spec: contracts — "Triage notice on a contract" (A11, B8).
describe("contract notice in the triage result", () => {
  const FORWARDED = "Encaminhado à gerente";
  const REVIEW = "Conferir contrato";

  async function resultBlock() {
    const block = await screen.findByRole("region", {
      name: "Resultado da triagem",
    });
    await within(block).findByText(TRIAGE_REASON, { exact: false });
    return block;
  }

  it("tells the seller the contract went to the sales manager", async () => {
    open({ address: `/triagem?documento=${DOCUMENT_ID}`, user: PATRICIA });

    const block = await resultBlock();
    expect(await within(block).findByText(FORWARDED)).toBeVisible();
    expect(within(block).queryByRole("link", { name: REVIEW })).toBeNull();
  });

  it("offers the sales manager Conferir contrato for the document", async () => {
    open({ address: `/triagem?documento=${DOCUMENT_ID}`, user: MARINA });

    const block = await resultBlock();
    expect(
      await within(block).findByRole("link", { name: REVIEW }),
    ).toHaveAttribute("href", `/contratos/conferir/${DOCUMENT_ID}`);
    expect(within(block).queryByText(FORWARDED)).toBeNull();
  });

  it.each([
    ["seller", PATRICIA],
    ["sales manager", MARINA],
  ])("shows no contract notice to the %s for an order", async (_who, user) => {
    open({
      address: `/triagem?documento=${DOCUMENT_ID}`,
      user,
      triage: () => json({ ...triageResult(), documentType: "ORDER" }),
    });

    const block = await resultBlock();
    expect(within(block).queryByText(FORWARDED)).toBeNull();
    expect(within(block).queryByRole("link", { name: REVIEW })).toBeNull();
  });
});
