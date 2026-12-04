import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { CustomerSearch } from "@/features/customers/components/customer-search";
import { createOrder } from "@/features/orders/api/create-order";
import { orderErrorMessage } from "@/features/orders/api/order-errors";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Skeleton } from "@/shared/ui/skeleton";

import { useSessionUser } from "../session-user";

type NewOrderPageProps = { apiClient: ApiClient };

// /pedidos/novo?cliente=<code> creates the draft once and opens it, replacing
// the address so a reload creates no other draft. Without a customer, the page
// asks for one with the S2-05 search (task owner, 2026-12-03); this page puts
// the two features together, as neither imports the other.
export function NewOrderPage({ apiClient }: NewOrderPageProps) {
  const { role } = useSessionUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const customerCode = params.get("cliente") ?? "";
  // Survives the second run of effects under StrictMode.
  const started = useRef<string | null>(null);
  const [failure, setFailure] = useState<{
    code: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (customerCode === "" || started.current === customerCode) return;
    started.current = customerCode;
    createOrder(apiClient, customerCode).then(
      (order) =>
        void navigate(`/pedidos/${encodeURIComponent(order.id)}/editar`, {
          replace: true,
        }),
      (error: unknown) =>
        setFailure({ code: customerCode, message: orderErrorMessage(error) }),
    );
  }, [apiClient, customerCode, navigate]);

  const creating = customerCode !== "" && failure?.code !== customerCode;

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      {creating ? (
        <div aria-busy="true" className="flex flex-col gap-md">
          <Skeleton />
          <Skeleton />
        </div>
      ) : (
        <>
          <p className="text-eyebrow text-muted">Novo pedido</p>
          {failure === null ? null : (
            <Alert tone="error" title={failure.message}>
              {null}
            </Alert>
          )}
          <CustomerSearch
            client={apiClient}
            role={role}
            title="Para qual cliente?"
            onSelect={(code) =>
              void navigate(
                `/pedidos/novo?cliente=${encodeURIComponent(code)}`,
                { replace: true },
              )
            }
          />
        </>
      )}
    </main>
  );
}
