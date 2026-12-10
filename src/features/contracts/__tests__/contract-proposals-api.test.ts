import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  discardProposal,
  extractAgain,
  getProposal,
  listProposals,
  saveProposal,
} from "../api/contract-proposals";

import { API_URL } from "./contracts-fixtures";
import {
  PALMARES_DOCUMENT,
  PROPOSALS_URL,
  palmaresProposal,
  palmaresQueueItem,
  problem,
  proposalUrl,
  queue,
  surubimProposal,
  surubimQueueItem,
} from "./proposal-fixtures";

// Spec: contracts — the routes of API S3-06, validated at the boundary.
const client = createApiClient({ baseUrl: API_URL });

describe("contract proposal endpoints", () => {
  it("lists the queue from GET /api/v1/contract-proposals", async () => {
    server.use(
      http.get(PROPOSALS_URL, () =>
        HttpResponse.json(queue([palmaresQueueItem, surubimQueueItem])),
      ),
    );

    await expect(listProposals(client)).resolves.toEqual([
      palmaresQueueItem,
      surubimQueueItem,
    ]);
  });

  it("reads one proposal, with an amendment and its flags", async () => {
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () =>
        HttpResponse.json(surubimProposal),
      ),
    );

    await expect(getProposal(client, PALMARES_DOCUMENT)).resolves.toEqual(
      surubimProposal,
    );
  });

  it("refuses a proposal answer outside the contract", async () => {
    server.use(
      http.get(proposalUrl(PALMARES_DOCUMENT), () =>
        HttpResponse.json({ ...palmaresProposal, status: "LOST" }),
      ),
    );

    await expect(getProposal(client, PALMARES_DOCUMENT)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("encodes the document id in the path", async () => {
    let path = "";
    server.use(
      http.get(`${PROPOSALS_URL}/:id`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(palmaresProposal);
      }),
    );

    await getProposal(client, "a/b");
    expect(path).toBe("/api/v1/contract-proposals/a%2Fb");
  });

  it("saves with POST .../save and the items body, and returns the proposal", async () => {
    let body: unknown;
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "save"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...palmaresProposal, status: "SAVED" });
      }),
    );
    const items = [
      {
        kind: "CONTRACT" as const,
        number: "CF-2026-005",
        startDate: "2026-03-01",
        noticeDays: 90,
        autoRenewal: true,
      },
    ];

    await expect(
      saveProposal(client, PALMARES_DOCUMENT, items),
    ).resolves.toMatchObject({ status: "SAVED" });
    expect(body).toEqual({ items });
  });

  it("discards with POST .../discard and no body", async () => {
    let seen: string | null = "unset";
    server.use(
      http.post(
        proposalUrl(PALMARES_DOCUMENT, "discard"),
        async ({ request }) => {
          seen = await request.text();
          return HttpResponse.json({
            ...palmaresProposal,
            status: "DISCARDED",
          });
        },
      ),
    );

    await expect(
      discardProposal(client, PALMARES_DOCUMENT),
    ).resolves.toMatchObject({ status: "DISCARDED" });
    expect(seen).toBe("");
  });

  it("reads again with POST .../extraction", async () => {
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "extraction"), () =>
        HttpResponse.json({ ...palmaresProposal, status: "EXTRACTING" }),
      ),
    );

    await expect(
      extractAgain(client, PALMARES_DOCUMENT),
    ).resolves.toMatchObject({ status: "EXTRACTING" });
  });

  it("keeps the Problem Details body of a refused save", async () => {
    server.use(
      http.post(proposalUrl(PALMARES_DOCUMENT, "save"), () =>
        HttpResponse.json(problem(409, "contract_duplicate"), { status: 409 }),
      ),
    );

    const error = await saveProposal(client, PALMARES_DOCUMENT, []).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).body).toMatchObject({
      code: "contract_duplicate",
    });
  });
});
