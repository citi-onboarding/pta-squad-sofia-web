import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getCustomer } from "../api/get-customer";

import {
  API_URL,
  maracatuProfile,
  profileUrl,
  profileWith,
} from "./customer-fixtures";

const client = createApiClient({ baseUrl: API_URL });

describe("getCustomer", () => {
  it("requests the customer by code and returns the profile", async () => {
    server.use(
      http.get(profileUrl("C0001"), () => HttpResponse.json(maracatuProfile)),
    );

    await expect(getCustomer(client, "C0001")).resolves.toEqual(
      maracatuProfile,
    );
  });

  it("ignores fields the screen does not show", async () => {
    server.use(
      http.get(profileUrl("C0001"), () =>
        HttpResponse.json({ ...maracatuProfile, churnRisk: "LOW" }),
      ),
    );

    await expect(getCustomer(client, "C0001")).resolves.toEqual(
      maracatuProfile,
    );
  });

  it("accepts a seller without a name", async () => {
    const profile = profileWith({ seller: { code: "V11", name: null } });
    server.use(http.get(profileUrl("C0001"), () => HttpResponse.json(profile)));

    await expect(getCustomer(client, "C0001")).resolves.toMatchObject({
      seller: { code: "V11", name: null },
    });
  });

  it("rejects money that is not whole cents (RN-13)", async () => {
    server.use(
      http.get(profileUrl("C0001"), () =>
        HttpResponse.json(
          profileWith({ credit: { availableCreditCents: 1.5 } }),
        ),
      ),
    );

    await expect(getCustomer(client, "C0001")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("requires the overdue total, in whole cents", async () => {
    // JSON leaves out a property whose value is undefined.
    for (const body of [
      { ...maracatuProfile, overdueReceivablesCents: undefined },
      profileWith({ overdueReceivablesCents: 1.5 }),
    ]) {
      server.use(http.get(profileUrl("C0001"), () => HttpResponse.json(body)));

      await expect(getCustomer(client, "C0001")).rejects.toBeInstanceOf(
        ApiContractError,
      );
    }
  });

  it("reads the spreadsheet receivables and an unknown export date", async () => {
    const profile = profileWith({
      spreadsheetReceivables: [
        {
          number: 3001,
          installment: "1/1",
          amountCents: 120_000,
          dueOn: "2025-06-30",
          status: "PAGO",
        },
      ],
      spreadsheetExportedOn: null,
    });
    server.use(http.get(profileUrl("C0001"), () => HttpResponse.json(profile)));

    await expect(getCustomer(client, "C0001")).resolves.toEqual(profile);
  });

  it("requires the spreadsheet list", async () => {
    server.use(
      http.get(profileUrl("C0001"), () =>
        HttpResponse.json({
          ...maracatuProfile,
          spreadsheetReceivables: undefined,
        }),
      ),
    );

    await expect(getCustomer(client, "C0001")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("passes a 404 on as an ApiError", async () => {
    server.use(
      http.get(
        profileUrl("C0099"),
        () => new HttpResponse(null, { status: 404 }),
      ),
    );

    await expect(getCustomer(client, "C0099")).rejects.toMatchObject({
      constructor: ApiError,
      status: 404,
    });
  });
});
