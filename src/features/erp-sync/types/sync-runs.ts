import { z } from "zod";

// Mirrors the API (add-admin-run-reports). Statuses stay open: one the portal
// does not know is shown neutral, not refused.
const instant = z.iso.datetime({ offset: true });

const run = {
  status: z.string(),
  startedAt: instant,
  finishedAt: instant.nullable(),
  errorMessage: z.string().nullable(),
};

export const syncRunsSchema = z.object({
  lastSuccessAt: instant.nullable(),
  syncRuns: z.array(
    z.object({
      ...run,
      entity: z.string(),
      recordsRead: z.number().int().nonnegative(),
      recordsWritten: z.number().int().nonnegative(),
    }),
  ),
  jobRuns: z.array(
    z.object({ ...run, jobName: z.string(), origin: z.string() }),
  ),
});

export type SyncRuns = z.infer<typeof syncRunsSchema>;
export type SyncRun = SyncRuns["syncRuns"][number];
export type JobRun = SyncRuns["jobRuns"][number];

// The API sends at most this many runs of each list.
export const RUN_LIMIT = 50;

// The failure to warn about: the latest finished run of some data kind is a
// failure. The kinds run one after another, so looking only at the newest run
// would hide the failure of an earlier one. The list comes newest first.
export function failedSync(runs: readonly SyncRun[]): SyncRun | undefined {
  const latest = new Map<string, SyncRun>();
  for (const item of runs) {
    if (item.status !== "RUNNING" && !latest.has(item.entity)) {
      latest.set(item.entity, item);
    }
  }
  return [...latest.values()].find((item) => item.status === "FAILED");
}
