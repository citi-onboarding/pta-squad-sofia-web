import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { listMyOrders } from "../api/list-my-orders";

import {
  API_URL,
  ORDERS_URL,
  draftForSurubim,
  orderPage,
  sentToMaracatu,
} from "./my-orders-fixtures";

// Spec: my-orders — "Listing one's own orders" and "Filtering and paging".
const client = createApiClient({ baseUrl: API_URL });

function capture(body: JsonBodyType) {
  const seen: { url?: URL } = {};
  server.use(
    http.get(ORDERS_URL, ({ request }) => {
      seen.url = new URL(request.url);
      return HttpResponse.json(body);
    }),
  );
  return seen;
}

describe("listMyOrders", () => {
  it("asks for page 1 with no filter and returns the page", async () => {
    const body = orderPage([sentToMaracatu, draftForSurubim]);
    const seen = capture(body);

    await expect(listMyOrders(client, { page: 1 })).resolves.toEqual(body);
    expect([...(seen.url?.searchParams ?? [])]).toEqual([["page", "1"]]);
  });

  it("sends the customer text, the status, and the page, and nothing else", async () => {
    const seen = capture(orderPage([], { page: 2, total: 25 }));

    await listMyOrders(client, {
      customer: "maraca",
      status: "DRAFT",
      page: 2,
    });

    expect(Object.fromEntries(seen.url?.searchParams ?? [])).toEqual({
      customer: "maraca",
      status: "DRAFT",
      page: "2",
    });
  });

  it("refuses an answer outside the contract", async () => {
    capture({ items: [{ ...sentToMaracatu, totalCents: "18000" }] });

    await expect(listMyOrders(client, { page: 1 })).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
