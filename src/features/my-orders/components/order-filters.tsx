import { useEffect, useId, useState } from "react";

import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { ORDER_STATUSES } from "@/shared/ui/order-status";

import { canSeeAllOrders } from "../lib/order-access";
import type { OrderScope, OrderViewer, Seller } from "../types/my-orders";

// The same pause and minimum length as the S2-05 customer search.
export const CUSTOMER_PAUSE_MS = 300;
export const MIN_CUSTOMER_LENGTH = 2;

export type OrderFiltersProps = {
  customer?: string;
  status?: string;
  // Called after the pause; undefined when the text is shorter than 2 letters.
  onCustomerChange: (customer: string | undefined) => void;
  onStatusChange: (status: string | undefined) => void;
  // S3-15: the manager and finance see every seller; with onScopeChange they
  // may also switch to their own. The seller never does.
  viewer?: OrderViewer;
  scope?: OrderScope;
  sellerId?: string;
  from?: string;
  to?: string;
  // Undefined while the list comes.
  sellers?: Seller[];
  sellersFailed?: boolean;
  onScopeChange?: (scope: OrderScope) => void;
  onSellerChange?: (sellerId: string | undefined) => void;
  onFromChange?: (from: string | undefined) => void;
  onToChange?: (to: string | undefined) => void;
};

const FIELD =
  "h-12.5 w-full rounded-md border border-field-border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:border-primary focus:shadow-focus-ring tablet:text-body";

export function OrderFilters({
  customer = "",
  status = "",
  onCustomerChange,
  onStatusChange,
  viewer,
  scope = "all",
  ...allOrders
}: OrderFiltersProps) {
  const customerId = useId();
  const statusId = useId();
  const [text, setText] = useState(customer);
  const paused = useDebouncedValue(text.trim(), CUSTOMER_PAUSE_MS);
  const typed = paused.length >= MIN_CUSTOMER_LENGTH ? paused : "";

  useEffect(() => {
    if (typed !== customer) onCustomerChange(typed || undefined);
    // Only what the person typed changes the filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const seeAll = canSeeAllOrders(viewer);

  return (
    <div className="flex flex-col gap-md">
      {seeAll && allOrders.onScopeChange ? (
        <ScopeToggle
          scope={scope}
          onChange={(next) => allOrders.onScopeChange?.(next)}
        />
      ) : null}
      <div className="grid gap-md tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-sm">
          <label htmlFor={customerId} className="text-label text-primary">
            Cliente
          </label>
          <input
            id={customerId}
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Nome ou código"
            autoComplete="off"
            className={FIELD}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-sm">
          <label htmlFor={statusId} className="text-label text-primary">
            Status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value || undefined)
            }
            className={FIELD}
          >
            <option value="">Todos os status</option>
            {Object.entries(ORDER_STATUSES).map(([code, { label }]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {seeAll && scope === "all" ? <SellerAndPeriod {...allOrders} /> : null}
    </div>
  );
}

const TOGGLE =
  "min-h-11 flex-1 rounded-md px-md text-label transition duration-quick ease-quick tablet:flex-none";

// Two buttons, not tabs (decision of 2026-12-11).
function ScopeToggle({
  scope,
  onChange,
}: {
  scope: OrderScope;
  onChange: (scope: OrderScope) => void;
}) {
  const options: [OrderScope, string][] = [
    ["all", "Todos os vendedores"],
    ["mine", "Os meus"],
  ];

  return (
    <div
      role="group"
      aria-label="Visão"
      className="flex gap-xs self-stretch rounded-md border border-field-border p-xs tablet:self-start"
    >
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={scope === value}
          onClick={() => onChange(value)}
          className={`${TOGGLE} ${scope === value ? "bg-primary text-surface" : "text-primary"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function SellerAndPeriod({
  sellerId = "",
  from = "",
  to = "",
  sellers,
  sellersFailed = false,
  onSellerChange,
  onFromChange,
  onToChange,
}: Omit<
  OrderFiltersProps,
  | "viewer"
  | "scope"
  | "customer"
  | "status"
  | "onCustomerChange"
  | "onStatusChange"
  | "onScopeChange"
>) {
  const sellerFieldId = useId();
  const sellerHelpId = useId();
  const fromId = useId();
  const toId = useId();
  const loading = sellers === undefined && !sellersFailed;

  return (
    <div className="grid gap-md tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-sm">
        <label htmlFor={sellerFieldId} className="text-label text-primary">
          Vendedor
        </label>
        <select
          id={sellerFieldId}
          value={sellerId}
          disabled={loading}
          aria-describedby={sellersFailed ? sellerHelpId : undefined}
          onChange={(event) =>
            onSellerChange?.(event.target.value || undefined)
          }
          className={FIELD}
        >
          {loading ? (
            <option value="">Carregando vendedores…</option>
          ) : (
            <option value="">Todos os vendedores</option>
          )}
          {(sellers ?? []).map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        {sellersFailed ? (
          <p id={sellerHelpId} className="text-small text-status-error-ink">
            Não foi possível carregar os vendedores.
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-sm">
        <label htmlFor={fromId} className="text-label text-primary">
          De
        </label>
        <input
          id={fromId}
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => onFromChange?.(event.target.value || undefined)}
          className={FIELD}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-sm">
        <label htmlFor={toId} className="text-label text-primary">
          Até
        </label>
        <input
          id={toId}
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => onToChange?.(event.target.value || undefined)}
          className={FIELD}
        />
      </div>
    </div>
  );
}
