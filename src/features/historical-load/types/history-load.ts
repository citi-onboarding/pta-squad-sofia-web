import { z } from "zod";

// Mirrors the API (add-admin-run-reports). Not strict: it may add fields.
const count = z.number().int().nonnegative();
const destination = z.enum(["PENDING", "DISCARDED"]);

export const historyLoadSchema = z.object({
  run: z.object({
    id: z.string(),
    status: z.string(),
    startedAt: z.iso.datetime({ offset: true }),
    finishedAt: z.iso.datetime({ offset: true }).nullable(),
    exportedOn: z.iso.date(),
  }),
  files: z.array(
    z.object({
      file: z.string(),
      rows: count,
      loaded: count,
      corrected: count,
      discarded: count,
      pending: count,
    }),
  ),
  ruleImpacts: z.record(
    z.string(),
    z.object({ rows: count, cents: z.number().int() }),
  ),
  reasons: z.array(
    z.object({
      file: z.string(),
      destination,
      reason: z.string().nullable(),
      count,
    }),
  ),
  rows: z.array(
    z.object({
      file: z.string(),
      rowPosition: z.number().int().positive(),
      destination,
      reason: z.string().nullable(),
      originalRow: z.record(z.string(), z.unknown()),
    }),
  ),
});

export type HistoryLoad = z.infer<typeof historyLoadSchema>;
export type LoadFile = HistoryLoad["files"][number];
export type LoadRow = HistoryLoad["rows"][number];
export type Destination = LoadRow["destination"];

// The API lists at most this many pending and discarded rows.
export const ROW_LIMIT = 500;

export const pendingRows = (load: HistoryLoad) =>
  load.files.reduce((sum, file) => sum + file.pending, 0);

// The rows that did not enter: what the list of rows holds, before the cut.
export const explainedRows = (load: HistoryLoad) =>
  load.files.reduce((sum, file) => sum + file.discarded + file.pending, 0);
