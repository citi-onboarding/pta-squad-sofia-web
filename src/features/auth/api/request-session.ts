import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";

import { issuedSessionSchema } from "../types/session";
import type { IssuedSession } from "../types/session";
import { AuthContractError } from "./auth-contract-error";

// Shared by sign-in and renewal, whose answers hold tokens: a contract error
// never leaves here with the response body.
export async function requestSession(
  client: ApiClient,
  path: string,
  body: unknown,
): Promise<IssuedSession> {
  try {
    return await client.request(path, {
      method: "POST",
      body,
      schema: issuedSessionSchema,
    });
  } catch (error) {
    if (error instanceof ApiContractError) throw new AuthContractError();
    throw error;
  }
}
