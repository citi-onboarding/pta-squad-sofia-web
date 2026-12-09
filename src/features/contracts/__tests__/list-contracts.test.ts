import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { listContracts } from "../api/list-contracts";

import {
  API_URL,
  CONTRACTS_URL,
  contractList,
  sixContracts,
  surubim,
} from "./contracts-fixtures";

// Spec: contracts — "Contracts list" and "List states" (answer outside the
// contract).
const client = createApiClient({ baseUrl: API_URL });

function capture(body: JsonBodyType) {
  const seen: { url?: URL } = {};
  server.use(
    http.get(CONTRACTS_URL, ({ request }) => {
      seen.url = new URL(request.url);
      return HttpResponse.json(body);
    }),
  );
  return seen;
}

describe("listContracts", () => {
  it("asks GET /api/v1/contracts with no parameter and returns the items in the API order", async () => {
    const seen = capture(contractList(sixContracts));

    await expect(listContracts(client)).resolves.toEqual(sixContracts);
    expect(seen.url?.pathname).toBe("/api/v1/contracts");
    expect([...(seen.url?.searchParams ?? [])]).toEqual([]);
  });

  it("keeps a situation code the portal does not know", async () => {
    const unknown = {
      ...surubim,
      situation: { code: "UNDER_REVIEW", label: "Em análise" },
    };
    capture(contractList([unknown]));

    await expect(listContracts(client)).resolves.toEqual([unknown]);
  });

  it("accepts a contract without a customer name, an amendment without a date, and empty terms", async () => {
    const sparse = {
      ...surubim,
      customerName: null,
      amendments: [{ number: 1, signedAt: null }],
      paymentTerms: null,
      minMonthlyVolumeCents: null,
    };
    capture(contractList([sparse]));

    await expect(listContracts(client)).resolves.toEqual([sparse]);
  });

  it.each([
    [
      "a deadline that is not a calendar date",
      { noticeDeadline: "30/12/2026" },
    ],
    ["an end with a time", { endDate: "2027-02-28T00:00:00Z" }],
    ["notice days as text", { noticeDays: "60" }],
    ["an amendment without a number", { amendments: [{ signedAt: null }] }],
    ["a situation without a label", { situation: { code: "ON_TRACK" } }],
  ])("refuses an answer with %s", async (_name, change) => {
    capture(contractList([{ ...surubim, ...change }]));

    await expect(listContracts(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("refuses an answer without items", async () => {
    capture(sixContracts);

    await expect(listContracts(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
