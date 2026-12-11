import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getMyOrder } from "../api/get-my-order";
import { myOrderQueryOptions } from "../queries/my-orders-queries";

import {
  API_URL,
  ORDERS_URL,
  PATRICIA_ID,
  SENT_ID,
  sentDetail,
} from "./my-orders-fixtures";

// Spec: my-orders — "Order detail panel".
const client = createApiClient({ baseUrl: API_URL });

describe("getMyOrder", () => {
  it("reads the order with what the ERP did", async () => {
    server.use(
      http.get(`${ORDERS_URL}/${SENT_ID}`, () => HttpResponse.json(sentDetail)),
    );

    await expect(getMyOrder(client, SENT_ID)).resolves.toMatchObject({
      id: SENT_ID,
      erpOrderNumber: 70_412,
      erpTotalDifferenceCents: 1_000,
      history: sentDetail.history,
      receivables: sentDetail.receivables,
      seller: { id: PATRICIA_ID, name: "Patrícia Lima" },
    });
  });

  it("refuses an order without its owner (S3-15)", async () => {
    const ownerless: Partial<typeof sentDetail> = { ...sentDetail };
    delete ownerless.seller;
    server.use(
      http.get(`${ORDERS_URL}/${SENT_ID}`, () => HttpResponse.json(ownerless)),
    );

    await expect(getMyOrder(client, SENT_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("keeps the 404 of another person's order", async () => {
    server.use(
      http.get(`${ORDERS_URL}/${SENT_ID}`, () =>
        HttpResponse.json(
          { status: 404, code: "order_not_found" },
          { status: 404 },
        ),
      ),
    );

    await expect(getMyOrder(client, SENT_ID)).rejects.toMatchObject({
      status: 404,
    });
    await expect(getMyOrder(client, SENT_ID)).rejects.toBeInstanceOf(ApiError);
  });

  it("refuses an answer without the history", async () => {
    const withoutHistory: Partial<typeof sentDetail> = { ...sentDetail };
    delete withoutHistory.history;
    server.use(
      http.get(`${ORDERS_URL}/${SENT_ID}`, () =>
        HttpResponse.json(withoutHistory),
      ),
    );

    await expect(getMyOrder(client, SENT_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("myOrderQueryOptions", () => {
  it("keys the order by its id and does not retry a 404", () => {
    const options = myOrderQueryOptions(client, SENT_ID);
    const retry = options.retry as (count: number, error: Error) => boolean;

    expect(options.queryKey).toEqual(["my-orders", SENT_ID]);
    expect(
      retry(0, new ApiError("Not found", { status: 404, url: "", body: {} })),
    ).toBe(false);
  });
});
