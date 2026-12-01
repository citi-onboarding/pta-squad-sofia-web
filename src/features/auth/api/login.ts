import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";

import { issuedSessionSchema } from "../types/session";
import type { IssuedSession } from "../types/session";
import { AuthContractError } from "./auth-contract-error";

export type Credentials = {
  email: string;
  password: string;
};

export async function login(
  client: ApiClient,
  { email, password }: Credentials,
): Promise<IssuedSession> {
  try {
    return await client.request("api/v1/auth/login", {
      method: "POST",
      body: { email, password },
      schema: issuedSessionSchema,
    });
  } catch (error) {
    if (error instanceof ApiContractError) throw new AuthContractError();
    throw error;
  }
}
