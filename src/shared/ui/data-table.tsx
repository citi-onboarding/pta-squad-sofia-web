import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { EmptyState } from "./empty-state";
import type { EmptyStateProps } from "./empty-state";
import { Skeleton } from "./skeleton";

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  render: (row: Row) => ReactNode;
  align?: "left" | "right";
  secondary?: boolean;
  // Only in the first column: drawn in its cell after the row button, for a
  // control of the row that must not sit inside that button.
  after?: (row: Row) => ReactNode;
};

export type DataTableProps<Row> = {
  caption: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row) => string;
  emptyState: EmptyStateProps;
  loading?: boolean;
  onRowClick?: (row: Row) => void;
  // Below 1024 px, no space after the last shown column even when hidden
  // columns follow it. Off by default.
  flushEndWhenNarrow?: boolean;
};

const MAX_ROWS = 50;
const LOADING_ROWS = ["1", "2", "3", "4", "5"];
const CONTROLS =
  'a, button, input, select, textarea, label, summary, [tabindex], [contenteditable="true"], [role="button"], [role="link"]';

const TEXT_CLASSES = {
  // A value never breaks inside the number.
  value: "text-right tabular-nums whitespace-nowrap",
  // The main column takes the squeeze down to 96px; below that, the table
  // scrolls sideways in its own area.
  main: "text-left min-w-24 wrap-anywhere",
  // Other words break only when one alone is wider than the cell.
  other: "text-left wrap-break-word",
} as const;

const isHiddenWhenNarrow = <Row,>(
  { secondary }: DataTableColumn<Row>,
  index: number,
) => secondary === true && index > 0;

function columnClasses<Row>(
  columns: DataTableColumn<Row>[],
  index: number,
  flushEndWhenNarrow = false,
) {
  const column = columns[index]!;
  // The main column holds the keyboard access to the row, so it never hides.
  const isMain = index === 0;
  const kind = column.align === "right" ? "value" : isMain ? "main" : "other";
  const hidden = isHiddenWhenNarrow(column, index)
    ? "max-desktop-sm:hidden"
    : "";
  // Below 1024 px the last shown column keeps no space after it, as the last
  // column does, even when hidden columns follow it.
  const lastShown = columns.findLastIndex(
    (candidate, position) => !isHiddenWhenNarrow(candidate, position),
  );
  const edge =
    flushEndWhenNarrow && index === lastShown ? "max-desktop-sm:pr-0" : "";

  return `${TEXT_CLASSES[kind]} ${hidden} ${edge}`;
}

// A second click of a double click, or Enter held down, chooses nothing new.
function isRepeatedClick(event: MouseEvent) {
  return event.detail > 1;
}

function ignoreHeldKey(event: KeyboardEvent) {
  if (event.repeat) {
    event.preventDefault();
  }
}

type TableRowProps<Row> = Pick<
  DataTableProps<Row>,
  "columns" | "onRowClick" | "flushEndWhenNarrow"
> & {
  row: Row;
};

function TableRow<Row>({
  row,
  columns,
  onRowClick,
  flushEndWhenNarrow,
}: TableRowProps<Row>) {
  function open(event: MouseEvent) {
    if (!isRepeatedClick(event)) {
      onRowClick?.(row);
    }
  }

  function openFromRow(event: MouseEvent<HTMLTableRowElement>) {
    const isControl = (event.target as Element).closest(CONTROLS) !== null;
    const isSelectingText = window.getSelection()?.toString() !== "";

    if (!isControl && !isSelectingText) {
      open(event);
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
        const className = `border-b border-rule py-md pr-md align-top last:pr-0 ${columnClasses(columns, index, flushEndWhenNarrow)}`;

        if (index > 0) {
          return (
            <td
              key={column.key}
              className={`${column.align === "right" ? "text-body-strong text-primary" : "text-body text-ink"} ${className}`}
            >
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
                onKeyDown={ignoreHeldKey}
                onClick={open}
              >
                {column.render(row)}
              </button>
            ) : (
              column.render(row)
            )}
            {column.after?.(row)}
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
  flushEndWhenNarrow,
}: DataTableProps<Row>) {
  if (!loading && rows.length === 0) {
    return <EmptyState {...emptyState} />;
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse"
          aria-busy={loading || undefined}
        >
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`border-b-2 border-primary pr-md pb-2.5 text-eyebrow text-muted last:pr-0 ${columnClasses(columns, index, flushEndWhenNarrow)}`}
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
                    {columns.map((column, index) => (
                      <td
                        key={column.key}
                        className={`border-b border-rule py-md pr-md last:pr-0 ${columnClasses(columns, index, flushEndWhenNarrow)}`}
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
                      flushEndWhenNarrow={flushEndWhenNarrow}
                    />
                  ))}
          </tbody>
        </table>
      </div>
      {!loading && rows.length > MAX_ROWS ? (
        <p className="mt-md text-small text-muted">
          Mostrando {MAX_ROWS} de {rows.length}. Refine a busca para ver os
          demais.
        </p>
      ) : null}
    </>
  );
}
