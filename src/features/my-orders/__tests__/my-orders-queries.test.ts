import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";

import {
  myOrdersQueryOptions,
  orderSellersQueryOptions,
} from "../queries/my-orders-queries";

import { API_URL, RUI_ID } from "./my-orders-fixtures";

// Spec: my-orders — "Filtros": the list never shows rows of another filter.
const client = createApiClient({ baseUrl: API_URL });

describe("myOrdersQueryOptions", () => {
  it("keys the list by every filter and the page", () => {
    expect(
      myOrdersQueryOptions(client, {
        customer: "maraca",
        status: "DRAFT",
        page: 2,
      }).queryKey,
    ).toEqual([
      "my-orders",
      "list",
      { customer: "maraca", status: "DRAFT", page: 2 },
    ]);
  });

  it.each([
    [{ customer: "surubim", status: "DRAFT", page: 2 }],
    [{ customer: "maraca", status: "INVOICED", page: 2 }],
    [{ customer: "maraca", status: "DRAFT", page: 3 }],
    [{ status: "DRAFT", page: 2 }],
  ])("gives a different key when one input changes: %j", (other) => {
    const base = myOrdersQueryOptions(client, {
      customer: "maraca",
      status: "DRAFT",
      page: 2,
    }).queryKey;

    expect(myOrdersQueryOptions(client, other).queryKey).not.toEqual(base);
  });

  // S3-15: the view, the seller, and the period change the answer.
  it("keys the all-sellers view by the view, the seller, and the period", () => {
    expect(
      myOrdersQueryOptions(client, {
        scope: "all",
        sellerId: RUI_ID,
        from: "2026-12-01",
        to: "2026-12-10",
        page: 1,
      }).queryKey,
    ).toEqual([
      "my-orders",
      "list",
      {
        scope: "all",
        sellerId: RUI_ID,
        from: "2026-12-01",
        to: "2026-12-10",
        page: 1,
      },
    ]);
  });

  it.each([
    [{ scope: "mine" as const, page: 1 }],
    [{ scope: "all" as const, sellerId: RUI_ID, page: 1 }],
    [{ scope: "all" as const, from: "2026-12-01", page: 1 }],
    [{ scope: "all" as const, to: "2026-12-10", page: 1 }],
  ])("gives each view and filter its own key: %j", (other) => {
    const base = myOrdersQueryOptions(client, {
      scope: "all",
      page: 1,
    }).queryKey;

    expect(myOrdersQueryOptions(client, other).queryKey).not.toEqual(base);
  });

  it("keys the sellers list apart from the orders", () => {
    expect(orderSellersQueryOptions(client).queryKey).toEqual([
      "my-orders",
      "sellers",
    ]);
  });
});
