import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { login } from "../api/login";
import type { Credentials } from "../api/login";
import type { SessionUser } from "../types/session";
import { createLoginAttempts } from "./login-attempts";
import type { Digest } from "./login-attempts";
import { createSessionStorage } from "./session-storage";

export type SessionSnapshot =
  | { status: "signed-out" }
  | { status: "restoring" }
  | { status: "signed-in"; user: SessionUser };

export type SignInResult =
  "signed-in" | "refused" | "too-many-attempts" | "unavailable";

type SessionOptions = {
  // A client without the session hooks.
  client: ApiClient;
  storage: Storage | undefined;
  now: () => Date;
  digest: Digest | undefined;
};

export function createSession({
  client,
  storage,
  now,
  digest,
}: SessionOptions) {
  const stored = createSessionStorage({ storage, now });
  const attempts = createLoginAttempts({ storage, now, digest });
  const listeners = new Set<() => void>();
  let snapshot: SessionSnapshot = {
    status: stored.read() ? "restoring" : "signed-out",
  };

  function change(next: SessionSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  async function signIn(credentials: Credentials): Promise<SignInResult> {
    try {
      const issued = await login(client, credentials);
      attempts.clear();
      stored.write(issued);
      change({ status: "signed-in", user: issued.user });
      return "signed-in";
    } catch (error) {
      return error instanceof ApiError && error.status === 401
        ? attempts.recordRefusal(credentials.email)
        : "unavailable";
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    signIn,
  };
}
