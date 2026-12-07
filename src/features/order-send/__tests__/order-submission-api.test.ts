import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  editOrder,
  readSendFailure,
  retryOrder,
  submitOrder,
} from "../api/order-submission";

const API_URL = "http://localhost:3001";
const client = createApiClient({ baseUrl: API_URL });

const sent = {
  orderId: "o-1",
  status: "SENT_TO_ERP",
  erpOrderNumber: 70412,
  erpTotalCents: 1_800_000,
  credit: null,
  reason: null,
  message: null,
};

function problem(status: number, body: object) {
  return new ApiError("failed", { status, url: API_URL, body });
}

describe("order submission calls", () => {
  it("submits with the version the seller saw", async () => {
    let body: unknown;
    server.use(
      http.post(`${API_URL}/api/v1/orders/o-1/submit`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(sent);
      }),
    );

    await expect(submitOrder(client, "o-1", 4)).resolves.toEqual(sent);
    expect(body).toEqual({ expectedVersion: 4 });
  });

  it("calls retry and edit on their own paths", async () => {
    const paths: string[] = [];
    server.use(
      http.post(`${API_URL}/api/v1/orders/:id/:action`, ({ request }) => {
        paths.push(new URL(request.url).pathname);
        return HttpResponse.json(sent);
      }),
    );

    await retryOrder(client, "o-1");
    await editOrder(client, "o-1");

    expect(paths).toEqual([
      "/api/v1/orders/o-1/retry",
      "/api/v1/orders/o-1/edit",
    ]);
  });

  it("rejects an answer that breaks the contract", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/orders/o-1/submit`, () =>
        HttpResponse.json({ status: "SENT_TO_ERP" }),
      ),
    );

    await expect(submitOrder(client, "o-1", 1)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("readSendFailure", () => {
  it("reads a price change", () => {
    const change = {
      code: "PRICE_CHANGED",
      contentVersion: 5,
      totalCents: 1_820_000,
      items: [
        {
          productCode: "P0012",
          oldUnitPriceCents: 28_990,
          newUnitPriceCents: 29_990,
        },
      ],
    };

    expect(readSendFailure(problem(409, change))).toEqual({
      kind: "price-changed",
      change,
    });
  });

  it.each([
    [
      422,
      "customer-blocked",
      "Cliente BLOQUEADO no ERP. O envio está bloqueado.",
    ],
    [503, "erp-not-checked", "Nada foi enviado."],
  ])("reads a %i with its message", (status, kind, detail) => {
    expect(readSendFailure(problem(status, { detail }))).toEqual({
      kind,
      message: detail,
    });
  });

  it("reads an old version as a changed order", () => {
    expect(
      readSendFailure(problem(409, { detail: "O pedido mudou; recarregue." })),
    ).toMatchObject({ kind: "order-changed" });
  });

  it("falls back for a 503 without a detail and for anything else", () => {
    expect(readSendFailure(problem(503, {}))).toMatchObject({
      kind: "erp-not-checked",
    });
    expect(readSendFailure(problem(500, {}))).toMatchObject({
      kind: "unexpected",
    });
    expect(readSendFailure(new TypeError("offline"))).toMatchObject({
      kind: "unexpected",
    });
  });
});
