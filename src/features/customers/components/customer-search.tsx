import { Combobox } from "@base-ui/react/combobox";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { PageHeader } from "@/shared/ui/page-header";

import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import {
  MIN_SEARCH_LENGTH,
  customerSearchQueryOptions,
} from "../queries/customers-queries";
import type { CustomerSummary, ViewerRole } from "../types/customer";

import { CustomerStatus } from "./customer-status";

export const SEARCH_PAUSE_MS = 300;

export type CustomerSearchProps = {
  client: ApiClient;
  role: ViewerRole;
  // The page title; S2-06 uses the search to ask "Para qual cliente?".
  title?: string;
  onSelect: (code: string) => void;
  // The last search, when the page kept one; each change is reported back.
  initialText?: string;
  onTextChange?: (text: string) => void;
};

function emptyMessage(role: ViewerRole) {
  // The API already limits a seller to their portfolio (RN-08).
  return role === "SELLER"
    ? "Nenhum cliente encontrado na sua carteira"
    : "Nenhum cliente encontrado";
}

export function CustomerSearch({
  client,
  role,
  title = "Clientes",
  onSelect,
  initialText = "",
  onTextChange,
}: CustomerSearchProps) {
  const inputId = useId();
  const labelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  // With a remembered search, the list opens again with the field focused, so
  // Tab still closes it before reaching what Base UI hides.
  const restored = initialText.trim().length >= MIN_SEARCH_LENGTH;
  const [open, setOpen] = useState(restored);

  useEffect(() => {
    if (restored) inputRef.current?.focus();
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const query = useDebouncedValue(text.trim(), SEARCH_PAUSE_MS);
  const search = useQuery(customerSearchQueryOptions(client, query));
  const lastSyncAt = useLastSync(client);
  const customers = search.data ?? [];
  const showEmpty =
    query.length >= MIN_SEARCH_LENGTH &&
    search.isSuccess &&
    customers.length === 0;

  function retry() {
    // The click on the notice closed the list; show the new results in it.
    inputRef.current?.focus();
    setOpen(true);
    void search.refetch();
  }

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title={title}
        actions={
          lastSyncAt === undefined ? null : (
            <LastSyncBadge lastSyncAt={lastSyncAt} />
          )
        }
      />
      <Combobox.Root<CustomerSummary>
        items={customers}
        open={open}
        onOpenChange={setOpen}
        filter={null}
        inputValue={text}
        onInputValueChange={(value, { reason }) => {
          setText(value);
          // Only what the person types is the search to keep; choosing a
          // customer puts its name in the field, and that is not a search.
          if (reason === "input-change" || reason === "input-clear") {
            onTextChange?.(value);
          }
        }}
        itemToStringLabel={(customer) => customer.legalName}
        onValueChange={(customer) => {
          if (customer) onSelect(customer.code);
        }}
      >
        <div className="flex min-w-0 flex-col gap-sm">
          {/* Base UI: with Combobox.Input, the label is a native <label>. While the
              list is open, Base UI hides the rest of the page from assistive
              technology, label included; aria-labelledby keeps the name. */}
          <label
            id={labelId}
            htmlFor={inputId}
            className="text-label text-primary"
          >
            Buscar cliente
          </label>
          <Combobox.Input
            ref={inputRef}
            id={inputId}
            aria-labelledby={labelId}
            // WAI-ARIA combobox pattern: Tab closes the list and moves on.
            // While the list is open, Base UI hides the rest of the page from
            // assistive technology, so the focus must not go there with it open.
            onKeyDown={(event) => {
              if (event.key === "Tab") setOpen(false);
            }}
            placeholder="Nome, código ou CNPJ"
            className="h-12.5 w-full rounded-md border border-field-border bg-surface px-md text-base text-primary outline-hidden transition duration-quick ease-quick focus:border-primary focus:shadow-focus-ring tablet:text-body"
          />
        </div>
        <Combobox.Portal>
          <Combobox.Positioner
            sideOffset={4}
            className="z-10 w-(--anchor-width)"
          >
            <Combobox.Popup className="max-h-96 overflow-y-auto rounded-md border border-rule bg-surface py-xs shadow-lg">
              {showEmpty ? (
                <Combobox.Empty className="px-md py-sm text-body text-muted">
                  {emptyMessage(role)}
                </Combobox.Empty>
              ) : null}
              <Combobox.List>
                {(customer: CustomerSummary) => (
                  <Combobox.Item
                    key={customer.code}
                    value={customer}
                    className="flex cursor-pointer flex-col gap-xs px-md py-sm data-highlighted:bg-fill"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-sm">
                      <span className="text-body-strong wrap-anywhere text-primary">
                        {customer.legalName}
                      </span>
                      <CustomerStatus status={customer.status} />
                    </span>
                    <span className="text-small text-muted">
                      {`${customer.code} · ${customer.cnpj} · ${customer.city}/${customer.state}`}
                    </span>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {search.isError ? (
        <Alert
          tone="error"
          title="Busca indisponível"
          actions={
            <Button variant="secondary" onClick={retry}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível buscar agora. Tente de novo.
        </Alert>
      ) : null}
    </div>
  );
}
