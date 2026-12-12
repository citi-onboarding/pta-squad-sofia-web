import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { useLastSync } from "@/shared/lib/sync-status/use-last-sync";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LastSyncBadge } from "@/shared/ui/last-sync-badge";
import { Section } from "@/shared/ui/section";
import { Skeleton } from "@/shared/ui/skeleton";

import { customerQueryOptions } from "../queries/customers-queries";
import type { CustomerProfile as Profile, ViewerRole } from "../types/customer";

import { CreditSummary } from "./credit-summary";
import { CustomerRisk } from "./customer-risk";
import { CustomerStatus } from "./customer-status";
import { OverdueReceivables } from "./overdue-receivables";
import { RefreshCustomer } from "./refresh-customer";
import { SpreadsheetReceivables } from "./spreadsheet-receivables";
import { sourceNotePlace, spreadsheetSourceNote } from "./spreadsheet-source";

export type CustomerProfileProps = {
  client: ApiClient;
  code: string;
  role: ViewerRole;
  onStartOrder: (code: string) => void;
};

// Only an active customer may start an order (RN-02). The notice says why once;
// the reason stays next to the disabled button.
const ORDER_BLOCKS: Record<string, { notice: string; reason: string }> = {
  BLOQUEADO: {
    notice: "Está bloqueado no ERP.",
    reason: "Cliente bloqueado no ERP",
  },
  INATIVO: {
    notice: "Está inativo no ERP.",
    reason: "Cliente inativo no ERP",
  },
};

const NOTICE_TITLE = "Este cliente não pode comprar agora";

// Finance reads the profile but does not create orders.
const ORDER_ROLES: readonly ViewerRole[] = ["SELLER", "SALES_MANAGER"];

function orderBlockOf(status: string) {
  if (status === "ATIVO") return undefined;
  return (
    ORDER_BLOCKS[status] ?? {
      notice: "Não está ativo no ERP.",
      reason: "Cliente sem status ativo no ERP",
    }
  );
}

function ErpData({ profile }: { profile: Profile }) {
  const { customer, seller } = profile;
  const items = [
    ["CNPJ", customer.cnpj],
    ["Cidade", `${customer.city}/${customer.state}`],
    ["Segmento", customer.segment],
    ["Vendedor", seller.name ?? seller.code],
  ] as const;

  return (
    <Section title="Dados do ERP">
      <dl className="flex flex-col">
        {items.map(([term, value]) => (
          <div
            key={term}
            className="flex items-baseline justify-between gap-md border-b border-rule py-sm"
          >
            <dt className="text-body text-muted">{term}</dt>
            <dd className="text-right text-body wrap-anywhere text-primary">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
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
  // The last sync badge stays as it is; "Atualizar agora" sits next to it (S3-13).
  const badge = (
    <div className="flex flex-wrap items-center gap-md">
      {lastSyncAt === undefined ? null : (
        <LastSyncBadge lastSyncAt={lastSyncAt} />
      )}
      <RefreshCustomer client={client} code={code} />
    </div>
  );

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
  const sourceNote = spreadsheetSourceNote(spreadsheetExportedOn);
  const notePlace = sourceNotePlace({
    oldReceivables: spreadsheetReceivables.length,
    overdueSources: overdueReceivables.map(({ source }) => source),
  });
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
      <Link
        to="/clientes"
        className="self-start text-body-strong text-primary underline-offset-4 hover:underline"
      >
        <span aria-hidden="true">‹ </span>
        Clientes
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-lg">
        <div className="flex min-w-0 flex-col gap-sm">
          <div className="flex flex-wrap items-center gap-md">
            <h1 className="text-display-mobile wrap-anywhere text-primary tablet:text-title-page">
              {customer.legalName}
            </h1>
            <CustomerStatus status={customer.status} />
          </div>
          <p className="text-body text-muted">
            {`${customer.code} · ${customer.segment} · ${customer.city}/${customer.state}`}
          </p>
        </div>
        {newOrder ? (
          <div className="flex flex-col items-end gap-sm">{newOrder}</div>
        ) : null}
      </div>
      {block ? (
        <Alert tone="error" title={NOTICE_TITLE}>
          {/* Finance does not create orders, so it is not sent to itself. */}
          {`${block.notice}${ORDER_ROLES.includes(role) ? " Fale com o financeiro." : ""}`}
        </Alert>
      ) : null}
      <div className="grid grid-cols-1 gap-xl desktop:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-xl">
          <CreditSummary
            credit={credit}
            overdueReceivablesCents={profile.data.overdueReceivablesCents}
            badge={badge}
          />
          {profile.data.risk ? <CustomerRisk risk={profile.data.risk} /> : null}
          <OverdueReceivables
            receivables={overdueReceivables}
            sourceNote={notePlace === "overdue" ? sourceNote : undefined}
          />
          {notePlace === "old" ? (
            <SpreadsheetReceivables
              receivables={spreadsheetReceivables}
              sourceNote={sourceNote}
            />
          ) : null}
        </div>
        <ErpData profile={profile.data} />
      </div>
    </div>
  );
}
