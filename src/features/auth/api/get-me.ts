import type { ApiClient } from "@/shared/lib/api/create-client";

import { sessionUserSchema } from "../types/session";

export function getMe(client: ApiClient, accessToken: string) {
  return client.request("api/v1/auth/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
    schema: sessionUserSchema,
  });
}
