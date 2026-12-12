import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { listOrderSellers } from "../api/list-order-sellers";

import { API_URL, ORDERS_URL, patricia, rui } from "./my-orders-fixtures";

// S3-15: the sellers the manager and finance can filter by.
const client = createApiClient({ baseUrl: API_URL });

describe("listOrderSellers", () => {
  it("reads the sellers", async () => {
    server.use(
      http.get(`${ORDERS_URL}/sellers`, () =>
        HttpResponse.json({ sellers: [patricia, rui] }),
      ),
    );

    await expect(listOrderSellers(client)).resolves.toEqual([patricia, rui]);
  });

  it("refuses an answer outside the contract", async () => {
    server.use(
      http.get(`${ORDERS_URL}/sellers`, () =>
        HttpResponse.json({ sellers: [{ id: "x", name: "Rui Barros" }] }),
      ),
    );

    await expect(listOrderSellers(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
