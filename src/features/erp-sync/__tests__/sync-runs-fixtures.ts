export const API_URL = "http://localhost:3001";
export const SYNC_RUNS_URL = `${API_URL}/api/v1/admin/sync-runs`;

export const ERP_DOWN = "The ERP is unavailable (503).";

export function syncRun(
  entity: string,
  startedAt: string,
  status = "SUCCEEDED",
) {
  const failed = status === "FAILED";
  return {
    entity,
    status,
    startedAt,
    finishedAt: new Date(Date.parse(startedAt) + 60_000).toISOString(),
    recordsRead: failed ? 0 : 312,
    recordsWritten: failed ? 0 : 18,
    errorMessage: failed ? ERP_DOWN : null,
  };
}

export function syncRuns() {
  return {
    lastSuccessAt: "2026-12-10T17:02:00.000Z" as string | null,
    syncRuns: [
      syncRun("products", "2026-12-10T17:00:00.000Z", "FAILED"),
      syncRun("customers", "2026-12-10T16:00:00.000Z"),
    ],
    jobRuns: [
      {
        jobName: "erp-reconcile",
        status: "FAILED",
        origin: "SCHEDULED",
        startedAt: "2026-12-10T14:30:00.000Z",
        finishedAt: "2026-12-10T14:31:00.000Z",
        errorMessage: ERP_DOWN as string | null,
      },
      {
        jobName: "stuck-sending-orders",
        status: "SUCCEEDED",
        origin: "MANUAL",
        startedAt: "2026-12-10T14:00:00.000Z",
        finishedAt: null,
        errorMessage: null,
      },
    ],
  };
}
