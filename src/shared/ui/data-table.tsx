import type { MouseEvent, ReactNode } from "react";

import { EmptyState } from "./empty-state";
import type { EmptyStateProps } from "./empty-state";
import { Skeleton } from "./skeleton";

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  render: (row: Row) => ReactNode;
  align?: "left" | "right";
  secondary?: boolean;
};

export type DataTableProps<Row> = {
  caption: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row) => string;
  emptyState: EmptyStateProps;
  loading?: boolean;
  onRowClick?: (row: Row) => void;
};

const MAX_ROWS = 50;
const LOADING_ROWS = ["1", "2", "3", "4", "5"];
const CONTROLS = "a, button, input, select, textarea, label";

function columnClasses<Row>({ align, secondary }: DataTableColumn<Row>) {
  const alignment = align === "right" ? "text-right tabular-nums" : "text-left";

  return `${alignment} ${secondary ? "max-md:hidden" : ""}`;
}

type TableRowProps<Row> = Pick<
  DataTableProps<Row>,
  "columns" | "onRowClick"
> & {
  row: Row;
};

function TableRow<Row>({ row, columns, onRowClick }: TableRowProps<Row>) {
  function openFromRow(event: MouseEvent<HTMLTableRowElement>) {
    const isControl = (event.target as Element).closest(CONTROLS) !== null;
    const isSelectingText = window.getSelection()?.toString() !== "";

    if (!isControl && !isSelectingText) {
      onRowClick?.(row);
    }
  }

  return (
    <tr
      className={
        onRowClick
          ? "cursor-pointer transition duration-quick ease-quick hover:bg-fill-subtle"
          : undefined
      }
      onClick={onRowClick ? openFromRow : undefined}
    >
      {columns.map((column, index) => {
        const className = `border-b border-rule py-md pr-md align-top wrap-anywhere last:pr-0 ${columnClasses(column)}`;

        if (index > 0) {
          return (
            <td key={column.key} className={`text-body text-ink ${className}`}>
              {column.render(row)}
            </td>
          );
        }

        return (
          <th
            key={column.key}
            scope="row"
            className={`text-body-strong text-primary ${className}`}
          >
            {onRowClick ? (
              // The button is the keyboard focus of the row and fills its cell.
              <button
                type="button"
                className="-my-md w-full cursor-pointer py-md text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                onClick={() => onRowClick(row)}
              >
                {column.render(row)}
              </button>
            ) : (
              column.render(row)
            )}
          </th>
        );
      })}
    </tr>
  );
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  emptyState,
  loading = false,
  onRowClick,
}: DataTableProps<Row>) {
  if (!loading && rows.length === 0) {
    return <EmptyState {...emptyState} />;
  }

  return (
    <>
      <table
        className="w-full border-collapse"
        aria-busy={loading || undefined}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`border-b-2 border-primary pr-md pb-2.5 text-eyebrow text-muted uppercase last:pr-0 ${columnClasses(column)}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? LOADING_ROWS.map((row) => (
                <tr key={row}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`border-b border-rule py-md pr-md last:pr-0 ${columnClasses(column)}`}
                    >
                      <Skeleton />
                    </td>
                  ))}
                </tr>
              ))
            : rows
                .slice(0, MAX_ROWS)
                .map((row) => (
                  <TableRow
                    key={getRowKey(row)}
                    row={row}
                    columns={columns}
                    onRowClick={onRowClick}
                  />
                ))}
        </tbody>
      </table>
      {!loading && rows.length > MAX_ROWS ? (
        <p className="mt-md text-small text-muted">
          Mostrando {MAX_ROWS} de {rows.length}. Refine a busca para ver os
          demais.
        </p>
      ) : null}
    </>
  );
}
