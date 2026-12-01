import type { ApiClient } from "@/shared/lib/api/create-client";

import { requestSession } from "./request-session";

export type Credentials = {
  email: string;
  password: string;
};

export function login(client: ApiClient, { email, password }: Credentials) {
  return requestSession(client, "api/v1/auth/login", { email, password });
}
