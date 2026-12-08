import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  documentQueryKeys,
  documentQueryOptions,
  READING_RETRY_DELAY_MS,
  uploadMutationOptions,
} from "../queries/documents-queries";

import {
  API_URL,
  DOCUMENT_ID,
  DOCUMENTS_URL,
  metadata,
  problem,
} from "./document-fixtures";

const client = createApiClient({ baseUrl: API_URL });

function refusal(status: number, code?: string) {
  return new ApiError("failed", {
    status,
    url: DOCUMENTS_URL,
    body: problem(status, code),
  });
}

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe("uploadMutationOptions", () => {
  const { retry, retryDelay } = uploadMutationOptions(client);
  const retries = retry as (count: number, error: unknown) => boolean;

  it("retries once, after 3 seconds, only the temporary reading failure", () => {
    expect(READING_RETRY_DELAY_MS).toBe(3_000);
    expect(retryDelay).toBe(READING_RETRY_DELAY_MS);
    expect(retries(0, refusal(503, "document_reading_unavailable"))).toBe(true);
    expect(retries(1, refusal(503, "document_reading_unavailable"))).toBe(
      false,
    );
  });

  it.each([
    ["the active read", refusal(409, "document_reading_in_progress")],
    ["the daily limit", refusal(429, "daily_upload_limit")],
    ["a 503 without the code", refusal(503)],
    ["a network failure", new TypeError("Failed to fetch")],
  ])("does not retry %s", (_label, error) => {
    expect(retries(0, error)).toBe(false);
  });

  it("sends the same file again after a 503 and returns the second answer", async () => {
    let calls = 0;
    server.use(
      http.post(DOCUMENTS_URL, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(problem(503, "document_reading_unavailable"), {
              status: 503,
            })
          : HttpResponse.json(metadata(), { status: 201 });
      }),
    );
    const { result } = renderHook(
      () => useMutation({ ...uploadMutationOptions(client), retryDelay: 10 }),
      { wrapper },
    );

    result.current.mutate(new File(["%PDF-"], "scan.pdf"));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ id: DOCUMENT_ID });
    expect(calls).toBe(2);
  });
});

describe("document queries", () => {
  it("keys every query by the session user and the document", () => {
    expect(documentQueryKeys("u-1").quota).toEqual([
      "documents",
      "u-1",
      "quota",
    ]);
    expect(documentQueryKeys("u-1").metadata("d-1")).toEqual([
      "documents",
      "u-1",
      "metadata",
      "d-1",
    ]);
    expect(documentQueryKeys("u-1").original("d-1")).toEqual([
      "documents",
      "u-1",
      "original",
      "d-1",
    ]);
  });

  it("does not retry a missing or foreign document", () => {
    const retry = documentQueryOptions(client, "u-1", DOCUMENT_ID).retry as (
      count: number,
      error: unknown,
    ) => boolean;

    expect(retry(0, refusal(404, "document_not_found"))).toBe(false);
  });
});
