import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ApprovalNotice } from "@/features/finance-approval/components/approval-notice";
import { CancelOrderButton } from "@/features/finance-approval/components/cancel-order-button";
import { ForwardForm } from "@/features/finance-approval/components/forward-form";
import { SendPanel } from "@/features/order-send/components/send-panel";
import { OrderEditor } from "@/features/orders/components/order-editor";
import {
  orderQueryKey,
  orderQueryOptions,
} from "@/features/orders/queries/orders-queries";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { PageHeader } from "@/shared/ui/page-header";
import { useToast } from "@/shared/ui/use-toast";

import { useSessionUser } from "../session-user";
import { LINK } from "./link-style";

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
  const toast = useToast();
  const navigate = useNavigate();
  const reload = () =>
    void queryClient.invalidateQueries({ queryKey: orderQueryKey(orderId) });
  const cancel = (
    <CancelOrderButton
      client={apiClient}
      orderId={orderId}
      onCancelled={() => {
        toast.showSuccess("Pedido cancelado.");
        void navigate("/pedidos", { replace: true });
      }}
    />
  );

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
          blockedActions={
            <>
              <ForwardForm
                client={apiClient}
                orderId={orderId}
                onForwarded={reload}
              />
              {cancel}
            </>
          }
        />
      ) : null}
      {order.data ? (
        <ApprovalNotice
          status={order.data.status}
          approval={order.data.approval ?? null}
          cancelAction={cancel}
        />
      ) : null}
    </section>
  );
}

// S3-15: the manager opens every seller's order, but only its seller edits it.
// Finance never reaches this page (route map).
function OtherSellersOrder({ orderId }: { orderId: string }) {
  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader title="Pedido de outro vendedor" />
      <Alert
        tone="info"
        title="Somente leitura"
        actions={
          <Link to={`/pedidos/${orderId}`} className={LINK}>
            Ver o pedido
          </Link>
        }
      >
        Só quem criou o pedido pode editá-lo.
      </Alert>
    </main>
  );
}

export function OrderEditPage({ apiClient }: OrderEditPageProps) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useSessionUser();
  const order = useQuery(orderQueryOptions(apiClient, id));
  const seller = order.data?.seller;

  if (seller !== undefined && seller.id !== user.id) {
    return <OtherSellersOrder orderId={id} />;
  }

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
