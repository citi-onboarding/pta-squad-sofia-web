import { useId } from "react";

import type { RiskFilters } from "../types/customer-risk";

const FIELD =
  "h-12.5 w-full rounded-md border border-field-border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:border-primary focus:shadow-focus-ring tablet:text-body";

type RiskFiltersBarProps = {
  filters: RiskFilters;
  // Only the manager picks a portfolio; empty when the filter is hidden.
  sellers: readonly { code: string; name: string }[] | null;
  segments: readonly string[];
  onChange: (next: RiskFilters) => void;
};

export function RiskFiltersBar({
  filters,
  sellers,
  segments,
  onChange,
}: RiskFiltersBarProps) {
  const sellerId = useId();
  const segmentId = useId();
  const contactId = useId();

  return (
    <div className="grid gap-md tablet:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] tablet:items-end">
      {sellers ? (
        <div className="flex min-w-0 flex-col gap-sm">
          <label htmlFor={sellerId} className="text-label text-primary">
            Carteira
          </label>
          <select
            id={sellerId}
            value={filters.seller ?? ""}
            onChange={(event) =>
              onChange({ ...filters, seller: event.target.value || undefined })
            }
            className={FIELD}
          >
            <option value="">Todas as carteiras</option>
            {sellers.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-sm">
        <label htmlFor={segmentId} className="text-label text-primary">
          Segmento
        </label>
        <select
          id={segmentId}
          value={filters.segment ?? ""}
          onChange={(event) =>
            onChange({ ...filters, segment: event.target.value || undefined })
          }
          className={FIELD}
        >
          <option value="">Todos os segmentos</option>
          {segments.map((segment) => (
            <option key={segment} value={segment}>
              {segment}
            </option>
          ))}
        </select>
      </div>
      <div className="flex min-h-12.5 items-center gap-sm">
        <input
          id={contactId}
          type="checkbox"
          checked={filters.needsContact}
          onChange={(event) =>
            onChange({ ...filters, needsContact: event.target.checked })
          }
          className="size-5 accent-primary"
        />
        <label htmlFor={contactId} className="text-label text-primary">
          Só quem precisa de contato
        </label>
      </div>
    </div>
  );
}
