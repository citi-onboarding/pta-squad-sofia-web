import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { chooseCustomer, readTriageFailure, startTriage } from "../api/triage";

const API_URL = "http://localhost:3001";
const client = createApiClient({ baseUrl: API_URL });

const result = {
  documentId: "d-1",
  runId: "r-1",
  documentType: "ORDER",
  reason: "Pedido de compra com itens e quantidades.",
  customer: {
    code: "C0042",
    name: "Mercado Boa Vista",
    outsidePortfolio: false,
  },
  candidates: [],
  observations: [],
  steps: [],
  costUsd: 0.001,
};

function problem(status: number, body: object = {}) {
  return new ApiError("failed", {
    status,
    url: API_URL,
    body: { type: "about:blank", title: "x", status, ...body },
  });
}

describe("triage calls", () => {
  it("starts the triage of the document", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/documents/d-1/triage`, () =>
        HttpResponse.json(result),
      ),
    );
    await expect(startTriage(client, "d-1")).resolves.toEqual(result);
  });

  it("sends the chosen customer", async () => {
    let body: unknown;
    server.use(
      http.post(
        `${API_URL}/api/v1/documents/d-1/customer`,
        async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(result);
        },
      ),
    );
    await chooseCustomer(client, "d-1", "C0042");
    expect(body).toEqual({ customerCode: "C0042" });
  });

  it("encodes the document id in the path", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/documents/a%2Fb/triage`, () =>
        HttpResponse.json(result),
      ),
    );
    await expect(startTriage(client, "a/b")).resolves.toEqual(result);
  });
});

describe("triage failures", () => {
  it.each([
    "INVALID_OUTPUT",
    "STEP_LIMIT",
    "COST_LIMIT",
    "TIMEOUT",
    "PROVIDER_ERROR",
  ])("offers a new attempt after %s", (runStatus) => {
    expect(
      readTriageFailure(problem(422, { detail: "Tente de novo.", runStatus })),
    ).toEqual({ message: "Tente de novo.", canRetry: true });
  });

  it("offers a new attempt when the triage is unavailable", () => {
    expect(
      readTriageFailure(problem(503, { detail: "Indisponível agora." })),
    ).toEqual({ message: "Indisponível agora.", canRetry: true });
  });

  it.each([
    [422, "Não foi possível ler este arquivo."],
    [404, "Documento não encontrado."],
    [409, "A triagem já está em andamento."],
  ])("shows %i without a new attempt", (status, detail) => {
    expect(readTriageFailure(problem(status, { detail }))).toEqual({
      message: detail,
      canRetry: false,
    });
  });

  it("shows a fixed message for an answer without a problem body", () => {
    expect(
      readTriageFailure(
        new ApiError("failed", { status: 500, url: API_URL, body: "oops" }),
      ),
    ).toEqual({
      message: "Não foi possível fazer a triagem agora. Tente de novo.",
      canRetry: true,
    });
  });

  it("offers a new attempt for another failure with a message", () => {
    expect(
      readTriageFailure(problem(500, { detail: "Erro interno." })),
    ).toEqual({ message: "Erro interno.", canRetry: true });
  });

  it("shows a fixed message for anything else", () => {
    expect(readTriageFailure(new Error("boom"))).toEqual({
      message: "Não foi possível fazer a triagem agora. Tente de novo.",
      canRetry: true,
    });
  });
});
