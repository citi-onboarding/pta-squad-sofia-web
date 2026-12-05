import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Section } from "@/shared/ui/section";
import { Skeleton } from "@/shared/ui/skeleton";

import { addItem } from "../api/add-item";
import { cancelOrder } from "../api/cancel-order";
import { changeItem } from "../api/change-item";
import { orderErrorMessage, reloadsOrder } from "../api/order-errors";
import { removeItem } from "../api/remove-item";
import { orderQueryKey, orderQueryOptions } from "../queries/orders-queries";
import { DRAFT } from "../types/order";
import type { Order } from "../types/order";

import { CancelDraft } from "./cancel-draft";
import { OrderItemsTable } from "./order-items-table";
import { OrderSummary, SummaryStrip } from "./order-summary";
import { ProductSearch } from "./product-search";

export type OrderEditorProps = {
  client: ApiClient;
  orderId: string;
  // The send block of S2-07, put in by the page (features do not import each
  // other); it goes below the total.
  sendArea?: ReactNode;
  onCancelled: (customerCode: string) => void;
};

const NOT_DRAFT = "Só o rascunho pode ser editado";

export function OrderEditor({
  client,
  orderId,
  sendArea,
  onCancelled,
}: OrderEditorProps) {
  const queryClient = useQueryClient();
  const order = useQuery(orderQueryOptions(client, orderId));
  const [message, setMessage] = useState<string | undefined>();
  // One change at a time, each with the version the previous one returned.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  function save(change: (version: number) => Promise<Order>) {
    const run = queue.current.then(async () => {
      const current = queryClient.getQueryData<Order>(orderQueryKey(orderId));
      if (current === undefined) return;
      setMessage(undefined);
      try {
        const next = await change(current.contentVersion);
        queryClient.setQueryData(orderQueryKey(orderId), next);
      } catch (error) {
        setMessage(orderErrorMessage(error));
        if (reloadsOrder(error)) {
          await queryClient.invalidateQueries({
            queryKey: orderQueryKey(orderId),
          });
        }
        throw error;
      }
    });
    queue.current = run.catch(() => undefined);
    return run;
  }

  if (order.isError) {
    if (order.error instanceof ApiError && order.error.status === 404) {
      // The same answer for an unknown order and another person's (API).
      return (
        <EmptyState
          title="Pedido não encontrado"
          description="Confira o endereço do pedido."
        />
      );
    }
    return (
      <Alert
        tone="error"
        title="Pedido indisponível"
        actions={
          <Button variant="secondary" onClick={() => void order.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        Não foi possível abrir o pedido agora. Tente de novo.
      </Alert>
    );
  }

  if (order.data === undefined) {
    return (
      <div className="flex flex-col gap-md" aria-busy="true">
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const current = order.data;
  const editable = current.status === DRAFT;

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title={editable ? "Novo pedido" : "Pedido"}
        description={`${current.customer.legalName} · ${current.customer.code}`}
      />
      <div className="grid grid-cols-1 gap-xl desktop:grid-cols-[minmax(0,1fr)_20rem] desktop:items-start">
        <div className="flex min-w-0 flex-col gap-xl">
          {message === undefined ? null : (
            // In view while the person scrolls, below the phone header (60 px),
            // until the next change or "Fechar" (task owner, 2026-12-03).
            <div className="sticky top-17 z-10 tablet:top-sm">
              <Alert
                tone="error"
                title={message}
                actions={
                  <Button
                    variant="secondary"
                    onClick={() => setMessage(undefined)}
                  >
                    Fechar
                  </Button>
                }
              >
                {null}
              </Alert>
            </div>
          )}
          {editable ? (
            <Section title="Adicionar produto">
              <ProductSearch
                client={client}
                onInclude={(input) =>
                  save((expectedVersion) =>
                    addItem(client, orderId, { ...input, expectedVersion }),
                  )
                }
              />
            </Section>
          ) : (
            <Alert tone="attention" title={NOT_DRAFT}>
              {null}
            </Alert>
          )}
          <Section title="Itens">
            <OrderItemsTable
              order={current}
              editable={editable}
              onChange={(productCode, quantity) =>
                save((expectedVersion) =>
                  changeItem(client, orderId, productCode, {
                    quantity,
                    expectedVersion,
                  }),
                )
              }
              onRemove={(productCode) =>
                save((expectedVersion) =>
                  removeItem(client, orderId, productCode, expectedVersion),
                )
              }
            />
          </Section>
          {editable ? (
            <CancelDraft
              onConfirm={async (reason) => {
                await save(() => cancelOrder(client, orderId, reason));
                onCancelled(current.customer.code);
              }}
            />
          ) : null}
        </div>
        <aside
          aria-label="Resumo do pedido"
          className="flex flex-col gap-lg desktop:sticky desktop:top-lg"
        >
          <OrderSummary order={current} />
          {sendArea}
        </aside>
      </div>
      <SummaryStrip order={current} />
    </div>
  );
}
