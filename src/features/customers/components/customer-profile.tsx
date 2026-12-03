import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";

import { customerQueryOptions } from "../queries/customers-queries";
import type { CustomerProfile as Profile, ViewerRole } from "../types/customer";

import { CreditSummary } from "./credit-summary";
import { CustomerStatus } from "./customer-status";
import { OverdueReceivables } from "./overdue-receivables";
import { SpreadsheetReceivables } from "./spreadsheet-receivables";
import { spreadsheetSourceNote } from "./spreadsheet-source";

export type CustomerProfileProps = {
  client: ApiClient;
  code: string;
  role: ViewerRole;
  onStartOrder: (code: string) => void;
};

// Only an active customer may start an order (RN-02).
const ORDER_BLOCKS: Record<string, { notice: string; reason: string }> = {
  BLOQUEADO: {
    notice: "Cliente bloqueado no ERP. Novos pedidos estão suspensos.",
    reason: "Cliente bloqueado no ERP",
  },
  INATIVO: {
    notice: "Cliente inativo no ERP. Novos pedidos estão suspensos.",
    reason: "Cliente inativo no ERP",
  },
};

// Finance reads the profile but does not create orders.
const ORDER_ROLES: readonly ViewerRole[] = ["SELLER", "SALES_MANAGER"];

function orderBlockOf(status: string) {
  if (status === "ATIVO") return undefined;
  return (
    ORDER_BLOCKS[status] ?? {
      notice: "Cliente sem status ativo no ERP. Novos pedidos estão suspensos.",
      reason: "Cliente sem status ativo no ERP",
    }
  );
}

function Details({ profile }: { profile: Profile }) {
  const { customer, seller } = profile;
  const items = [
    ["Código", customer.code],
    ["CNPJ", customer.cnpj],
    ["Cidade", `${customer.city}/${customer.state}`],
    ["Segmento", customer.segment],
    ["Vendedor", seller.name ?? seller.code],
  ] as const;

  return (
    <dl className="grid grid-cols-1 gap-md tablet:grid-cols-3">
      {items.map(([term, value]) => (
        <div key={term} className="flex min-w-0 flex-col gap-xs">
          <dt className="text-eyebrow text-muted">{term}</dt>
          <dd className="text-body wrap-anywhere text-primary">{value}</dd>
        </div>
      ))}
      <div className="flex min-w-0 flex-col gap-xs">
        <dt className="text-eyebrow text-muted">Status</dt>
        <dd>
          <CustomerStatus status={customer.status} />
        </dd>
      </div>
    </dl>
  );
}

export function CustomerProfile({
  client,
  code,
  role,
  onStartOrder,
}: CustomerProfileProps) {
  const profile = useQuery(customerQueryOptions(client, code));
  const lastSyncAt = useLastSync(client);
  const badge =
    lastSyncAt === undefined ? null : <LastSyncBadge lastSyncAt={lastSyncAt} />;

  if (profile.isError) {
    if (profile.error instanceof ApiError && profile.error.status === 404) {
      // The same answer for another portfolio, an unknown code, or a removed customer.
      return (
        <EmptyState
          title="Cliente não encontrado"
          description="Confira o código ou procure o cliente na busca."
          action={
            <Link
              to="/clientes"
              className="text-body-strong text-primary underline"
            >
              Voltar para a busca
            </Link>
          }
        />
      );
    }

    return (
      <Alert
        tone="error"
        title="Ficha indisponível"
        actions={
          <Button variant="secondary" onClick={() => void profile.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        Não foi possível abrir a ficha agora. Tente de novo.
      </Alert>
    );
  }

  if (!profile.data) {
    return (
      <div aria-busy="true" className="flex flex-col gap-lg">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const {
    customer,
    credit,
    overdueReceivables,
    spreadsheetReceivables,
    spreadsheetExportedOn,
  } = profile.data;
  // PM decision, 2026-12-02: the source sentence goes with "Títulos antigos";
  // without that section, with the overdue receivables if one came from the
  // spreadsheet; otherwise nowhere.
  const sourceNote = spreadsheetSourceNote(spreadsheetExportedOn);
  const hasOldReceivables = spreadsheetReceivables.length > 0;
  const hasOverdueFromSpreadsheet = overdueReceivables.some(
    ({ source }) => source === "SPREADSHEET",
  );
  const block = orderBlockOf(customer.status);
  const newOrder = ORDER_ROLES.includes(role) ? (
    <Button
      variant="primary"
      disabled={block !== undefined}
      disabledReason={block?.reason}
      onClick={() => onStartOrder(customer.code)}
    >
      Novo pedido
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title={customer.legalName}
        actions={
          <div className="flex flex-col items-end gap-sm">
            {badge}
            {newOrder}
          </div>
        }
      />
      {block ? (
        <Alert tone="attention" title="Novos pedidos suspensos">
          {block.notice}
        </Alert>
      ) : null}
      <Details profile={profile.data} />
      <CreditSummary
        credit={credit}
        overdueReceivablesCents={profile.data.overdueReceivablesCents}
      />
      <OverdueReceivables
        receivables={overdueReceivables}
        sourceNote={
          !hasOldReceivables && hasOverdueFromSpreadsheet
            ? sourceNote
            : undefined
        }
      />
      {hasOldReceivables ? (
        <SpreadsheetReceivables
          receivables={spreadsheetReceivables}
          sourceNote={sourceNote}
        />
      ) : null}
    </div>
  );
}
