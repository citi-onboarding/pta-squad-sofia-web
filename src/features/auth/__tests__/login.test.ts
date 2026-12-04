import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { AuthContractError } from "../api/auth-contract-error";
import { login } from "../api/login";
import {
  contentsOf,
  createTestClient,
  json,
  rejectionOf,
  SESSION,
  simulateRoute,
  UNEXPECTED_SESSIONS,
} from "./auth-api";

const CREDENTIALS = {
  email: "patricia@example.com",
  password: "Fictitious#Pass1",
};

describe("login", () => {
  it("sends the credentials in the body and returns the session", async () => {
    const calls = simulateRoute("post", "api/v1/auth/login", json(SESSION));

    await expect(login(createTestClient(), CREDENTIALS)).resolves.toEqual(
      SESSION,
    );

    expect(calls).toEqual([
      {
        url: "http://localhost:3001/api/v1/auth/login",
        authorization: null,
        body: CREDENTIALS,
      },
    ]);
  });

  it.each([401, 429, 500])(
    "keeps the status of a %s answer recognizable",
    async (status) => {
      simulateRoute(
        "post",
        "api/v1/auth/login",
        json({ title: "Refused", status }, status),
      );

      const error = await rejectionOf(login(createTestClient(), CREDENTIALS));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status });
    },
  );

  it.each(UNEXPECTED_SESSIONS)(
    "never puts the response body in the error for %s",
    async (_case, body) => {
      simulateRoute("post", "api/v1/auth/login", json(body));

      const error = await rejectionOf(login(createTestClient(), CREDENTIALS));

      expect(error).toBeInstanceOf(AuthContractError);
      expect(error).not.toBeInstanceOf(ApiContractError);
      for (const field of ["body", "issues", "cause"]) {
        expect(error).not.toHaveProperty(field);
      }
      const contents = contentsOf(error);
      expect(contents).not.toContain(SESSION.accessToken);
      expect(contents).not.toContain(SESSION.refreshToken);
      expect(contents).not.toContain(CREDENTIALS.password);
      expect(contents).not.toContain(CREDENTIALS.email);
    },
  );
});
