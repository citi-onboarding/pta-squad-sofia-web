import { z } from "zod";

import { parseAbsolute } from "@/shared/lib/datetime";

const KEY = "distrilux.session";

// The API refuses longer tokens with 400, which would never end the session.
const MAX_TOKEN_LENGTH = 512;

const storedSessionSchema = z.object({
  refreshToken: z.string().min(1).max(MAX_TOKEN_LENGTH),
  refreshTokenExpiresAt: z.iso.datetime(),
});

export type StoredSession = z.infer<typeof storedSessionSchema>;

type SessionStorageOptions = {
  // Missing, or throwing on every access, where the browser blocks it.
  storage: Storage | undefined;
  now: () => Date;
};

export function createSessionStorage({ storage, now }: SessionStorageOptions) {
  function clear() {
    try {
      storage?.removeItem(KEY);
    } catch {
      // Blocked storage: there is nothing to remove.
    }
  }

  function read(): StoredSession | null {
    try {
      const value = storage?.getItem(KEY) ?? null;
      if (value === null) return null;

      const stored = storedSessionSchema.parse(JSON.parse(value));
      if (parseAbsolute(stored.refreshTokenExpiresAt) > now().getTime()) {
        return stored;
      }
    } catch {
      // Blocked or malformed: treated as no session.
    }

    clear();
    return null;
  }

  function write({ refreshToken, refreshTokenExpiresAt }: StoredSession) {
    try {
      storage?.setItem(
        KEY,
        JSON.stringify({ refreshToken, refreshTokenExpiresAt }),
      );
    } catch {
      // Blocked storage: the session lasts until the page is reloaded.
    }
  }

  return { read, write, clear };
}
