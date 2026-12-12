import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { addItem } from "../api/add-item";
import { cancelOrder } from "../api/cancel-order";
import { changeItem } from "../api/change-item";
import { createOrder } from "../api/create-order";
import { getOrder } from "../api/get-order";
import { removeItem } from "../api/remove-item";

import {
  API_URL,
  ORDER_ID,
  ORDERS_URL,
  draftWithCabo,
  emptyDraft,
  itemUrl,
  orderUrl,
  orderWith,
  problem,
} from "./order-fixtures";

const client = createApiClient({ baseUrl: API_URL });

// Records the method, URL, and JSON body of the one request the test makes.
function capture(
  method: "get" | "post" | "patch" | "delete",
  url: string,
  response: JsonBodyType,
) {
  const seen: { method?: string; url?: URL; body?: unknown } = {};
  server.use(
    http[method](url, async ({ request }) => {
      seen.method = request.method;
      seen.url = new URL(request.url);
      const text = await request.text();
      seen.body = text ? (JSON.parse(text) as unknown) : undefined;
      return HttpResponse.json(response);
    }),
  );
  return seen;
}

describe("createOrder", () => {
  it("posts only the customer code and returns the draft", async () => {
    const seen = capture("post", ORDERS_URL, emptyDraft);

    await expect(createOrder(client, "C0001")).resolves.toEqual(emptyDraft);
    expect(seen.body).toEqual({ customerCode: "C0001" });
  });

  it("keeps the API problem, with its code, when the API refuses", async () => {
    server.use(
      http.post(ORDERS_URL, () =>
        HttpResponse.json(problem(422, "customer_not_active"), {
          status: 422,
        }),
      ),
    );

    const error: unknown = await createOrder(client, "C0002").catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).body).toMatchObject({
      code: "customer_not_active",
    });
  });
});

describe("getOrder", () => {
  // S3-15: the owner, so the editor can show another seller's order read only.
  it("reads the owner of the order", async () => {
    const seller = {
      id: "4fa07e96-1d4c-4bc2-8a5c-9e6f7a8b9ca5",
      name: "Rui Barros",
    };
    server.use(
      http.get(orderUrl(), () =>
        HttpResponse.json({ ...draftWithCabo, seller }),
      ),
    );

    await expect(getOrder(client, ORDER_ID)).resolves.toMatchObject({ seller });
  });

  it("refuses an owner outside the contract", async () => {
    server.use(
      http.get(orderUrl(), () =>
        HttpResponse.json({ ...draftWithCabo, seller: { id: "x" } }),
      ),
    );

    await expect(getOrder(client, ORDER_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("requests the order by id and returns it", async () => {
    server.use(http.get(orderUrl(), () => HttpResponse.json(draftWithCabo)));

    await expect(getOrder(client, ORDER_ID)).resolves.toEqual(draftWithCabo);
  });

  it("ignores fields later tasks add to the order", async () => {
    server.use(
      http.get(orderUrl(), () =>
        HttpResponse.json({ ...draftWithCabo, sendAttempt: null }),
      ),
    );

    await expect(getOrder(client, ORDER_ID)).resolves.toEqual(draftWithCabo);
  });

  it.each([
    ["a total", { totalCents: 1.5 }],
    ["the available credit", { availableCents: 0.1 }],
  ])("rejects %s that is not whole cents (RN-13)", async (_name, change) => {
    server.use(
      http.get(orderUrl(), () => HttpResponse.json(orderWith(change))),
    );

    await expect(getOrder(client, ORDER_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("rejects an item price that is not whole cents", async () => {
    server.use(
      http.get(orderUrl(), () =>
        HttpResponse.json({
          ...draftWithCabo,
          items: [{ ...draftWithCabo.items[0], unitPriceCents: 289.9 }],
        }),
      ),
    );

    await expect(getOrder(client, ORDER_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("accepts a negative available credit", async () => {
    const order = orderWith({ availableCents: -50_000 });
    server.use(http.get(orderUrl(), () => HttpResponse.json(order)));

    await expect(getOrder(client, ORDER_ID)).resolves.toEqual(order);
  });
});

describe("item changes", () => {
  it("adds a product with the quantity and the version, never a price (RN-04)", async () => {
    const seen = capture("post", `${orderUrl()}/items`, draftWithCabo);

    await expect(
      addItem(client, ORDER_ID, {
        productCode: "P0012",
        quantity: 20,
        expectedVersion: 1,
      }),
    ).resolves.toEqual(draftWithCabo);
    expect(seen.body).toEqual({
      productCode: "P0012",
      quantity: 20,
      expectedVersion: 1,
    });
  });

  it("changes a line's quantity with the version, never a price (RN-04)", async () => {
    const seen = capture("patch", itemUrl("P0012"), draftWithCabo);

    await changeItem(client, ORDER_ID, "P0012", {
      quantity: 25,
      expectedVersion: 2,
    });

    expect(seen.method).toBe("PATCH");
    expect(seen.body).toEqual({ quantity: 25, expectedVersion: 2 });
  });

  it("removes a line with the version in the address", async () => {
    const seen = capture("delete", itemUrl("P0012"), emptyDraft);

    await expect(removeItem(client, ORDER_ID, "P0012", 3)).resolves.toEqual(
      emptyDraft,
    );
    expect(seen.method).toBe("DELETE");
    expect(seen.url?.searchParams.get("expectedVersion")).toBe("3");
    expect(seen.body).toBeUndefined();
  });

  it("encodes the product code in the address", async () => {
    const seen = capture("patch", itemUrl("P%2F12"), draftWithCabo);

    await changeItem(client, ORDER_ID, "P/12", {
      quantity: 1,
      expectedVersion: 2,
    });

    expect(seen.url?.pathname).toBe(`/api/v1/orders/${ORDER_ID}/items/P%2F12`);
  });
});

describe("cancelOrder", () => {
  it("posts the reason and returns the cancelled order", async () => {
    const cancelled = orderWith({ status: "CANCELLED" });
    const seen = capture("post", `${orderUrl()}/cancel`, cancelled);

    await expect(
      cancelOrder(client, ORDER_ID, "Cliente desistiu"),
    ).resolves.toEqual(cancelled);
    expect(seen.body).toEqual({ reason: "Cliente desistiu" });
  });
});
