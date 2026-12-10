import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";

import { getMe } from "../api/get-me";
import { login } from "../api/login";
import type { Credentials } from "../api/login";
import { logout } from "../api/logout";
import { refresh } from "../api/refresh";
import type { IssuedSession, SessionUser } from "../types/session";
import { createLoginAttempts } from "./login-attempts";
import type { Digest } from "./login-attempts";
import { createSessionStorage } from "./session-storage";

// A call with less than this left renews the access token first.
const RENEWAL_MARGIN_MS = 30 * 1000;

export type SessionSnapshot =
  | { status: "signed-out"; reason?: "expired" }
  | { status: "restoring" }
  | { status: "restore-failed" }
  | { status: "signed-in"; user: SessionUser };

export type SignInResult =
  "signed-in" | "refused" | "too-many-attempts" | "unavailable";

type SessionOptions = {
  // A client without the session hooks.
  client: ApiClient;
  storage: Storage | undefined;
  now: () => Date;
  digest: Digest | undefined;
  // Erases everything read with the session.
  clearData: () => void;
};

type AccessToken = { value: string; expiresAt: number };

// One per session: what finishes after its session ended holds an object that
// is no longer the current one, and changes nothing.
type HeldSession = {
  refreshToken: string;
  access: AccessToken | null;
  user: SessionUser | null;
  renewal: Promise<AccessToken> | null;
  check: Promise<void> | null;
  signOut: Promise<void> | null;
};

function hold(refreshToken: string): HeldSession {
  return {
    refreshToken,
    access: null,
    user: null,
    renewal: null,
    check: null,
    signOut: null,
  };
}

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

export function createSession({
  client,
  storage,
  now,
  digest,
  clearData,
}: SessionOptions) {
  const stored = createSessionStorage({ storage, now });
  const attempts = createLoginAttempts({ storage, now, digest });
  const listeners = new Set<() => void>();

  const restorable = stored.read();
  let held = restorable ? hold(restorable.refreshToken) : null;
  let snapshot: SessionSnapshot = {
    status: held ? "restoring" : "signed-out",
  };

  function change(next: SessionSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function accept(target: HeldSession, issued: IssuedSession): AccessToken {
    const access = {
      value: issued.accessToken,
      expiresAt: parseAbsolute(issued.accessTokenExpiresAt),
    };
    target.refreshToken = issued.refreshToken;
    target.access = access;
    target.user = issued.user;
    stored.write(issued);
    return access;
  }

  function end(reason?: "expired") {
    held = null;
    stored.clear();
    clearData();
    change(
      reason ? { status: "signed-out", reason } : { status: "signed-out" },
    );
  }

  async function requestRenewal(target: HeldSession): Promise<AccessToken> {
    let issued: IssuedSession;
    try {
      issued = await refresh(client, target.refreshToken);
    } catch (error) {
      if (isUnauthorized(error) && held === target) {
        end(target.signOut ? undefined : "expired");
      }
      throw error;
    }

    if (held !== target) throw new Error("The session has ended.");

    // What was read with another role may be outside what this one can see.
    const roleChanged =
      target.user !== null && target.user.role !== issued.user.role;
    const access = accept(target, issued);
    if (!target.signOut) {
      if (roleChanged) clearData();
      change({ status: "signed-in", user: issued.user });
    }
    return access;
  }

  // One renewal at a time, shared by everyone who needs it.
  function renew(target: HeldSession): Promise<AccessToken> {
    target.renewal ??= requestRenewal(target).finally(() => {
      target.renewal = null;
    });
    return target.renewal;
  }

  async function usableAccess(target: HeldSession): Promise<AccessToken> {
    return target.access &&
      target.access.expiresAt - now().getTime() >= RENEWAL_MARGIN_MS
      ? target.access
      : renew(target);
  }

  async function getAuthHeaders(): Promise<HeadersInit> {
    const target = held;
    if (!target || target.signOut) return {};

    const access = await usableAccess(target);
    return { Authorization: `Bearer ${access.value}` };
  }

  async function restore(): Promise<void> {
    const target = held;
    if (!target || target.access || target.signOut) return;

    if (snapshot.status !== "restoring") change({ status: "restoring" });
    try {
      await renew(target);
    } catch {
      if (held === target && snapshot.status === "restoring") {
        change({ status: "restore-failed" });
      }
    }
  }

  // A 401 may belong to a token that was just replaced, so only a refused
  // renewal ends the session. Nothing from here reaches the call that failed.
  async function check(target: HeldSession): Promise<void> {
    try {
      const access = await usableAccess(target);
      try {
        await getMe(client, access.value);
      } catch (error) {
        if (isUnauthorized(error) && held === target) await renew(target);
      }
    } catch {
      // A renewal that failed already ended the session, or keeps it.
    }
  }

  async function handleUnauthorized(): Promise<void> {
    const target = held;
    if (!target || target.signOut) return;

    target.check ??= check(target).finally(() => {
      target.check = null;
    });
    await target.check;
  }

  async function revoke(target: HeldSession): Promise<void> {
    await target.renewal?.catch(() => undefined);
    if (held !== target) return;

    try {
      await logout(client, target.refreshToken);
    } catch {
      // The browser is cleared even when the API could not be told.
    }
    if (held === target) end();
  }

  async function signOut(): Promise<void> {
    const target = held;
    if (!target) return;

    target.signOut ??= revoke(target);
    await target.signOut;
  }

  // Reads the person again, such as after the password was changed.
  async function refreshUser(): Promise<void> {
    const target = held;
    if (!target || target.signOut) return;

    const access = await usableAccess(target);
    const user = await getMe(client, access.value);
    if (held !== target) return;

    target.user = user;
    change({ status: "signed-in", user });
  }

  async function signIn(credentials: Credentials): Promise<SignInResult> {
    let issued: IssuedSession;
    try {
      issued = await login(client, credentials);
    } catch (error) {
      return isUnauthorized(error)
        ? attempts.recordRefusal(credentials.email)
        : "unavailable";
    }

    attempts.clear();
    held = hold(issued.refreshToken);
    accept(held, issued);
    clearData();
    change({ status: "signed-in", user: issued.user });
    return "signed-in";
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getAuthHeaders,
    restore,
    handleUnauthorized,
    refreshUser,
    signIn,
    tooManyAttemptsTimeLeft: attempts.messageTimeLeft,
    signOut,
  };
}

export type Session = ReturnType<typeof createSession>;
