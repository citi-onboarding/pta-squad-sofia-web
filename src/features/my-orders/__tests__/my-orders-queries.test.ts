import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";

import { myOrdersQueryOptions } from "../queries/my-orders-queries";

import { API_URL } from "./my-orders-fixtures";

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
});
