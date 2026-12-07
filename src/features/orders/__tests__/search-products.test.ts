import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { searchProducts } from "../api/search-products";

import { API_URL, PRODUCTS_URL, cabo, disjuntor } from "./order-fixtures";

const client = createApiClient({ baseUrl: API_URL });

describe("searchProducts", () => {
  it("sends the text as q and returns the products", async () => {
    let q: string | null = null;
    server.use(
      http.get(PRODUCTS_URL, ({ request }) => {
        q = new URL(request.url).searchParams.get("q");
        return HttpResponse.json({ items: [cabo, disjuntor] });
      }),
    );

    await expect(searchProducts(client, "cabo")).resolves.toEqual([
      cabo,
      disjuntor,
    ]);
    expect(q).toBe("cabo");
  });

  it("rejects a price that is not whole cents (RN-13)", async () => {
    server.use(
      http.get(PRODUCTS_URL, () =>
        HttpResponse.json({ items: [{ ...cabo, listPriceCents: 289.9 }] }),
      ),
    );

    await expect(searchProducts(client, "cabo")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
