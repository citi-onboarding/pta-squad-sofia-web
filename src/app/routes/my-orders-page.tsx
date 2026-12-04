import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { OrderFilters } from "@/features/my-orders/components/order-filters";
import { OrdersTable } from "@/features/my-orders/components/orders-table";
import { myOrdersQueryOptions } from "@/features/my-orders/queries/my-orders-queries";
import type { OrderFilters as Filters } from "@/features/my-orders/types/my-orders";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { findOrderStatus } from "@/shared/ui/order-status";
import { PageHeader } from "@/shared/ui/page-header";

type MyOrdersPageProps = {
  apiClient: ApiClient;
};

const LIST_PATH = "/pedidos";
const WHOLE_PAGE = /^[1-9]\d{0,5}$/;

// The address is the state of the screen: ?cliente=&status=&pagina= (task
// owner, 2026-12-04). What the API would refuse is ignored instead.
function filtersOf(search: URLSearchParams): Filters {
  const customer = search.get("cliente")?.trim() ?? "";
  const status = search.get("status") ?? "";
  const page = search.get("pagina") ?? "";

  return {
    customer: customer.length >= 2 ? customer : undefined,
    status: findOrderStatus(status) ? status : undefined,
    page: WHOLE_PAGE.test(page) ? Number(page) : 1,
  };
}

function searchOf({ customer, status, page }: Filters) {
  const search = new URLSearchParams();
  if (customer) search.set("cliente", customer);
  if (status) search.set("status", status);
  if (page > 1) search.set("pagina", String(page));
  const text = search.toString();

  return text ? `?${text}` : "";
}

// "Meus pedidos" (S2-09): the app layer gives the feature the address and the
// navigation.
export function MyOrdersPage({ apiClient }: MyOrdersPageProps) {
  const [searchParams] = useSearchParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const filters = filtersOf(searchParams);
  const list = useQuery(myOrdersQueryOptions(apiClient, filters));
  const lastSyncAt = useLastSync(apiClient);
  const orders = list.data?.items ?? [];
  const pageCount = list.data
    ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize))
    : 1;

  function changeFilters(next: Partial<Filters>) {
    // A new filter starts again from page 1.
    void navigate(`${LIST_PATH}${searchOf({ ...filters, ...next, page: 1 })}`, {
      replace: true,
    });
  }

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Meus pedidos"
        actions={
          lastSyncAt === undefined ? null : (
            <LastSyncBadge lastSyncAt={lastSyncAt} />
          )
        }
      />
      <OrderFilters
        customer={filters.customer}
        status={filters.status}
        onCustomerChange={(customer) => changeFilters({ customer })}
        onStatusChange={(status) => changeFilters({ status })}
      />
      {list.isError ? (
        <Alert
          tone="error"
          title="Pedidos indisponíveis"
          actions={
            <Button variant="secondary" onClick={() => void list.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível carregar os pedidos agora. Tente de novo.
        </Alert>
      ) : (
        <OrdersTable
          orders={orders}
          loading={list.isPending}
          page={filters.page}
          pageCount={pageCount}
          emptyAction={
            <Link
              to="/clientes"
              className="text-label text-primary underline underline-offset-4"
            >
              Buscar cliente
            </Link>
          }
          onOpen={(id) => void navigate(`${LIST_PATH}/${id}${search}`)}
          onContinue={(id) => void navigate(`${LIST_PATH}/${id}/editar`)}
          onPageChange={(page) =>
            void navigate(`${LIST_PATH}${searchOf({ ...filters, page })}`)
          }
        />
      )}
    </main>
  );
}
