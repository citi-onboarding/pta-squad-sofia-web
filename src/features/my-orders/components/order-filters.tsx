import { useEffect, useId, useState } from "react";

import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { ORDER_STATUSES } from "@/shared/ui/order-status";

// The same pause and minimum length as the S2-05 customer search.
export const CUSTOMER_PAUSE_MS = 300;
export const MIN_CUSTOMER_LENGTH = 2;

export type OrderFiltersProps = {
  customer?: string;
  status?: string;
  // Called after the pause; undefined when the text is shorter than 2 letters.
  onCustomerChange: (customer: string | undefined) => void;
  onStatusChange: (status: string | undefined) => void;
};

const FIELD =
  "h-12.5 w-full rounded-md border border-field-border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:border-primary focus:shadow-focus-ring tablet:text-body";

export function OrderFilters({
  customer = "",
  status = "",
  onCustomerChange,
  onStatusChange,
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

  return (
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
          onChange={(event) => onStatusChange(event.target.value || undefined)}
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
  );
}
