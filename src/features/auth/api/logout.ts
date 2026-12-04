import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

export function logout(client: ApiClient, refreshToken: string) {
  return client.request("api/v1/auth/logout", {
    method: "POST",
    body: { refreshToken },
    schema: z.undefined(),
  });
}
