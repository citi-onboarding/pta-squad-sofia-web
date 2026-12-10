import { describe, expect, it } from "vitest";

import { getMe } from "../api/get-me";
import { login } from "../api/login";
import {
  createTestClient,
  json,
  SESSION,
  simulateRoute,
  USER,
} from "./auth-api";

// Spec: access — "Mandatory password change": the sign-in and the current-user
// answers carry whether the account must change its password.
describe("mustChangePassword in the answers", () => {
  it.each([true, false])(
    "reads %s from the current-user answer",
    async (mustChangePassword) => {
      simulateRoute(
        "get",
        "api/v1/auth/me",
        json({ ...USER, mustChangePassword }),
      );

      await expect(
        getMe(createTestClient(), SESSION.accessToken),
      ).resolves.toMatchObject({ mustChangePassword });
    },
  );

  it("reads true from the user of the sign-in answer", async () => {
    simulateRoute(
      "post",
      "api/v1/auth/login",
      json({ ...SESSION, user: { ...USER, mustChangePassword: true } }),
    );

    const issued = await login(createTestClient(), {
      email: USER.email,
      password: "Temporaria-2026",
    });

    expect(issued.user.mustChangePassword).toBe(true);
  });

  it("rejects a value that is not a boolean", async () => {
    simulateRoute(
      "get",
      "api/v1/auth/me",
      json({ ...USER, mustChangePassword: "yes" }),
    );

    await expect(
      getMe(createTestClient(), SESSION.accessToken),
    ).rejects.toThrow();
  });
});
