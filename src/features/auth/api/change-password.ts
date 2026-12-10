import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

export type PasswordChange = {
  currentPassword: string;
  newPassword: string;
};

// The API answers 204 with no body.
export function changePassword(client: ApiClient, body: PasswordChange) {
  return client.request("api/v1/auth/password", {
    method: "POST",
    body,
    schema: z.undefined(),
  });
}
