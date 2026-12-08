import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { approveOrder } from "../api/approve-order";
import { cancelBlockedOrder } from "../api/cancel-blocked-order";
import { forwardOrder } from "../api/forward-order";
import { getApprovalQueue } from "../api/get-approval-queue";
import { refuseOrder } from "../api/refuse-order";
import { orderApprovalSchema } from "../types/finance-approval";
import {
  API_URL,
  ORDER_ID,
  problem,
  queueEntry,
  sendResult,
} from "./approval-fixtures";

const client = createApiClient({ baseUrl: API_URL });

function capture(method: "get" | "post", path: string, body: object) {
  const seen: { url?: string; body?: unknown; hasBody?: boolean } = {};
  server.use(
    http[method](`${API_URL}${path}`, async ({ request }) => {
      seen.url = request.url;
      const text = await request.text();
      seen.hasBody = text !== "";
      seen.body = text ? (JSON.parse(text) as unknown) : undefined;
      return HttpResponse.json(body);
    }),
  );
  return seen;
}

describe("finance approval calls", () => {
  it("forwards with the justification", async () => {
    const seen = capture("post", `/api/v1/orders/${ORDER_ID}/forward`, {
      orderId: ORDER_ID,
      status: "AWAITING_FINANCE",
    });

    const answer = await forwardOrder(client, ORDER_ID, "Cliente pagou hoje");

    expect(seen.body).toEqual({ justification: "Cliente pagou hoje" });
    expect(answer.status).toBe("AWAITING_FINANCE");
  });

  it("reads the queue as a plain list", async () => {
    capture("get", "/api/v1/approvals", [queueEntry()]);

    const items = await getApprovalQueue(client);

    expect(items).toHaveLength(1);
    expect(items[0]?.excessCents).toBe(150_000);
    expect(items[0]?.returnReason).toBeNull();
  });

  it("approves with no body, so no amount ever leaves the web", async () => {
    const seen = capture(
      "post",
      `/api/v1/approvals/${ORDER_ID}/approve`,
      sendResult(),
    );

    const answer = await approveOrder(client, ORDER_ID);

    expect(seen.hasBody).toBe(false);
    expect(answer.status).toBe("SENT_TO_ERP");
    expect(answer.erpOrderNumber).toBe(70415);
  });

  it("reads a send that returned the order to the queue", async () => {
    capture(
      "post",
      `/api/v1/approvals/${ORDER_ID}/approve`,
      sendResult({
        status: "AWAITING_FINANCE",
        erpOrderNumber: null,
        erpTotalCents: null,
        reason: "Aprovação vencida",
      }),
    );

    const answer = await approveOrder(client, ORDER_ID);

    expect(answer.status).toBe("AWAITING_FINANCE");
    expect(answer.reason).toBe("Aprovação vencida");
  });

  it("refuses and cancels with the reason", async () => {
    const refused = capture("post", `/api/v1/approvals/${ORDER_ID}/refuse`, {
      orderId: ORDER_ID,
      status: "REFUSED",
    });
    await refuseOrder(client, ORDER_ID, "Cliente com títulos vencidos");
    expect(refused.body).toEqual({ reason: "Cliente com títulos vencidos" });

    const cancelled = capture(
      "post",
      `/api/v1/orders/${ORDER_ID}/cancel-blocked`,
      { orderId: ORDER_ID, status: "CANCELLED" },
    );
    await cancelBlockedOrder(client, ORDER_ID, "Cliente desistiu da compra");
    expect(cancelled.body).toEqual({ reason: "Cliente desistiu da compra" });
  });

  it("passes the API error on", async () => {
    server.use(
      http.post(`${API_URL}/api/v1/approvals/${ORDER_ID}/approve`, () =>
        HttpResponse.json(problem(409), { status: 409 }),
      ),
    );

    await expect(approveOrder(client, ORDER_ID)).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it("reads the approval of an order, pending or decided", () => {
    expect(
      orderApprovalSchema.parse({
        decision: null,
        validUntil: null,
        decisionDueAt: "2025-12-10T02:59:59.000Z",
        decisionReason: null,
      })?.decision,
    ).toBeNull();
    expect(orderApprovalSchema.parse(null)).toBeNull();
  });
});
