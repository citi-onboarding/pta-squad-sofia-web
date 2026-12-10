import type { Destination } from "../types/history-load";

export type LoadFilter = { file: string; destination: Destination | "ALL" };

const SELECT =
  "min-h-11 min-w-0 max-w-full rounded-pill border border-line bg-surface px-md text-small text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type LoadFiltersProps = {
  files: readonly string[];
  value: LoadFilter;
  onChange: (value: LoadFilter) => void;
};

export function LoadFilters({ files, value, onChange }: LoadFiltersProps) {
  return (
    <div className="flex flex-wrap gap-sm">
      <label className="flex max-w-full min-w-0">
        <span className="sr-only">Arquivo</span>
        <select
          className={SELECT}
          value={value.file}
          onChange={(event) => onChange({ ...value, file: event.target.value })}
        >
          <option value="ALL">Todos os arquivos</option>
          {files.map((file) => (
            <option key={file} value={file}>
              {file}
            </option>
          ))}
        </select>
      </label>
      <label className="flex max-w-full min-w-0">
        <span className="sr-only">Destino</span>
        <select
          className={SELECT}
          value={value.destination}
          onChange={(event) =>
            onChange({
              ...value,
              destination: event.target.value as LoadFilter["destination"],
            })
          }
        >
          <option value="ALL">Pendentes e descartadas</option>
          <option value="PENDING">Pendentes</option>
          <option value="DISCARDED">Descartadas</option>
        </select>
      </label>
    </div>
  );
}
