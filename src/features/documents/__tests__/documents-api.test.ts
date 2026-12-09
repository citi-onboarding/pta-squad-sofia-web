// @vitest-environment node

import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { getDocument } from "../api/get-document";
import { getDocumentFile } from "../api/get-document-file";
import { getDocumentQuota } from "../api/get-document-quota";
import { uploadDocument, UPLOAD_TIMEOUT_MS } from "../api/upload-document";

import {
  API_URL,
  DOCUMENT_ID,
  DOCUMENTS_URL,
  metadata,
  pdfBytes,
} from "./document-fixtures";

const authorization = "Bearer document-test";

function client(timeoutMs?: number) {
  return createApiClient({
    baseUrl: API_URL,
    timeoutMs,
    getAuthHeaders: () => ({ Authorization: authorization }),
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("uploadDocument", () => {
  it.each([201, 200])(
    "sends the file in field file and accepts status %i",
    async (status) => {
      const seen: { file?: FormDataEntryValue | null; auth?: string | null } =
        {};
      server.use(
        http.post(DOCUMENTS_URL, async ({ request }) => {
          seen.auth = request.headers.get("authorization");
          seen.file = (await request.formData()).get("file");
          return HttpResponse.json(metadata(), { status });
        }),
      );
      const file = new File([pdfBytes], "contrato.pdf", {
        type: "application/pdf",
      });

      await expect(uploadDocument(client(), file)).resolves.toEqual(metadata());
      expect(seen.auth).toBe(authorization);
      expect(seen.file).toMatchObject({ name: "contrato.pdf" });
      if (!seen.file || typeof seen.file === "string") throw new Error("file");
      expect(new Uint8Array(await seen.file.arrayBuffer())).toEqual(pdfBytes);
    },
  );

  it("keeps reading beyond the client's default deadline", async () => {
    server.use(
      http.post(DOCUMENTS_URL, async () => {
        await delay(60);
        return HttpResponse.json(metadata(), { status: 201 });
      }),
    );

    await expect(
      uploadDocument(client(10), new File([pdfBytes], "scan.pdf")),
    ).resolves.toMatchObject({ id: DOCUMENT_ID });
  });

  it("gives the upload its own 90-second deadline", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          signal = init?.signal ?? undefined;
          signal?.addEventListener("abort", () => reject(signal?.reason));
        }),
    );
    const upload = uploadDocument(
      createApiClient({ baseUrl: API_URL, fetch }),
      new File([pdfBytes], "scan.pdf"),
    );
    const failure = expect(upload).rejects.toHaveProperty(
      "name",
      "TimeoutError",
    );

    await vi.advanceTimersByTimeAsync(89_999);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await failure;
    expect(UPLOAD_TIMEOUT_MS).toBe(90_000);
  });

  it("keeps the problem body of a refusal", async () => {
    const body = {
      type: "about:blank",
      status: 415,
      title: "Unsupported Media Type",
      detail: "Only PDF, JPEG, or PNG files are accepted.",
      code: "unsupported_media_type",
    };
    server.use(
      http.post(DOCUMENTS_URL, () => HttpResponse.json(body, { status: 415 })),
    );

    const error: unknown = await uploadDocument(
      client(),
      new File(["PK"], "pedido.pdf"),
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 415, body });
  });

  it("rejects a response outside the contract", async () => {
    server.use(
      http.post(DOCUMENTS_URL, () =>
        HttpResponse.json({ id: DOCUMENT_ID }, { status: 201 }),
      ),
    );

    await expect(
      uploadDocument(client(), new File([pdfBytes], "scan.pdf")),
    ).rejects.toBeInstanceOf(ApiContractError);
  });
});

describe("getDocumentQuota", () => {
  it("returns the limit and today's usage", async () => {
    server.use(
      http.get(DOCUMENTS_URL + "/quota", () =>
        HttpResponse.json({ limit: 30, usedToday: 2 }),
      ),
    );

    await expect(getDocumentQuota(client())).resolves.toEqual({
      limit: 30,
      usedToday: 2,
    });
  });

  it("rejects a negative usage", async () => {
    server.use(
      http.get(DOCUMENTS_URL + "/quota", () =>
        HttpResponse.json({ limit: 30, usedToday: -1 }),
      ),
    );

    await expect(getDocumentQuota(client())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});

describe("getDocument", () => {
  it("reads the metadata of an encoded id", async () => {
    let path = "";
    server.use(
      http.get(DOCUMENTS_URL + "/:id", ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(metadata({ status: "UNREADABLE" }));
      }),
    );

    await expect(getDocument(client(), "a/b")).resolves.toMatchObject({
      status: "UNREADABLE",
    });
    expect(path).toBe("/api/v1/documents/a%2Fb");
  });
});

describe("getDocumentFile", () => {
  it.each(["application/pdf", "image/jpeg", "image/png"])(
    "returns a %s original as a Blob with the session",
    async (type) => {
      let auth: string | null = null;
      server.use(
        http.get(DOCUMENTS_URL + "/:id/file", ({ request }) => {
          auth = request.headers.get("authorization");
          return new HttpResponse(pdfBytes, {
            headers: { "Content-Type": type },
          });
        }),
      );

      const file = await getDocumentFile(client(), DOCUMENT_ID);

      expect(file.type).toBe(type);
      expect(new Uint8Array(await file.arrayBuffer())).toEqual(pdfBytes);
      expect(auth).toBe(authorization);
    },
  );

  it("rejects an original of another type", async () => {
    server.use(
      http.get(
        DOCUMENTS_URL + "/:id/file",
        () =>
          new HttpResponse("<html></html>", {
            headers: { "Content-Type": "text/html" },
          }),
      ),
    );

    await expect(getDocumentFile(client(), DOCUMENT_ID)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
