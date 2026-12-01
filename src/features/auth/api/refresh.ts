import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";

import { issuedSessionSchema } from "../types/session";
import type { IssuedSession } from "../types/session";
import { AuthContractError } from "./auth-contract-error";

export async function refresh(
  client: ApiClient,
  refreshToken: string,
): Promise<IssuedSession> {
  try {
    return await client.request("api/v1/auth/refresh", {
      method: "POST",
      body: { refreshToken },
      schema: issuedSessionSchema,
    });
  } catch (error) {
    if (error instanceof ApiContractError) throw new AuthContractError();
    throw error;
  }
}
