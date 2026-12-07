import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";

import { SendPanel } from "@/features/order-send/components/send-panel";
import { OrderEditor } from "@/features/orders/components/order-editor";
import {
  orderQueryKey,
  orderQueryOptions,
} from "@/features/orders/queries/orders-queries";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useToast } from "@/shared/ui/use-toast";

type OrderEditPageProps = { apiClient: ApiClient };

// The page puts the send block of S2-07 in the send area of the orders screen:
// features do not import each other (AGENTS.md). Both read the same order.
function SendArea({
  apiClient,
  orderId,
}: {
  apiClient: ApiClient;
  orderId: string;
}) {
  const queryClient = useQueryClient();
  const order = useQuery(orderQueryOptions(apiClient, orderId));
  const reload = () =>
    void queryClient.invalidateQueries({ queryKey: orderQueryKey(orderId) });

  return (
    <section aria-label="Envio do pedido">
      {order.data ? (
        <SendPanel
          client={apiClient}
          order={{
            id: order.data.id,
            status: order.data.status,
            contentVersion: order.data.contentVersion,
          }}
          onChanged={reload}
          onEdited={reload}
          // S2-08 puts "Encaminhar ao financeiro" and "Cancelar" here.
        />
      ) : null}
    </section>
  );
}

export function OrderEditPage({ apiClient }: OrderEditPageProps) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <OrderEditor
        client={apiClient}
        orderId={id}
        sendArea={<SendArea apiClient={apiClient} orderId={id} />}
        onCancelled={(customerCode) => {
          toast.showSuccess("Rascunho cancelado.");
          void navigate(`/clientes/${encodeURIComponent(customerCode)}`, {
            replace: true,
          });
        }}
      />
    </main>
  );
}
