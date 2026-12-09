import { z } from "zod";

import { parseAbsolute } from "@/shared/lib/datetime";

const KEY = "distrilux.login-attempts";
const MAX_ATTEMPTS = 5;
const MESSAGE_DURATION_MS = 15 * 60 * 1000;

const storedAttemptsSchema = z.object({
  emailHash: z.string(),
  count: z.number().int().positive(),
  fifthRefusalAt: z.iso.datetime().nullable(),
});

type StoredAttempts = z.infer<typeof storedAttemptsSchema>;

// SHA-256. It does not exist outside secure contexts.
export type Digest = (data: Uint8Array<ArrayBuffer>) => Promise<ArrayBuffer>;

type LoginAttemptsOptions = {
  storage: Storage | undefined;
  now: () => Date;
  digest: Digest | undefined;
};

async function hashOf(email: string, digest: Digest) {
  const normalized = email.trim().toLowerCase();
  const hash = await digest(new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

// Only chooses the message of the sign-in page. The API is what locks.
export function createLoginAttempts({
  storage,
  now,
  digest,
}: LoginAttemptsOptions) {
  function read(): StoredAttempts | null {
    const value = storage?.getItem(KEY) ?? null;
    if (value === null) return null;

    try {
      return storedAttemptsSchema.parse(JSON.parse(value));
    } catch {
      return null;
    }
  }

  function timeLeft({ fifthRefusalAt }: StoredAttempts) {
    if (fifthRefusalAt === null) return null;
    const end = parseAbsolute(fifthRefusalAt) + MESSAGE_DURATION_MS;
    return Math.max(end - now().getTime(), 0);
  }

  function messageTimeLeft(): number {
    const stored = read();
    return (stored && timeLeft(stored)) ?? 0;
  }

  function countOf(emailHash: string): StoredAttempts {
    const stored = read();

    return stored && stored.emailHash === emailHash && timeLeft(stored) !== 0
      ? stored
      : { emailHash, count: 0, fifthRefusalAt: null };
  }

  async function recordRefusal(
    email: string,
  ): Promise<"refused" | "too-many-attempts"> {
    if (!storage || !digest) return "refused";

    try {
      const previous = countOf(await hashOf(email, digest));
      const count = Math.min(previous.count + 1, MAX_ATTEMPTS);
      const fifthRefusalAt =
        count < MAX_ATTEMPTS
          ? null
          : (previous.fifthRefusalAt ?? now().toISOString());

      storage.setItem(
        KEY,
        JSON.stringify({
          emailHash: previous.emailHash,
          count,
          fifthRefusalAt,
        }),
      );
      return fifthRefusalAt === null ? "refused" : "too-many-attempts";
    } catch {
      // Without a hash or storage nothing is counted.
      return "refused";
    }
  }

  function clear() {
    try {
      storage?.removeItem(KEY);
    } catch {
      // Blocked storage: there is nothing to remove.
    }
  }

  return { recordRefusal, messageTimeLeft, clear };
}
