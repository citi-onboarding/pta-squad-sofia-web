import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  confirmOrderProposal,
  extractOrderAgain,
  getOrderProposal,
  ORDER_UNEXPECTED,
  readOrderFailure,
} from "../api/order-proposal";

import {
  API_URL,
  confirmUrl,
  extractionUrl,
  proposal,
  proposalUrl,
} from "./order-proposal-fixtures";

const client = createApiClient({ baseUrl: API_URL });

function problem(status: number, code: string) {
  return new ApiError("failed", {
    status,
    url: API_URL,
    body: { type: "about:blank", title: "x", status, code },
  });
}

describe("order proposal calls", () => {
  it("reads the proposal of the document", async () => {
    server.use(http.get(proposalUrl, () => HttpResponse.json(proposal())));
    await expect(getOrderProposal(client, "d-1")).resolves.toEqual(proposal());
  });

  it("asks the API to read the order again", async () => {
    let called = false;
    server.use(
      http.post(extractionUrl, () => {
        called = true;
        return HttpResponse.json(proposal({ status: "EXTRACTING", lines: [] }));
      }),
    );
    await extractOrderAgain(client, "d-1");
    expect(called).toBe(true);
  });

  it("sends one decision per line and returns the confirmed proposal", async () => {
    let body: unknown;
    server.use(
      http.post(confirmUrl, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          proposal({ status: "CONFIRMED", orderId: "o-1" }),
        );
      }),
    );
    const decisions = [
      { action: "keep" as const },
      { action: "set" as const, productCode: "P00003", quantity: 2 },
    ];

    const confirmed = await confirmOrderProposal(client, "d-1", decisions);

    expect(body).toEqual({ lines: decisions });
    expect(confirmed.orderId).toBe("o-1");
  });

  it("refuses an answer outside the agreed shape", async () => {
    server.use(
      http.get(proposalUrl, () =>
        HttpResponse.json({ ...proposal(), totalCents: "425,00" }),
      ),
    );
    const failure = await getOrderProposal(client, "d-1").catch(
      (error: unknown) => error,
    );
    expect(readOrderFailure(failure)).toBe(ORDER_UNEXPECTED);
  });

  it.each([
    [
      "line_needs_review",
      "Revise as linhas marcadas antes de criar o rascunho.",
    ],
    [
      "customer_not_active",
      "O cliente está bloqueado ou inativo e não pode comprar.",
    ],
    ["product_unavailable", "Um produto ficou indisponível. Revise as linhas."],
    [
      "proposal_not_ready",
      "Esta proposta já foi usada ou ainda está sendo lida.",
    ],
    ["order_not_in_portfolio", "Este cliente não é da sua carteira."],
    [
      "extraction_retry_limit",
      "Este documento atingiu o limite de tentativas de hoje. Tente amanhã.",
    ],
  ])("shows the Portuguese text of %s", (code, message) => {
    expect(readOrderFailure(problem(422, code))).toBe(message);
  });

  it("shows a fixed text for an unknown code, never the API's detail", () => {
    expect(readOrderFailure(problem(500, "boom"))).toBe(ORDER_UNEXPECTED);
    expect(readOrderFailure(new Error("Network down"))).toBe(ORDER_UNEXPECTED);
  });
});
