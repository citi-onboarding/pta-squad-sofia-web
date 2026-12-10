import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { FileBlock } from "@/features/historical-load/components/file-block";
import { LoadFilters } from "@/features/historical-load/components/load-filters";
import type { LoadFilter } from "@/features/historical-load/components/load-filters";
import { historyLoadQueryOptions } from "@/features/historical-load/queries/history-load-query";
import {
  explainedRows,
  ROW_LIMIT,
} from "@/features/historical-load/types/history-load";
import type { HistoryLoad } from "@/features/historical-load/types/history-load";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCount } from "@/shared/lib/count";
import { formatRecifeDate, formatRecifeDayTime } from "@/shared/lib/datetime";
import { EmptyState } from "@/shared/ui/empty-state";
import type { OrderStatusDisplay } from "@/shared/ui/order-status";
import { PageHeader } from "@/shared/ui/page-header";
import { StatusBadge } from "@/shared/ui/status-badge";

import { ReportFailed, ReportPage, ReportSkeleton } from "./report-states";

// The mark of a run that did not succeed.
function unfinished(status: string): OrderStatusDisplay | null {
  if (status === "SUCCEEDED") return null;
  if (status === "RUNNING") {
    return { label: "Carga em andamento", tone: "info" };
  }
  if (status === "FAILED") {
    return { label: "A última carga falhou", tone: "error" };
  }
  return { label: "Situação da última carga desconhecida", tone: "neutral" };
}

function Report({ load }: { load: HistoryLoad }) {
  const [filter, setFilter] = useState<LoadFilter>({
    file: "ALL",
    destination: "ALL",
  });
  const { startedAt } = load.run;
  const time = formatRecifeDayTime(startedAt).split(" ")[1] ?? "";
  const explained = explainedRows(load);
  const situation = unfinished(load.run.status);

  return (
    <>
      {situation ? <StatusBadge display={situation} /> : null}
      <p className="text-small text-muted">
        {`Última carga em ${formatRecifeDate(startedAt)} às ${time}. Rodar de novo com os mesmos arquivos dá o mesmo resultado.`}
      </p>
      <div className="flex flex-col gap-sm">
        <LoadFilters
          files={load.files.map(({ file }) => file)}
          value={filter}
          onChange={setFilter}
        />
        <p className="text-small text-muted">
          A linha conta a partir da primeira depois do cabeçalho.
        </p>
        {explained > ROW_LIMIT ? (
          <p className="text-small text-status-attention-ink">
            {`Mostrando as ${String(ROW_LIMIT)} primeiras de ${formatCount(explained)} linhas`}
          </p>
        ) : null}
      </div>
      {load.files
        .filter(({ file }) => filter.file === "ALL" || filter.file === file)
        .map((file) => (
          <FileBlock
            key={file.file}
            file={file}
            load={load}
            destination={filter.destination}
          />
        ))}
    </>
  );
}

// "Carga do histórico" (S3-09): what the last load did with each row.
export function HistoryLoadPage({ apiClient }: { apiClient: ApiClient }) {
  const { data, isError, refetch } = useQuery(
    historyLoadQueryOptions(apiClient),
  );

  return (
    <ReportPage>
      <PageHeader
        title="Carga do histórico"
        description="Clientes, pedidos e títulos de antes de 01/10/2026, das planilhas. Cada linha é conferida; a que tem problema vira pendência e o resto entra. Título de outubro de 2026 que também está no ERP: vale o ERP."
      />
      {isError ? (
        <ReportFailed onRetry={() => void refetch()} />
      ) : data === undefined ? (
        <ReportSkeleton />
      ) : data === null ? (
        <EmptyState
          title="A carga ainda não rodou"
          description="Rode o comando na API; o resultado aparece aqui."
          action={
            <code className="rounded-md bg-fill px-md py-sm font-mono text-body text-primary">
              pnpm history:load
            </code>
          }
        />
      ) : (
        <Report load={data} />
      )}
    </ReportPage>
  );
}
