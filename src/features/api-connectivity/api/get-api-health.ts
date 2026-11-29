import type { ApiClient } from "@/shared/lib/api/create-client";

import { apiHealthSchema } from "../types/api-health";

export const API_HEALTH_PATH = "health/live";

export function getApiHealth(client: ApiClient) {
  return client.request(API_HEALTH_PATH, { schema: apiHealthSchema });
}
