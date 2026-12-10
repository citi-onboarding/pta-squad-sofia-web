import type { Page, Route } from "@playwright/test";

import {
  palmaresProposal,
  palmaresQueueItem,
  surubimProposal,
  surubimQueueItem,
} from "../../src/features/contracts/__tests__/proposal-fixtures";
import {
  proposalDetailSchema,
  proposalQueueSchema,
} from "../../src/features/contracts/types/contract-proposal";

import { syntheticPdf } from "./simulated-documents";

// The S3-06 routes of the API (add-contract-proposal): the queue, one
// proposal, save, discard and read again, all for the sales manager only, and
// the document file the review shows. The portal's own schemas check every
// answer. Register it after simulateApi, which fails any call left unanswered.
export const ENGLISH_DETAIL = "An English detail the screen must never show.";

export type Refusal = { status: number; code?: string; extra?: object };

type Proposal = typeof palmaresProposal | typeof surubimProposal;

export class SimulatedContractProposals {
  queue: unknown[] = [palmaresQueueItem, surubimQueueItem];
  proposals = new Map<string, Proposal>([
    [palmaresProposal.documentId, palmaresProposal],
    [surubimProposal.documentId, surubimProposal],
  ]);
  saveAnswer: "saved" | Refusal = "saved";
  // Every request that reached the routes, with the role signed in.
  readonly calls: {
    method: string;
    path: string;
    role: string;
    body: unknown;
  }[] = [];

  constructor(
    private readonly page: Page,
    private readonly role: () => string | null,
  ) {}

  async start() {
    await this.page.route(/:3001\/api\/v1\/contract-proposals(\/|$)/, (route) =>
      this.route(route),
    );
    await this.page.route(/:3001\/api\/v1\/documents\/[^/]+\/file$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/pdf",
        body: syntheticPdf("contrato"),
      }),
    );
    return this;
  }

  of(method: string, suffix: string) {
    return this.calls.filter(
      (call) => call.method === method && call.path.endsWith(suffix),
    );
  }

  private async route(route: Route) {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204 });
    }
    const role = this.role();
    const path = new URL(request.url()).pathname;
    this.calls.push({
      method: request.method(),
      path,
      role: role ?? "none",
      body: request.postDataJSON() as unknown,
    });
    if (role !== "SALES_MANAGER") {
      return this.problem(route, { status: role === null ? 401 : 403 });
    }
    const [, documentId, action] =
      /\/contract-proposals(?:\/([^/]+))?(?:\/([^/]+))?$/.exec(path) ?? [];
    if (documentId === undefined) {
      return route.fulfill({
        json: proposalQueueSchema.parse({ items: this.queue }),
      });
    }
    const proposal = this.proposals.get(documentId);
    if (proposal === undefined) {
      return this.problem(route, { status: 404, code: "proposal_not_found" });
    }
    if (action === "save") {
      if (this.saveAnswer !== "saved")
        return this.problem(route, this.saveAnswer);
      return this.decide(route, documentId, proposal, "SAVED");
    }
    if (action === "discard") {
      return this.decide(route, documentId, proposal, "DISCARDED");
    }
    if (action === "extraction") {
      return route.fulfill({
        json: proposalDetailSchema.parse({ ...proposal, status: "EXTRACTING" }),
      });
    }
    return route.fulfill({ json: proposalDetailSchema.parse(proposal) });
  }

  private decide(
    route: Route,
    documentId: string,
    proposal: Proposal,
    status: "SAVED" | "DISCARDED",
  ) {
    this.queue = this.queue.filter(
      (item) => (item as { documentId: string }).documentId !== documentId,
    );
    return route.fulfill({
      json: proposalDetailSchema.parse({ ...proposal, status }),
    });
  }

  private problem(route: Route, { status, code, extra = {} }: Refusal) {
    return route.fulfill({
      status,
      contentType: "application/problem+json",
      body: JSON.stringify({
        type: "about:blank",
        title: "Problem",
        status,
        detail: ENGLISH_DETAIL,
        ...(code === undefined ? {} : { code }),
        ...extra,
      }),
    });
  }
}

export async function simulateContractProposals(
  page: Page,
  role: () => string | null,
) {
  return new SimulatedContractProposals(page, role).start();
}
