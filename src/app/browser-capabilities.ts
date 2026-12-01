import type { Digest } from "@/features/auth/session/login-attempts";

// Privacy settings can refuse even the access to the property.
export function browserStorage(): Storage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

// Only secure contexts (HTTPS or localhost) have it, whatever the types say.
export function browserDigest(): Digest | undefined {
  const subtle = (globalThis.crypto as Partial<Crypto> | undefined)?.subtle;
  return subtle && ((data) => subtle.digest("SHA-256", data));
}
