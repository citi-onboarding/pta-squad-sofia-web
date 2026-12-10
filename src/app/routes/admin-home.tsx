import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { errorLabel } from "@/features/erp-sync/components/error-label";
import { syncRunsQueryOptions } from "@/features/erp-sync/queries/sync-runs-query";
import { failedSync } from "@/features/erp-sync/types/sync-runs";
import type { SyncRuns } from "@/features/erp-sync/types/sync-runs";
import { historyLoadQueryOptions } from "@/features/historical-load/queries/history-load-query";
import { pendingRows } from "@/features/historical-load/types/history-load";
import type { HistoryLoad } from "@/features/historical-load/types/history-load";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { countOf } from "@/shared/lib/count";
import { formatRecifeDayTime } from "@/shared/lib/datetime";
import { PageHeader } from "@/shared/ui/page-header";

import { useSessionUser } from "../session-user";
import { MenuIcon } from "./menu-icon";
import { ReportFailed, ReportSkeleton } from "./report-states";

const LOAD_PATH = "/carga-do-historico";
const SYNC_PATH = "/sincronizacao";
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const today = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "numeric",
  month: "long",
});

type Task = {
  path: string;
  title: string;
  text: string;
  linkName: string;
  circle: string;
};

// An untranslated message already ends with its period.
const sentence = (text: string) => (text.endsWith(".") ? text : `${text}.`);

function tasksOf(load: HistoryLoad | null, sync: SyncRuns): Task[] {
  const tasks: Task[] = [];
  const failure = failedSync(sync.syncRuns);
  if (failure) {
    const since = sync.lastSuccessAt
      ? `Última sincronização que deu certo: ${formatRecifeDayTime(sync.lastSuccessAt)}.`
      : "Nenhuma sincronização completa ainda.";
    tasks.push({
      path: SYNC_PATH,
      title: "Sincronização com falha",
      text: failure.errorMessage
        ? `${since} Última falha: ${sentence(errorLabel(failure.errorMessage))}`
        : since,
      linkName: "Ver sincronização",
      circle: "bg-status-error-soft text-status-error-ink",
    });
  }
  const pending = load ? pendingRows(load) : 0;
  if (load && pending > 0) {
    tasks.push({
      path: LOAD_PATH,
      title: "Pendências da carga",
      text: `${countOf(pending, "linha", "linhas")} para conferir em ${String(load.files.length)} arquivos.`,
      linkName: "Ver pendências da carga",
      circle: "bg-accent-tint text-primary",
    });
  }
  return tasks;
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex flex-wrap items-center gap-md border-b border-rule py-md">
      <span
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-pill ${task.circle}`}
      >
        <MenuIcon path={task.path} />
      </span>
      <div className="flex min-w-40 flex-1 flex-col wrap-anywhere">
        <p className="text-body-strong text-primary">{task.title}</p>
        <p className="text-small text-muted">{task.text}</p>
      </div>
      <Link
        to={task.path}
        aria-label={task.linkName}
        className={`inline-flex min-h-11 items-center rounded-pill bg-fill px-5 text-body-strong text-primary hover:bg-rule ${FOCUS}`}
      >
        Ver
      </Link>
    </li>
  );
}

function Needs({ tasks }: { tasks: Task[] }) {
  return tasks.length === 0 ? (
    <p className="text-body text-muted">Tudo em dia.</p>
  ) : (
    <ul>
      {tasks.map((task) => (
        <TaskRow key={task.title} task={task} />
      ))}
    </ul>
  );
}

const countLabel = (count: number) =>
  count === 0 ? "nada pendente" : count === 1 ? "item" : "itens";

function Shortcut(props: { path: string; title: string; detail: string }) {
  return (
    <Link
      to={props.path}
      className={`flex min-w-0 flex-col gap-lg border-t-2 border-primary pt-5 ${FOCUS}`}
    >
      <span className="text-eyebrow text-muted">{props.title}</span>{" "}
      <span className="text-body text-muted">
        {props.detail} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

function lastLoad(load: HistoryLoad | null | undefined) {
  if (load === undefined) return "Ver o relatório";
  if (load === null) return "Ainda não rodou";
  return `Última em ${formatRecifeDayTime(load.run.startedAt).replace(" ", ", ")}`;
}

// "Início" of the administrator (S3-09): what needs attention, then the two
// screens. It composes both features, which do not know each other.
export function AdminHome({ apiClient }: { apiClient: ApiClient }) {
  const { name } = useSessionUser();
  const load = useQuery(historyLoadQueryOptions(apiClient));
  const sync = useQuery(syncRunsQueryOptions(apiClient));
  const failed = load.isError || sync.isError;
  // Nothing is "in order" before both answers arrive.
  const tasks =
    !failed && load.data !== undefined && sync.data !== undefined
      ? tasksOf(load.data, sync.data)
      : undefined;
  const lastSync = sync.data?.lastSuccessAt
    ? `Última que deu certo: ${formatRecifeDayTime(sync.data.lastSuccessAt)}`
    : "Ver as rodadas";

  return (
    <main className="flex flex-col gap-2xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        variant="entry"
        eyebrow={`${name} · ${today.format(new Date())}`}
        title="Início"
      />
      <section
        aria-labelledby="needs-you"
        className="grid gap-md border-t-2 border-primary pt-5 desktop-sm:grid-cols-4"
      >
        <div className="flex flex-col gap-sm">
          <h2 id="needs-you" className="text-title text-primary">
            Precisa de você
          </h2>
          {tasks ? (
            <div>
              <p className="flex items-center gap-md text-display-mobile text-primary">
                <span aria-hidden="true" className="size-3 bg-accent" />
                {tasks.length}
              </p>
              <p className="text-small text-muted">
                {countLabel(tasks.length)}
              </p>
            </div>
          ) : null}
        </div>
        <div className="min-w-0 desktop-sm:col-span-3">
          {failed ? (
            <ReportFailed
              onRetry={() => {
                if (load.isError) void load.refetch();
                if (sync.isError) void sync.refetch();
              }}
            />
          ) : tasks ? (
            <Needs tasks={tasks} />
          ) : (
            <ReportSkeleton />
          )}
        </div>
      </section>
      <div className="grid gap-lg tablet:grid-cols-2">
        <Shortcut
          path={LOAD_PATH}
          title="Carga do histórico"
          detail={lastLoad(load.data)}
        />
        <Shortcut
          path={SYNC_PATH}
          title="Sincronização com o ERP"
          detail={lastSync}
        />
      </div>
    </main>
  );
}
