// @vitest-environment node

import { z } from "zod";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "./create-client";
import { ApiContractError, ApiError } from "./errors";

const userSchema = z.object({ id: z.string(), name: z.string() });

describe("createApiClient", () => {
  it("parses successful responses and query parameters", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com/v1",
      fetch: fetchMock,
    });

    await expect(
      client.request("/users", {
        schema: userSchema,
        params: { active: true, tag: ["admin", "staff"], empty: null },
      }),
    ).resolves.toEqual({ id: "1", name: "Ada" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.example.com/v1/users?active=true&tag=admin&tag=staff",
    );
    expect(init?.credentials).toBe("same-origin");
  });

  it("adds auth headers while allowing request headers to override them", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      getAuthHeaders: async () => ({ Authorization: "Bearer default" }),
      fetch: fetchMock,
    });

    await client.request("users/1", {
      method: "DELETE",
      schema: z.undefined(),
      headers: { Authorization: "Bearer override" },
    });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer override");
  });

  it("throws ApiError with the raw response body", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json(
            { message: "User not found", code: "USER_NOT_FOUND" },
            { status: 404 },
          ),
        ),
    });

    const promise = client.request("users/404", { schema: userSchema });

    await expect(promise).rejects.toMatchObject({
      name: "ApiError",
      message: "User not found",
      status: 404,
      url: "https://api.example.com/users/404",
      body: { message: "User not found", code: "USER_NOT_FOUND" },
    });
  });

  it("preserves non-JSON bodies and uses a status fallback message", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com/",
      credentials: "omit",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response("Gateway unavailable", { status: 502 }),
        ),
    });

    await expect(
      client.request("status", { schema: z.unknown() }),
    ).rejects.toMatchObject({
      message: "API request failed with status 502.",
      body: "Gateway unavailable",
    });
  });

  it("serializes JSON request bodies", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: fetchMock,
    });

    await client.request("users", {
      method: "POST",
      body: { name: "Ada" },
      schema: userSchema,
    });

    const init = fetchMock.mock.calls[0][1];
    expect(new Headers(init?.headers).get("Content-Type")).toBe(
      "application/json",
    );
    expect(init?.body).toBe('{"name":"Ada"}');
  });

  it("throws ApiContractError for an invalid success payload", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json({ id: 1, name: "Ada" })),
    });

    const promise = client.request("users/1", { schema: userSchema });

    await expect(promise).rejects.toBeInstanceOf(ApiContractError);
    await expect(promise).rejects.toMatchObject({ status: 200 });
  });

  it("runs the unauthorized hook without hiding the API error", async () => {
    const hookError = new Error("Refresh failed");
    const onUnauthorized = vi.fn().mockRejectedValue(hookError);
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      onUnauthorized,
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ message: "Unauthorized" }, { status: 401 }),
        ),
    });

    const promise = client.request("profile", { schema: userSchema });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      status: 401,
      cause: hookError,
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("combines caller abort signals with the configured timeout", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          if (init?.signal?.aborted) {
            reject(init.signal.reason);
            return;
          }

          init?.signal?.addEventListener(
            "abort",
            () => reject(init.signal?.reason),
            { once: true },
          );
        }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      timeoutMs: 5,
      fetch: fetchMock,
    });

    await expect(
      client.request("slow", { schema: z.unknown() }),
    ).rejects.toHaveProperty("name", "TimeoutError");

    const controller = new AbortController();
    controller.abort(new DOMException("Cancelled", "AbortError"));
    await expect(
      client.request("cancelled", {
        schema: z.unknown(),
        signal: controller.signal,
      }),
    ).rejects.toHaveProperty("name", "AbortError");
  });

  it("preserves network errors and rejects absolute request URLs", async () => {
    const networkError = new TypeError("Network unavailable");
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi.fn<typeof fetch>().mockRejectedValue(networkError),
    });

    await expect(client.request("users", { schema: userSchema })).rejects.toBe(
      networkError,
    );
    await expect(
      client.request("https://malicious.example/users", { schema: userSchema }),
    ).rejects.toThrow("relative URLs");
  });

  it("uses the global fetch available at request time", async () => {
    const client = createApiClient({ baseUrl: "https://api.example.com" });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    vi.stubGlobal("fetch", fetchMock);

    try {
      await expect(
        client.request("users/1", { schema: userSchema }),
      ).resolves.toEqual({ id: "1", name: "Ada" });
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("document HTTP transport", () => {
  const apiUrl = "https://api.example.com/api/v1";
  const authorization = "Bearer test-session";
  const fileSchema = z.custom<Blob>(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "arrayBuffer" in value &&
      typeof value.arrayBuffer === "function",
  );
  const fileOptions = { responseType: "blob" as const, schema: fileSchema };
  const signature = new Uint8Array([37, 80, 68, 70, 45, 255]);

  it("lets fetch encode the multipart boundary and sent PDF bytes", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const outgoing = new Request(input, init);
      expect(outgoing.headers.get("content-type")).toMatch(
        /^multipart\/form-data; boundary=.+/i,
      );
      expect(outgoing.headers.get("authorization")).toBe(authorization);
      const file = (await outgoing.formData()).get("file");
      expect(file).toMatchObject({ name: "scan.pdf", type: "application/pdf" });
      if (!file || typeof file === "string") throw new Error("Missing file.");
      expect(new Uint8Array(await file.arrayBuffer())).toEqual(signature);
      return Response.json(
        {
          id: "5fa7aebd-914b-4e78-b848-fc71df93eb2d",
          status: "READ",
          originalName: "scan.pdf",
          sizeBytes: 6,
          pageCount: 1,
          readable: true,
          uploadedAt: "2026-12-07T10:00:00.000Z",
          readAt: "2026-12-07T10:00:10.000Z",
        },
        { status: 201 },
      );
    });
    const client = createApiClient({
      baseUrl: apiUrl,
      fetch: fetchMock,
      getAuthHeaders: () => ({ Authorization: authorization }),
    });
    const body = new FormData();
    body.append(
      "file",
      new Blob([signature], { type: "application/pdf" }),
      "scan.pdf",
    );

    await expect(
      client.request("documents", {
        method: "POST",
        body,
        schema: z.object({ status: z.literal("READ") }),
      }),
    ).resolves.toEqual({ status: "READ" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("returns an authenticated PDF response as a Blob without text conversion", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(signature, {
        headers: { "Content-Type": "application/pdf" },
      }),
    );
    const client = createApiClient({
      baseUrl: apiUrl,
      fetch: fetchMock,
      getAuthHeaders: () => ({ Authorization: authorization }),
    });

    const blob = await client.request(
      "documents/5fa7aebd-914b-4e78-b848-fc71df93eb2d/file",
      fileOptions,
    );
    expect(blob.type).toBe("application/pdf");
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(signature);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      apiUrl + "/documents/5fa7aebd-914b-4e78-b848-fc71df93eb2d/file",
    );
    expect(new Headers(init?.headers).get("Authorization")).toBe(authorization);
  });

  it("returns a photo as a Blob and does not ask for JSON in Blob mode", async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(jpeg, { headers: { "Content-Type": "image/jpeg" } }),
      );
    const client = createApiClient({ baseUrl: apiUrl, fetch: fetchMock });

    const blob = await client.request("documents/photo-id/file", fileOptions);

    expect(blob.type).toBe("image/jpeg");
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(jpeg);
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get("Accept")).toBe("*/*");
  });

  it("preserves a JSON 401 in Blob mode and invokes the session callback", async () => {
    const problem = {
      type: "about:blank",
      status: 401,
      title: "Unauthorized",
      detail: "A valid session is required.",
    };
    const onUnauthorized = vi.fn();
    const client = createApiClient({
      baseUrl: apiUrl,
      onUnauthorized,
      fetch: vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify(problem), {
          status: 401,
          headers: { "Content-Type": "application/problem+json" },
        }),
      ),
    });

    await expect(
      client.request("documents/id/file", fileOptions),
    ).rejects.toMatchObject({ status: 401, body: problem });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("keeps the per-request timeout active after receiving headers", async () => {
    const client = createApiClient({
      baseUrl: apiUrl,
      timeoutMs: 1_000,
      fetch: vi
        .fn<typeof fetch>()
        .mockImplementation((_input, init) =>
          Promise.resolve(delayedBody(init?.signal)),
        ),
    });

    await expect(
      client.request("documents", { schema: userSchema, timeoutMs: 10 }),
    ).rejects.toHaveProperty("name", "TimeoutError");
  });

  it("honors caller cancellation after receiving headers", async () => {
    const controller = new AbortController();
    const cancelled = new DOMException("Cancelled", "AbortError");
    const client = createApiClient({
      baseUrl: apiUrl,
      fetch: vi.fn<typeof fetch>().mockImplementation((_input, init) => {
        setTimeout(() => {
          controller.abort(cancelled);
        }, 5);
        return Promise.resolve(delayedBody(init?.signal));
      }),
    });

    await expect(
      client.request("documents", {
        schema: userSchema,
        signal: controller.signal,
      }),
    ).rejects.toBe(cancelled);
  });

  it("rejects backslash paths that resolve to a foreign origin before sending authorization", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    const client = createApiClient({
      baseUrl: apiUrl,
      fetch: fetchMock,
      getAuthHeaders: () => ({ Authorization: authorization }),
    });

    await expect(
      client.request(String.raw`\\foreign.example/pdfs`, {
        schema: userSchema,
      }),
    ).rejects.toThrow("relative URLs");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

function delayedBody(signal: AbortSignal | null | undefined) {
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        const timer = setTimeout(() => {
          signal?.removeEventListener("abort", abort);
          controller.enqueue(
            new TextEncoder().encode('{"id":"1","name":"Ada"}'),
          );
          controller.close();
        }, 60);
        const abort = () => {
          clearTimeout(timer);
          controller.error(signal?.reason);
        };
        signal?.addEventListener("abort", abort, { once: true });
      },
    }),
    { headers: { "Content-Type": "application/json" } },
  );
}
