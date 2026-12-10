import type { ApiClient } from "@/shared/lib/api/create-client";

import { auditEventListSchema } from "../types/audit-event";

// The API sends the 200 most recent events, newest first; the portal keeps
// that order.
export async function listAuditEvents(client: ApiClient, signal?: AbortSignal) {
  const { events } = await client.request("api/v1/admin/audit-events", {
    schema: auditEventListSchema,
    signal,
  });
  return events;
}
