import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  orderQueryOptions,
  productSearchQueryOptions,
} from "../queries/orders-queries";

import { ORDER_ID } from "./order-fixtures";

function apiError(status: number) {
  return new ApiError("failed", { status, url: "", body: undefined });
}

describe("orderQueryOptions", () => {
  it("keys the order by its id", () => {
    expect(orderQueryOptions({} as ApiClient, ORDER_ID).queryKey).toEqual([
      "orders",
      ORDER_ID,
    ]);
  });

  it("does not retry a 404, which will not change", () => {
    const { retry } = orderQueryOptions({} as ApiClient, ORDER_ID);

    expect(typeof retry).toBe("function");
    if (typeof retry !== "function") return;
    expect(retry(0, apiError(404))).toBe(false);
    expect(retry(0, apiError(500))).toBe(true);
    expect(retry(1, apiError(500))).toBe(false);
  });
});

describe("productSearchQueryOptions", () => {
  it("keys the search by its text and sends that text", async () => {
    const request = vi.fn().mockResolvedValue({ items: [] });
    const options = productSearchQueryOptions(
      { request } as unknown as ApiClient,
      "cabo",
    );

    expect(options.queryKey).toEqual(["products", "search", "cabo"]);
    await options.queryFn?.({ signal: new AbortController().signal } as never);
    expect(request).toHaveBeenCalledWith(
      "api/v1/products",
      expect.objectContaining({ params: { q: "cabo" } }),
    );
  });

  it("does not retry a failed search; the person retries from the screen", () => {
    expect(productSearchQueryOptions({} as ApiClient, "cabo").retry).toBe(
      false,
    );
  });

  it.each([
    ["", false],
    ["c", false],
    [" c ", false],
    ["ca", true],
  ])("runs for %j: %s", (text, enabled) => {
    expect(productSearchQueryOptions({} as ApiClient, text).enabled).toBe(
      enabled,
    );
  });
});
