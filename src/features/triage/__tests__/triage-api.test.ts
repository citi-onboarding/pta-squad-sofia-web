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
  // The API answers in English with a stable code; the screen shows
  // Portuguese chosen by the code, never the API's detail.
  it.each([
    [
      422,
      "triage_invalid_output",
      "Não conseguimos analisar este documento. Tente de novo.",
    ],
    [
      422,
      "triage_limit_reached",
      "A análise parou no limite antes de terminar. Tente de novo.",
    ],
    [422, "triage_timeout", "A análise demorou demais e parou. Tente de novo."],
    [
      503,
      "triage_unavailable",
      "A triagem automática está indisponível agora.",
    ],
    // The API answers the saved result once the running triage ends.
    [
      409,
      "triage_in_progress",
      "A triagem deste documento ainda está em andamento. Tente de novo em alguns segundos.",
    ],
  ])("offers a new attempt after %i %s", (status, code, message) => {
    expect(
      readTriageFailure(problem(status, { code, detail: "In English." })),
    ).toEqual({ message, canRetry: true });
  });

  it.each([
    [
      422,
      "document_unreadable",
      "Não foi possível ler este arquivo. Envie o documento de novo.",
    ],
    [404, "document_not_found", "Documento não encontrado."],
    [404, "triage_not_found", "Este documento ainda não foi triado."],
    [
      422,
      "customer_not_a_candidate",
      "Escolha um cliente entre as opções da triagem.",
    ],
    [
      422,
      "customer_not_in_portfolio",
      "Este cliente não está na sua carteira.",
    ],
    [
      429,
      "triage_retry_limit",
      "Este documento atingiu o limite de tentativas de hoje. Tente amanhã.",
    ],
  ])("shows %i %s without a new attempt", (status, code, message) => {
    expect(
      readTriageFailure(problem(status, { code, detail: "In English." })),
    ).toEqual({ message, canRetry: false });
  });

  it("never shows the API's detail for an unknown code", () => {
    expect(
      readTriageFailure(
        problem(500, { code: "something_new", detail: "Internal error." }),
      ),
    ).toEqual({
      message: "Não foi possível fazer a triagem agora. Tente de novo.",
      canRetry: true,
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

  it("shows a fixed message for anything else", () => {
    expect(readTriageFailure(new Error("boom"))).toEqual({
      message: "Não foi possível fazer a triagem agora. Tente de novo.",
      canRetry: true,
    });
  });
});
