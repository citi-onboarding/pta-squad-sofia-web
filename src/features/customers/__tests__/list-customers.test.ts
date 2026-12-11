import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { listCustomers } from "../api/list-customers";
import { customerListQueryOptions } from "../queries/customers-queries";

import { API_URL, SEARCH_URL, maracatuSummary } from "./customer-fixtures";

const client = createApiClient({ baseUrl: API_URL });

describe("listCustomers", () => {
  it("asks without q and returns the customers with the total", async () => {
    let requested: URL | undefined;
    server.use(
      http.get(SEARCH_URL, ({ request }) => {
        requested = new URL(request.url);
        return HttpResponse.json({ items: [maracatuSummary], total: 28 });
      }),
    );

    await expect(listCustomers(client)).resolves.toEqual({
      items: [maracatuSummary],
      total: 28,
    });
    expect(requested?.pathname).toBe("/api/v1/customers");
    expect(requested?.searchParams.has("q")).toBe(false);
  });

  it("rejects an answer without total", async () => {
    server.use(
      http.get(SEARCH_URL, () =>
        HttpResponse.json({ items: [maracatuSummary] }),
      ),
    );

    await expect(listCustomers(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("rejects a customer without the fields the list shows", async () => {
    server.use(
      http.get(SEARCH_URL, () =>
        HttpResponse.json({
          items: [{ ...maracatuSummary, legalName: undefined }],
          total: 1,
        }),
      ),
    );

    await expect(listCustomers(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("passes an unavailable API on as an ApiError", async () => {
    server.use(
      http.get(SEARCH_URL, () => new HttpResponse(null, { status: 503 })),
    );

    await expect(listCustomers(client)).rejects.toMatchObject({
      constructor: ApiError,
      status: 503,
    });
  });
});

describe("customerListQueryOptions", () => {
  it("has its own stable key, apart from every search", async () => {
    const request = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const options = customerListQueryOptions({
      request,
    } as unknown as ApiClient);

    expect(options.queryKey).toEqual(["customers", "list"]);
    await options.queryFn?.({ signal: new AbortController().signal } as never);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("does not retry silently; the person retries from the screen", () => {
    expect(customerListQueryOptions({} as ApiClient).retry).toBe(false);
  });
});
