import type { ApiClient } from "@/shared/lib/api/create-client";

import { requestSession } from "./request-session";

export function refresh(client: ApiClient, refreshToken: string) {
  return requestSession(client, "api/v1/auth/refresh", { refreshToken });
}
