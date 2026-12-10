import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  JobRunsTable,
  SyncRunsTable,
} from "@/features/erp-sync/components/runs-tables";
import { syncRunsQueryOptions } from "@/features/erp-sync/queries/sync-runs-query";
import {
  JOB_RUN_LIMIT,
  someJobIsCut,
  SYNC_RUN_LIMIT,
} from "@/features/erp-sync/types/sync-runs";
import type { SyncRuns } from "@/features/erp-sync/types/sync-runs";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatRecifeDayTime } from "@/shared/lib/datetime";
import { PageHeader } from "@/shared/ui/page-header";
import { Section } from "@/shared/ui/section";

import { ReportFailed, ReportPage, ReportSkeleton } from "./report-states";

function Cut({ children }: { children: string }) {
  return <p className="mb-md text-small text-muted">{children}</p>;
}

function Runs({ runs }: { runs: SyncRuns }) {
  const [onlyFailures, setOnlyFailures] = useState(false);
  const shown = <Row extends { status: string }>(list: Row[]) =>
    onlyFailures ? list.filter((run) => run.status === "FAILED") : list;

  return (
    <>
      <Section
        title="Histórico de rodadas"
        action={
          <button
            type="button"
            aria-pressed={onlyFailures}
            className="min-h-11 rounded-pill bg-fill px-md text-label text-primary hover:bg-rule focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:text-on-primary"
            onClick={() => setOnlyFailures(!onlyFailures)}
          >
            Só falhas
          </button>
        }
      >
        {runs.syncRuns.length >= SYNC_RUN_LIMIT && (
          <Cut>{`As ${String(SYNC_RUN_LIMIT)} mais recentes`}</Cut>
        )}
        <SyncRunsTable
          runs={shown(runs.syncRuns)}
          onlyFailures={onlyFailures}
        />
      </Section>
      <Section title="Jobs">
        {someJobIsCut(runs.jobRuns) && (
          <Cut>{`As ${String(JOB_RUN_LIMIT)} mais recentes de cada rotina`}</Cut>
        )}
        <JobRunsTable runs={shown(runs.jobRuns)} onlyFailures={onlyFailures} />
      </Section>
    </>
  );
}

function lastRun(data: SyncRuns | undefined) {
  if (data === undefined) return undefined;
  return data.lastSuccessAt
    ? `Última rodada que deu certo: ${formatRecifeDayTime(data.lastSuccessAt)}`
    : "Ainda não houve rodada completa que deu certo";
}

// "Sincronização com o ERP" (S3-09): the record of the runs.
export function ErpSyncPage({ apiClient }: { apiClient: ApiClient }) {
  const { data, isError, refetch } = useQuery(syncRunsQueryOptions(apiClient));

  return (
    <ReportPage>
      <PageHeader
        eyebrow={lastRun(data)}
        title="Sincronização com o ERP"
        description="A cada hora o portal busca no ERP só o que mudou. Toda madrugada confere tudo."
      />
      {isError ? (
        <ReportFailed onRetry={() => void refetch()} />
      ) : data === undefined ? (
        <ReportSkeleton />
      ) : (
        <Runs runs={data} />
      )}
    </ReportPage>
  );
}
