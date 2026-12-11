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
  RUI_ID,
  draftForSurubim,
  draftOfRui,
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

  // S3-15: the manager's and finance's view of every seller.
  it("sends the view, the seller, and the period of the all-sellers view", async () => {
    const seen = capture(orderPage([]));

    await listMyOrders(client, {
      scope: "all",
      sellerId: RUI_ID,
      from: "2026-12-01",
      to: "2026-12-10",
      status: "DRAFT",
      page: 1,
    });

    expect(Object.fromEntries(seen.url?.searchParams ?? [])).toEqual({
      scope: "all",
      sellerId: RUI_ID,
      from: "2026-12-01",
      to: "2026-12-10",
      status: "DRAFT",
      page: "1",
    });
  });

  it("asks for scope=mine in the own view, without the seller or the period", async () => {
    const seen = capture(orderPage([]));

    await listMyOrders(client, {
      scope: "mine",
      sellerId: RUI_ID,
      from: "2026-12-01",
      to: "2026-12-10",
      page: 1,
    });

    expect(Object.fromEntries(seen.url?.searchParams ?? [])).toEqual({
      scope: "mine",
      page: "1",
    });
  });

  it("adds no owner of its own: with no filter the all view sends only the view", async () => {
    const seen = capture(orderPage([]));

    await listMyOrders(client, { scope: "all", page: 1 });

    expect(Object.fromEntries(seen.url?.searchParams ?? [])).toEqual({
      scope: "all",
      page: "1",
    });
  });

  it("returns the owner of each order", async () => {
    capture(orderPage([draftOfRui]));

    await expect(listMyOrders(client, { page: 1 })).resolves.toMatchObject({
      items: [{ seller: { id: RUI_ID, name: "Rui Barros" } }],
    });
  });

  it("refuses an order without its owner", async () => {
    const ownerless: Partial<typeof draftOfRui> = { ...draftOfRui };
    delete ownerless.seller;
    capture(orderPage([ownerless]));

    await expect(listMyOrders(client, { page: 1 })).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("refuses an answer outside the contract", async () => {
    capture({ items: [{ ...sentToMaracatu, totalCents: "18000" }] });

    await expect(listMyOrders(client, { page: 1 })).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
