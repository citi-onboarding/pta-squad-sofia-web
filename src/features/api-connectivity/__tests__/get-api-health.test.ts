import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createBrowserApiClient } from "@/shared/lib/api/client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";

import { getApiHealth } from "../api/get-api-health";

describe("getApiHealth", () => {
  it("sends the health request to the configured API address", async () => {
    let requestedUrl: string | undefined;
    server.use(
      http.get("*/health/live", ({ request }) => {
        requestedUrl = request.url;
        return HttpResponse.json({ status: "ok" });
      }),
    );

    await expect(getApiHealth(createBrowserApiClient())).resolves.toEqual({
      status: "ok",
    });
    expect(requestedUrl).toBe(
      new URL("health/live", `${env.VITE_API_URL}/`).toString(),
    );
  });

  it("rejects an unexpected health payload", async () => {
    server.use(
      http.get("*/health/live", () => HttpResponse.json({ status: "down" })),
    );

    await expect(getApiHealth(createBrowserApiClient())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
