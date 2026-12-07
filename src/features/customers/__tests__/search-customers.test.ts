import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { searchCustomers } from "../api/search-customers";

import { API_URL, SEARCH_URL, maracatuSummary } from "./customer-fixtures";

const client = createApiClient({ baseUrl: API_URL });

describe("searchCustomers", () => {
  it("sends the text as q and returns the customers", async () => {
    let requested: URL | undefined;
    server.use(
      http.get(SEARCH_URL, ({ request }) => {
        requested = new URL(request.url);
        return HttpResponse.json({ items: [maracatuSummary] });
      }),
    );

    await expect(searchCustomers(client, "maracat")).resolves.toEqual([
      maracatuSummary,
    ]);
    expect(requested?.pathname).toBe("/api/v1/customers");
    expect(requested?.searchParams.get("q")).toBe("maracat");
  });

  it("rejects a customer without the fields the screen shows", async () => {
    server.use(
      http.get(SEARCH_URL, () =>
        HttpResponse.json({ items: [{ ...maracatuSummary, code: undefined }] }),
      ),
    );

    await expect(searchCustomers(client, "maracat")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("passes an unavailable API on as an ApiError", async () => {
    server.use(
      http.get(SEARCH_URL, () => new HttpResponse(null, { status: 503 })),
    );

    await expect(searchCustomers(client, "maracat")).rejects.toMatchObject({
      constructor: ApiError,
      status: 503,
    });
  });
});
