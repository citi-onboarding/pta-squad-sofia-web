import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { getMe } from "../api/get-me";
import {
  createTestClient,
  json,
  rejectionOf,
  SESSION,
  simulateRoute,
  USER,
} from "./auth-api";

describe("getMe", () => {
  it.each(["SELLER", "SALES_MANAGER", "FINANCE", "ADMIN"])(
    "sends the given access token and returns a person with the role %s",
    async (role) => {
      const calls = simulateRoute(
        "get",
        "api/v1/auth/me",
        json({ ...USER, role }),
      );

      await expect(
        getMe(createTestClient(), SESSION.accessToken),
      ).resolves.toEqual({ ...USER, role });

      expect(calls).toEqual([
        {
          url: "http://localhost:3001/api/v1/auth/me",
          authorization: `Bearer ${SESSION.accessToken}`,
          body: undefined,
        },
      ]);
    },
  );

  it("rejects when the API refuses the token", async () => {
    simulateRoute(
      "get",
      "api/v1/auth/me",
      json({ title: "Unauthorized", status: 401 }, 401),
    );

    const error = await rejectionOf(
      getMe(createTestClient(), SESSION.accessToken),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401 });
  });

  it("rejects a person with an unknown role", async () => {
    simulateRoute("get", "api/v1/auth/me", json({ ...USER, role: "OWNER" }));

    await expect(
      getMe(createTestClient(), SESSION.accessToken),
    ).rejects.toBeInstanceOf(ApiContractError);
  });
});
