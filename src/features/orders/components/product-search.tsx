import { Combobox } from "@base-ui/react/combobox";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatCents } from "@/shared/lib/money";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { TextField } from "@/shared/ui/text-field";

import {
  MIN_SEARCH_LENGTH,
  productSearchQueryOptions,
} from "../queries/orders-queries";
import { QUANTITY_MESSAGE, parseQuantity } from "../types/order";
import type { Product } from "../types/order";

export const SEARCH_PAUSE_MS = 300;

// Only the code and the quantity: the API takes the price (RN-04).
export type IncludeInput = { productCode: string; quantity: number };

type ProductSearchProps = {
  client: ApiClient;
  // Resolves when the API took the item; a rejection keeps what was typed.
  onInclude: (input: IncludeInput) => Promise<unknown>;
};

export function ProductSearch({ client, onInclude }: ProductSearchProps) {
  const inputId = useId();
  const labelId = useId();
  const unitId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const query = useDebouncedValue(text.trim(), SEARCH_PAUSE_MS);
  const search = useQuery(productSearchQueryOptions(client, query));
  const lastSyncAt = useLastSync(client);
  // Only results of the text in the field: during the pause, the previous
  // text's suggestions could be chosen by a fast Enter.
  const current = query === text.trim();
  const products = current ? (search.data ?? []) : [];
  const showEmpty =
    current &&
    query.length >= MIN_SEARCH_LENGTH &&
    search.isSuccess &&
    products.length === 0;

  function retry() {
    // The click on the notice took the focus, and Base UI emptied the field;
    // the search to retry is the one that failed.
    setText(query);
    inputRef.current?.focus();
    setOpen(true);
    void search.refetch();
  }

  async function include(event: FormEvent) {
    event.preventDefault();
    if (chosen === null || saving) return;
    const value = parseQuantity(quantity);
    if (value === null) {
      setError(QUANTITY_MESSAGE);
      return;
    }
    setError(undefined);
    setSaving(true);
    try {
      await onInclude({ productCode: chosen.code, quantity: value });
      setChosen(null);
      setText("");
      setQuantity("1");
      inputRef.current?.focus();
    } catch {
      // The editor shows why; what was typed stays for another try.
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-md">
      <Combobox.Root<Product>
        items={products}
        open={open}
        onOpenChange={setOpen}
        filter={null}
        value={chosen}
        onValueChange={(product) => {
          setChosen(product);
          setError(undefined);
        }}
        inputValue={text}
        onInputValueChange={(value) => setText(value)}
        itemToStringLabel={(product) => product.description}
      >
        <div className="flex min-w-0 flex-col gap-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-sm">
            {/* As the S2-05 customer search: aria-labelledby keeps the name
                while Base UI hides the rest of the page. */}
            <label
              id={labelId}
              htmlFor={inputId}
              className="text-label text-primary"
            >
              Buscar produto
            </label>
            {lastSyncAt === undefined ? null : (
              <LastSyncBadge lastSyncAt={lastSyncAt} />
            )}
          </div>
          <Combobox.Input
            ref={inputRef}
            id={inputId}
            aria-labelledby={labelId}
            // WAI-ARIA combobox pattern: Tab closes the list and moves on.
            onKeyDown={(event) => {
              if (event.key === "Tab") setOpen(false);
            }}
            placeholder="Código ou descrição"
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
                  Nenhum produto encontrado
                </Combobox.Empty>
              ) : null}
              <Combobox.List>
                {(product: Product) => (
                  <Combobox.Item
                    key={product.code}
                    value={product}
                    className="flex cursor-pointer flex-col gap-xs px-md py-sm data-highlighted:bg-fill"
                  >
                    <span className="text-body-strong wrap-anywhere text-primary">
                      {product.description}
                    </span>
                    <span className="text-small text-muted">
                      {`${product.code} · ${product.unit} · ${formatCents(product.listPriceCents)}`}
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
      {chosen === null ? null : (
        <form
          onSubmit={(event) => void include(event)}
          className="flex flex-col gap-sm rounded-md border border-rule p-md"
        >
          <p className="text-body-strong wrap-anywhere text-primary">
            {chosen.description}
          </p>
          <p className="text-small text-muted">
            {`${chosen.code} · ${formatCents(chosen.listPriceCents)}`}
          </p>
          <div className="flex flex-wrap items-end gap-md">
            <div className="w-48">
              <TextField
                label="Quantidade"
                inputMode="numeric"
                autoComplete="off"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setError(undefined);
                }}
                error={error}
                aria-describedby={unitId}
                // The ERP sale unit, as synchronized (RN-06).
                action={
                  <span
                    id={unitId}
                    className="flex h-11 items-center px-sm text-small text-muted"
                  >
                    {chosen.unit}
                  </span>
                }
              />
            </div>
            <Button type="submit" variant="secondary">
              Incluir
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
