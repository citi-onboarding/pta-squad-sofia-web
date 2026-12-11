import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { OrderDetailDrawer } from "@/features/my-orders/components/order-detail-drawer";
import type { OrderDetailView } from "@/features/my-orders/components/order-detail-drawer";
import { OrderFilters } from "@/features/my-orders/components/order-filters";
import { OrdersTable } from "@/features/my-orders/components/orders-table";
import { canSeeAllOrders } from "@/features/my-orders/lib/order-access";
import {
  myOrderQueryOptions,
  myOrdersQueryOptions,
  orderSellersQueryOptions,
} from "@/features/my-orders/queries/my-orders-queries";
import type {
  OrderDetail,
  OrderFilters as Filters,
  OrderViewer,
} from "@/features/my-orders/types/my-orders";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { findOrderStatus } from "@/shared/ui/order-status";
import { PageHeader } from "@/shared/ui/page-header";

import { useSessionUser } from "../session-user";

type MyOrdersPageProps = {
  apiClient: ApiClient;
};

const LIST_PATH = "/pedidos";
const WHOLE_PAGE = /^[1-9]\d{0,5}$/;

// The address is the state of the screen: ?cliente=&status=&pagina= (task
// owner, 2026-12-04), and for the manager and finance ?visao=meus&vendedor=
// &de=&ate= (S3-15). What the API would refuse is ignored instead.
const SELLER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function calendarDay(text: string | null) {
  if (text === null || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text
    ? text
    : undefined;
}

function filtersOf(search: URLSearchParams, seeAll: boolean): Filters {
  const customer = search.get("cliente")?.trim() ?? "";
  const status = search.get("status") ?? "";
  const page = search.get("pagina") ?? "";
  const filters: Filters = {
    customer: customer.length >= 2 ? customer : undefined,
    status: findOrderStatus(status) ? status : undefined,
    page: WHOLE_PAGE.test(page) ? Number(page) : 1,
  };
  // The seller sends no view: the API answers with their own orders (RN-08).
  if (!seeAll) return filters;

  const seller = search.get("vendedor") ?? "";
  const from = calendarDay(search.get("de"));
  const to = calendarDay(search.get("ate"));
  const inOrder = from === undefined || to === undefined || from <= to;
  return {
    ...filters,
    scope: search.get("visao") === "meus" ? "mine" : "all",
    sellerId: SELLER_ID.test(seller) ? seller : undefined,
    from: inOrder ? from : undefined,
    to: inOrder ? to : undefined,
  };
}

function searchOf({
  customer,
  status,
  page,
  scope,
  sellerId,
  from,
  to,
}: Filters) {
  const search = new URLSearchParams();
  if (scope === "mine") search.set("visao", "meus");
  if (customer) search.set("cliente", customer);
  if (status) search.set("status", status);
  // The seller and the period narrow only the view of every seller.
  if (scope === "all") {
    if (sellerId) search.set("vendedor", sellerId);
    if (from) search.set("de", from);
    if (to) search.set("ate", to);
  }
  if (page > 1) search.set("pagina", String(page));
  const text = search.toString();

  return text ? `?${text}` : "";
}

function detailView(
  id: string | undefined,
  detail: { data?: OrderDetail; error: Error | null },
): OrderDetailView {
  if (id === undefined) return { kind: "closed" };
  if (detail.data) return { kind: "ready", order: detail.data };
  // Another person's order is a 404, the same as a missing one.
  if (detail.error instanceof ApiError && detail.error.status === 404) {
    return { kind: "not-found" };
  }
  return detail.error ? { kind: "error" } : { kind: "loading" };
}

// "Meus pedidos" (S2-09): the app layer gives the feature the address, the
// navigation, and who is signed in. The manager and finance see "Pedidos" of
// every seller (S3-15).
export function MyOrdersPage({ apiClient }: MyOrdersPageProps) {
  const [searchParams] = useSearchParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const user = useSessionUser();
  const viewer: OrderViewer = { userId: user.id, role: user.role };
  const seeAll = canSeeAllOrders(viewer);
  const filters = filtersOf(searchParams, seeAll);
  const list = useQuery(myOrdersQueryOptions(apiClient, filters));
  const sellers = useQuery({
    ...orderSellersQueryOptions(apiClient),
    enabled: seeAll,
  });
  // The open order is the path: /pedidos/<id> keeps the list behind the panel.
  const detail = useQuery({
    ...myOrderQueryOptions(apiClient, id ?? ""),
    enabled: id !== undefined,
  });
  const lastSyncAt = useLastSync(apiClient);
  const orders = list.data?.items ?? [];
  const pageCount = list.data
    ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize))
    : 1;

  const view = detailView(id, detail);

  function changeFilters(next: Partial<Filters>) {
    // A new filter starts again from page 1.
    void navigate(`${LIST_PATH}${searchOf({ ...filters, ...next, page: 1 })}`, {
      replace: true,
    });
  }

  return (
    <main className="flex flex-col gap-xl px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title={seeAll ? "Pedidos" : "Meus pedidos"}
        actions={
          lastSyncAt === undefined ? null : (
            // On a phone the portal's top bar already shows it.
            <span className="max-tablet:hidden">
              <LastSyncBadge lastSyncAt={lastSyncAt} />
            </span>
          )
        }
      />
      <OrderFilters
        customer={filters.customer}
        status={filters.status}
        onCustomerChange={(customer) => changeFilters({ customer })}
        onStatusChange={(status) => changeFilters({ status })}
        viewer={viewer}
        scope={filters.scope}
        sellerId={filters.sellerId}
        from={filters.from}
        to={filters.to}
        sellers={sellers.data}
        sellersFailed={sellers.isError}
        // Finance creates no order: "Os meus" would always be empty.
        onScopeChange={
          user.role === "SALES_MANAGER"
            ? (scope) => changeFilters({ scope })
            : undefined
        }
        onSellerChange={(sellerId) => changeFilters({ sellerId })}
        onFromChange={(from) => changeFilters({ from })}
        onToChange={(to) => changeFilters({ to })}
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
          viewer={viewer}
          scope={filters.scope}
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
      <OrderDetailDrawer
        view={view}
        viewer={viewer}
        onClose={() => void navigate(`${LIST_PATH}${search}`)}
        onRetry={() => void detail.refetch()}
      />
    </main>
  );
}
