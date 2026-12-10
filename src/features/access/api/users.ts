import type { ApiClient } from "@/shared/lib/api/create-client";

import { userListSchema, userSchema } from "../types/user";
import type { NewUser, UserChanges } from "../types/user";

const USERS_PATH = "api/v1/users";

export async function listUsers(client: ApiClient, signal?: AbortSignal) {
  const { users } = await client.request(USERS_PATH, {
    schema: userListSchema,
    signal,
  });
  return users;
}

export function createUser(client: ApiClient, body: NewUser) {
  return client.request(USERS_PATH, {
    method: "POST",
    body,
    schema: userSchema,
  });
}

export function updateUser(
  client: ApiClient,
  userId: string,
  changes: UserChanges,
) {
  return client.request(`${USERS_PATH}/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: changes,
    schema: userSchema,
  });
}

export function setTemporaryPassword(
  client: ApiClient,
  userId: string,
  password: string,
) {
  return client.request(
    `${USERS_PATH}/${encodeURIComponent(userId)}/temporary-password`,
    { method: "POST", body: { password }, schema: userSchema },
  );
}
