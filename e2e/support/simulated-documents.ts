import type { Page, Request, Route } from "@playwright/test";
import { z } from "zod";

import {
  documentMetadataSchema,
  documentQuotaSchema,
} from "../../src/features/documents/types/document";
import { orderProposalSchema } from "../../src/features/triage/types/order-proposal";
import { triageResultSchema } from "../../src/features/triage/types/triage";

// The S3-02a document routes, as the API answers them (PR #27). The type of
// the original comes from its first bytes, never from the name or the
// browser's type; the same file of the same person keeps its id and does not
// count again. The portal's own schemas, made strict, check each answer.
// Register it after simulateApi, which fails any call left unanswered.
export const LIMIT = 30;

export type Refusal = { status: number; code?: string };
// "read" and "unreadable" store the file; a refusal stores nothing.
export type Outcome = "read" | "unreadable" | Refusal;
// S3-02b: "found" names the customer; "options" asks the person to choose.
export type TriageOutcome = "found" | "options" | Refusal;

export const FOUND = { code: "C0042", name: "Mercado Boa Vista" };
export const OTHER_OPTION = { code: "C0187", name: "Atacado Sertão" };
export const TRIAGE_REASON =
  "Contrato de fornecimento com vigência e aviso prévio.";

type Stored = {
  metadata: z.infer<typeof documentMetadataSchema>;
  type: string;
  body: Buffer;
};

const strictMetadata = z.strictObject(documentMetadataSchema.shape);
const strictQuota = z.strictObject(documentQuotaSchema.shape);
const strictTriage = z.strictObject(triageResultSchema.shape);
const DOCUMENT_PATH = /:3001\/api\/v1\/documents\/([^/]+)(\/file)?$/;
const TRIAGE_PATH = /:3001\/api\/v1\/documents\/([^/]+)\/(triage|customer)$/;
const ORDER_PROPOSAL_PATH =
  /:3001\/api\/v1\/order-proposals\/([^/]+)(?:\/(extraction|confirm))?$/;
export const ORDER_ID = "00000000-0000-4000-a000-000000000001";

// S3-05: the proposal of an order, as API PR #38 answers: one line ready and
// one 750V cable that does not close a 100 m roll.
function orderProposal(documentId: string) {
  const line = {
    sourceLines: [0],
    texts: ["50 interruptor simples"],
    excerpts: ["50 interruptor simples"],
    product: {
      code: "P00049",
      description: "Interruptor simples 10A",
      unit: "UN",
      priceCents: 850,
      active: true,
    },
    quantity: 50,
    unit: "UN",
    review: null,
    sumToConfirm: false,
    alerts: ["PRICE_DIFFERS"],
  };
  return {
    documentId,
    status: "READY",
    document: {
      originalName: "pedido.pdf",
      uploadedAt: "2026-12-07T13:00:00.000Z",
      uploadedBy: { name: "Patrícia", role: "SELLER" },
    },
    customer: { ...FOUND, status: "ATIVO", outsidePortfolio: false },
    lines: [
      line,
      {
        ...line,
        sourceLines: [1],
        texts: ["150 m cabo flexível 2,5mm"],
        excerpts: ["150 m cabo flexível 2,5mm"],
        product: {
          code: "P00003",
          description: "Cabo flexível 750V 2,5mm rolo 100m",
          unit: "RL",
          priceCents: 18_900,
          active: true,
        },
        quantity: null,
        unit: "M",
        review: "ROLL_NOT_CLOSED",
        alerts: [],
      },
    ],
    alerts: [],
    observations: [{ text: "Entregar pela manhã", fromDocument: true }],
    totalCents: 42_500,
    orderId: null,
  };
}
const strictProposal = z.strictObject(orderProposalSchema.shape);

// Text the screen must never show: the API speaks English.
export const ENGLISH_DETAIL = "An English detail the screen must never show.";

function problem(route: Route, { status, code }: Refusal) {
  return route.fulfill({
    status,
    contentType: "application/problem+json",
    body: JSON.stringify({
      type: "about:blank",
      status,
      title: "Problem",
      detail: ENGLISH_DETAIL,
      ...(code === undefined ? {} : { code }),
    }),
  });
}

function typeOf(bytes: Buffer) {
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-") {
    return "application/pdf";
  }
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return "image/jpeg";
  }
  if (
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  return null;
}

export type FilePart = { field: string; filename: string; bytes: Buffer };

// The one part of the multipart body the portal sends.
export function filePart(request: Request): FilePart | null {
  const body = request.postDataBuffer();
  const contentType = request.headers()["content-type"] ?? "";
  const boundary = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/);
  if (!body || !boundary) return null;
  const marker = `--${boundary[1] ?? boundary[2]}`;
  const text = body.toString("latin1");
  const start = text.indexOf(marker) + marker.length + 2;
  const headersEnd = text.indexOf("\r\n\r\n", start);
  const end = text.indexOf(`\r\n${marker}`, headersEnd);
  const headers = text.slice(start, headersEnd);
  const field = headers.match(/name="([^"]*)"/)?.[1];
  const filename = headers.match(/filename="([^"]*)"/)?.[1];
  if (field === undefined || filename === undefined) return null;
  return {
    field,
    // The name travels as UTF-8 bytes.
    filename: Buffer.from(filename, "latin1").toString("utf8"),
    bytes: body.subarray(headersEnd + 4, end),
  };
}

export class SimulatedDocuments {
  // What the next uploads answer, in order; then "read".
  readonly outcomes: Outcome[] = [];
  readonly calls: string[] = [];
  readonly uploads: FilePart[] = [];
  // What the next triages answer, in order; then "found".
  readonly triageOutcomes: TriageOutcome[] = [];
  usedToday = 2;
  // The type the triage answers (S3-05 adds orders).
  triageType: "CONTRACT" | "ORDER" = "CONTRACT";
  // The bodies of the order confirmations, in order.
  readonly confirmations: unknown[] = [];
  quotaFails = false;
  private readonly stored = new Map<string, Stored>();
  // The options each triage offered: a choice outside them is refused.
  private readonly offered = new Map<string, string[]>();
  private readonly byContent = new Map<string, string>();
  private held: Promise<void> | null = null;

  constructor(private readonly page: Page) {}

  async start() {
    // The last route registered is tried first: /quota before /:id.
    await this.page.route(DOCUMENT_PATH, (route) => this.read(route));
    await this.page.route(TRIAGE_PATH, (route) => this.triage(route));
    await this.page.route(ORDER_PROPOSAL_PATH, (route) =>
      this.orderProposal(route),
    );
    await this.page.route(/:3001\/api\/v1\/documents$/, (route) =>
      this.upload(route),
    );
    await this.page.route(/:3001\/api\/v1\/documents\/quota$/, (route) =>
      this.quota(route),
    );
    return this;
  }

  // The next upload waits until the returned function is called.
  holdNextUpload() {
    let release!: () => void;
    this.held = new Promise((resolve) => {
      release = resolve;
    });
    return release;
  }

  // A document as if uploaded earlier, for reload tests.
  seed(filename: string, body: Buffer, outcome: "read" | "unreadable") {
    return this.store(filename, body, typeOf(body) ?? "", outcome).id;
  }

  private quota(route: Route) {
    this.calls.push("GET quota");
    if (this.quotaFails) return problem(route, { status: 500 });
    return route.fulfill({
      json: strictQuota.parse({ limit: LIMIT, usedToday: this.usedToday }),
    });
  }

  private async upload(route: Route) {
    const request = route.request();
    if (request.method() !== "POST") return route.fallback();
    this.calls.push("POST documents");
    const part = filePart(request);
    if (!part || part.field !== "file") {
      return problem(route, { status: 400, code: "file_required" });
    }
    this.uploads.push(part);
    const held = this.held;
    this.held = null;
    if (held) await held;

    const outcome = this.outcomes.shift() ?? "read";
    if (typeof outcome === "object") return problem(route, outcome);
    if (this.usedToday >= LIMIT) {
      return problem(route, { status: 429, code: "daily_upload_limit" });
    }
    const type = typeOf(part.bytes);
    if (!type) {
      return problem(route, { status: 415, code: "unsupported_media_type" });
    }
    const known = this.byContent.get(part.bytes.toString("base64"));
    if (known) {
      return route.fulfill({
        status: 200,
        json: strictMetadata.parse(this.stored.get(known)!.metadata),
      });
    }
    this.usedToday += 1;
    const metadata = this.store(part.filename, part.bytes, type, outcome);
    return route.fulfill({ status: 201, json: strictMetadata.parse(metadata) });
  }

  private read(route: Route) {
    const [, id = "", file] = route.request().url().match(DOCUMENT_PATH) ?? [];
    this.calls.push(file ? "GET file" : "GET metadata");
    const document = this.stored.get(decodeURIComponent(id));
    if (!document) {
      return problem(route, { status: 404, code: "document_not_found" });
    }
    if (file) {
      return route.fulfill({ contentType: document.type, body: document.body });
    }
    return route.fulfill({ json: strictMetadata.parse(document.metadata) });
  }

  // The S3-02b POST /documents/:id/triage and /customer, as API PR #28 answers.
  private triage(route: Route) {
    const request = route.request();
    if (request.method() !== "POST") return route.fallback();
    const [, id = "", action] = request.url().match(TRIAGE_PATH) ?? [];
    const documentId = decodeURIComponent(id);
    this.calls.push(`POST ${action}`);
    if (!this.stored.has(documentId)) {
      return problem(route, { status: 404, code: "document_not_found" });
    }
    const customer = (option: { code: string; name: string }) => ({
      ...option,
      outsidePortfolio: false,
    });
    const answer = (fields: {
      customer: ReturnType<typeof customer> | null;
      candidates: ReturnType<typeof customer>[];
    }) =>
      route.fulfill({
        json: strictTriage.parse({
          documentId,
          runId: "00000000-0000-4000-9000-000000000001",
          documentType: this.triageType,
          reason: TRIAGE_REASON,
          observations: [],
          steps: [
            { tool: "buscar_cnpj", summary: "Achou o CNPJ.", refused: false },
            { tool: "responder", summary: "Respondeu.", refused: false },
          ],
          costUsd: 0.001,
          ...fields,
        }),
      });
    if (action === "customer") {
      const code = (request.postDataJSON() as { customerCode?: string })
        .customerCode;
      const options = this.offered.get(documentId) ?? [];
      const chosen = [FOUND, OTHER_OPTION].find(
        (c) => c.code === code && options.includes(c.code),
      );
      if (!chosen) {
        return problem(route, {
          status: 422,
          code: "customer_not_a_candidate",
        });
      }
      // Like the API, the answer keeps the options and names the chosen one.
      return answer({
        customer: customer(chosen),
        candidates: [customer(FOUND), customer(OTHER_OPTION)],
      });
    }
    const outcome = this.triageOutcomes.shift() ?? "found";
    if (typeof outcome === "object") return problem(route, outcome);
    if (outcome === "options") {
      this.offered.set(documentId, [FOUND.code, OTHER_OPTION.code]);
      return answer({
        customer: null,
        candidates: [customer(FOUND), customer(OTHER_OPTION)],
      });
    }
    this.offered.set(documentId, []);
    return answer({ customer: customer(FOUND), candidates: [] });
  }

  private orderProposal(route: Route) {
    const request = route.request();
    const [, id = "", action] = request.url().match(ORDER_PROPOSAL_PATH) ?? [];
    const documentId = decodeURIComponent(id);
    this.calls.push(
      `${request.method()} order-proposal${action ? ` ${action}` : ""}`,
    );
    if (!this.stored.has(documentId)) {
      return problem(route, { status: 404, code: "proposal_not_found" });
    }
    if (action === "confirm") {
      this.confirmations.push(request.postDataJSON());
      return route.fulfill({
        json: strictProposal.parse({
          ...orderProposal(documentId),
          status: "CONFIRMED",
          orderId: ORDER_ID,
        }),
      });
    }
    return route.fulfill({
      json: strictProposal.parse(orderProposal(documentId)),
    });
  }

  private store(
    filename: string,
    body: Buffer,
    type: string,
    outcome: "read" | "unreadable",
  ) {
    const id = `00000000-0000-4000-8000-${String(this.stored.size + 1).padStart(12, "0")}`;
    const unreadable = outcome === "unreadable";
    const document: Stored = {
      type,
      body,
      metadata: {
        id,
        status: unreadable ? "UNREADABLE" : "READ",
        originalName: filename,
        sizeBytes: body.length,
        pageCount: 1,
        readable: !unreadable,
        uploadedAt: "2026-12-07T13:00:00.000Z",
        readAt: "2026-12-07T13:00:11.000Z",
      },
    };
    this.stored.set(id, document);
    this.byContent.set(body.toString("base64"), id);
    return document.metadata;
  }
}

export function simulateDocuments(page: Page) {
  return new SimulatedDocuments(page).start();
}

// A one-page PDF with consistent offsets: Chromium opens it.
export function syntheticPdf(label = "") {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>",
  ];
  let pdf = `%PDF-1.4\n%${label}\n`;
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += "xref\n0 4\n0000000000 65535 f \n";
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  return Buffer.from(
    `${pdf}trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
    "latin1",
  );
}

// A 1×1 PNG.
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);
