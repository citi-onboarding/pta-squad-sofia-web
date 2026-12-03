import { useNavigate, useParams } from "react-router-dom";

import { OrderEditor } from "@/features/orders/components/order-editor";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useToast } from "@/shared/ui/use-toast";

type OrderEditPageProps = { apiClient: ApiClient };

// The page puts the send area of S2-07 next to the orders screen: features do
// not import each other (AGENTS.md).
export function OrderEditPage({ apiClient }: OrderEditPageProps) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <OrderEditor
        client={apiClient}
        orderId={id}
        sendArea={<section aria-label="Envio do pedido" />}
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
