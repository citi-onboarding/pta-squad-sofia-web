import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/lib/api/errors";

import { changePassword } from "../api/change-password";
import { createTestClient, json, rejectionOf, simulateRoute } from "./auth-api";

// Spec: access — "Mandatory password change" and "Change password for every
// role".
describe("changePassword", () => {
  it("posts both passwords to /auth/password and resolves on the empty 204", async () => {
    const calls = simulateRoute(
      "post",
      "api/v1/auth/password",
      () => new Response(null, { status: 204 }),
    );

    await expect(
      changePassword(createTestClient(), {
        currentPassword: "Temporaria-2026",
        newPassword: "Nova-Senha-2026",
      }),
    ).resolves.toBeUndefined();

    expect(calls).toHaveLength(1);
    expect(calls[0]?.body).toEqual({
      currentPassword: "Temporaria-2026",
      newPassword: "Nova-Senha-2026",
    });
  });

  it("rejects with the API error when the change is refused", async () => {
    simulateRoute(
      "post",
      "api/v1/auth/password",
      json(
        { status: 400, title: "Bad Request", detail: "Senha atual incorreta." },
        400,
      ),
    );

    const error = await rejectionOf(
      changePassword(createTestClient(), {
        currentPassword: "x",
        newPassword: "Nova-Senha-2026",
      }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400 });
  });
});
