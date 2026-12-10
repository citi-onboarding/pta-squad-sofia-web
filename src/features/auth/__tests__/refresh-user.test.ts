import { describe, expect, it } from "vitest";

import { json, SESSION, simulateRoute, USER } from "./auth-api";
import { setUpSession } from "./session-harness";

const PENDING = { ...USER, mustChangePassword: true };

// Spec: access — "Mandatory password change": after the change, the session
// reads the person again and the screens are open.
describe("refreshUser", () => {
  it("keeps who must change the password in the signed-in snapshot", async () => {
    const { session, signIn } = setUpSession();

    await signIn({ ...SESSION, user: PENDING });

    expect(session.getSnapshot()).toEqual({
      status: "signed-in",
      user: PENDING,
    });
  });

  it("reads /auth/me with the access token and takes the new answer", async () => {
    const { session, signIn } = setUpSession();
    await signIn({ ...SESSION, user: PENDING });
    const calls = simulateRoute(
      "get",
      "api/v1/auth/me",
      json({ ...USER, mustChangePassword: false }),
    );

    await session.refreshUser();

    expect(calls).toHaveLength(1);
    expect(calls[0]?.authorization).toBe(`Bearer ${SESSION.accessToken}`);
    expect(session.getSnapshot()).toEqual({
      status: "signed-in",
      user: { ...USER, mustChangePassword: false },
    });
  });

  it("keeps the snapshot when /auth/me cannot be read", async () => {
    const { session, signIn } = setUpSession();
    await signIn({ ...SESSION, user: PENDING });
    simulateRoute("get", "api/v1/auth/me", json({ status: 500 }, 500));

    await expect(session.refreshUser()).rejects.toBeDefined();

    expect(session.getSnapshot()).toEqual({
      status: "signed-in",
      user: PENDING,
    });
  });
});
