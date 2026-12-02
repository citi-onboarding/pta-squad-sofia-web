import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  customerQueryOptions,
  customerSearchQueryOptions,
} from "../queries/customers-queries";

function apiError(status: number) {
  return new ApiError("failed", { status, url: "", body: undefined });
}

describe("customerSearchQueryOptions", () => {
  it("keys the search by its text and sends that text", async () => {
    const request = vi.fn().mockResolvedValue({ items: [] });
    const options = customerSearchQueryOptions(
      { request } as unknown as ApiClient,
      "mara",
    );

    expect(options.queryKey).toEqual(["customers", "search", "mara"]);
    await options.queryFn?.({ signal: new AbortController().signal } as never);
    expect(request).toHaveBeenCalledWith(
      "api/v1/customers",
      expect.objectContaining({ params: { q: "mara" } }),
    );
  });

  it("does not retry a failed search; the person retries from the screen", () => {
    expect(customerSearchQueryOptions({} as ApiClient, "mara").retry).toBe(
      false,
    );
  });

  it.each([
    ["", false],
    ["m", false],
    [" m ", false],
    ["ma", true],
  ])("runs for %j: %s", (text, enabled) => {
    const options = customerSearchQueryOptions({} as ApiClient, text);

    expect(options.enabled).toBe(enabled);
  });
});

describe("customerQueryOptions", () => {
  it("keys the profile by the customer code", () => {
    expect(customerQueryOptions({} as ApiClient, "C0001").queryKey).toEqual([
      "customers",
      "C0001",
    ]);
  });

  it("does not retry a 404, which will not change", () => {
    const { retry } = customerQueryOptions({} as ApiClient, "C0001");

    expect(typeof retry).toBe("function");
    const shouldRetry = retry as (count: number, error: Error) => boolean;
    expect(shouldRetry(0, apiError(404))).toBe(false);
    expect(shouldRetry(0, apiError(503))).toBe(true);
    expect(shouldRetry(1, apiError(503))).toBe(false);
  });
});
