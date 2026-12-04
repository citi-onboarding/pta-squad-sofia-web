import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import { logout } from "../api/logout";
import {
  createTestClient,
  json,
  rejectionOf,
  SESSION,
  simulateRoute,
} from "./auth-api";

describe("logout", () => {
  it("sends the refresh token in the body and accepts the empty answer", async () => {
    const calls = simulateRoute(
      "post",
      "api/v1/auth/logout",
      () => new HttpResponse(null, { status: 204 }),
    );

    await expect(
      logout(createTestClient(), SESSION.refreshToken),
    ).resolves.toBeUndefined();

    expect(calls).toEqual([
      {
        url: "http://localhost:3001/api/v1/auth/logout",
        authorization: null,
        body: { refreshToken: SESSION.refreshToken },
      },
    ]);
  });

  it("rejects when the API refuses the token", async () => {
    simulateRoute(
      "post",
      "api/v1/auth/logout",
      json({ title: "Unauthorized", status: 401 }, 401),
    );

    const error = await rejectionOf(
      logout(createTestClient(), SESSION.refreshToken),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401 });
  });
});
