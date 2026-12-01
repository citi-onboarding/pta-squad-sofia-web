import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { AuthContractError } from "../api/auth-contract-error";
import { refresh } from "../api/refresh";
import {
  contentsOf,
  createTestClient,
  json,
  rejectionOf,
  SESSION,
  simulateRoute,
  UNEXPECTED_SESSIONS,
} from "./auth-api";

const PREVIOUS_TOKEN = "previous-refresh-token";

describe("refresh", () => {
  it("sends the refresh token in the body and returns the new session", async () => {
    const calls = simulateRoute("post", "api/v1/auth/refresh", json(SESSION));

    await expect(refresh(createTestClient(), PREVIOUS_TOKEN)).resolves.toEqual(
      SESSION,
    );

    expect(calls).toEqual([
      {
        url: "http://localhost:3001/api/v1/auth/refresh",
        authorization: null,
        body: { refreshToken: PREVIOUS_TOKEN },
      },
    ]);
  });

  it.each([401, 429, 500])(
    "keeps the status of a %s answer recognizable",
    async (status) => {
      simulateRoute(
        "post",
        "api/v1/auth/refresh",
        json({ title: "Refused", status }, status),
      );

      const error = await rejectionOf(
        refresh(createTestClient(), PREVIOUS_TOKEN),
      );

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status });
    },
  );

  it.each(UNEXPECTED_SESSIONS)(
    "never puts the response body in the error for %s",
    async (_case, body) => {
      simulateRoute("post", "api/v1/auth/refresh", json(body));

      const error = await rejectionOf(
        refresh(createTestClient(), PREVIOUS_TOKEN),
      );

      expect(error).toBeInstanceOf(AuthContractError);
      expect(error).not.toBeInstanceOf(ApiContractError);
      for (const field of ["body", "issues", "cause"]) {
        expect(error).not.toHaveProperty(field);
      }
      const contents = contentsOf(error);
      expect(contents).not.toContain(SESSION.accessToken);
      expect(contents).not.toContain(SESSION.refreshToken);
      expect(contents).not.toContain(PREVIOUS_TOKEN);
    },
  );
});
