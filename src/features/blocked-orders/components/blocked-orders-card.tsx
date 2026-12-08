import { useState } from "react";

import { formatCents } from "@/shared/lib/money";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { ColorField } from "@/shared/ui/color-field";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { Section } from "@/shared/ui/section";
import { Skeleton } from "@/shared/ui/skeleton";

import type { BlockedOrdersSummary } from "../api/get-blocked-summary";

type SellerRow = BlockedOrdersSummary["bySeller"][number] & {
  position: number;
};

const SELLERS_PER_PAGE = 50;

const SELLER_COLUMNS: DataTableColumn<SellerRow>[] = [
  { key: "seller", header: "Vendedor", render: (seller) => seller.sellerName },
  { key: "count", header: "Pedidos", render: (seller) => seller.count },
  {
    key: "total",
    header: "Valor total",
    // The value column already keeps the currency symbol and amount together.
    render: (seller) => formatCents(seller.totalCents).replace("\u00a0", " "),
    align: "right",
  },
];

const EMPTY_SUMMARY = {
  title: "Nenhum pedido bloqueado por crédito",
  description: "O resumo é atualizado ao voltar a esta aba.",
};

type BlockedOrdersCardProps = {
  summary: BlockedOrdersSummary | undefined;
  isError: boolean;
  onRetry: () => void;
};

function BlockedOrdersContent({
  summary,
  isError,
  onRetry,
}: BlockedOrdersCardProps) {
  const [selectedPage, setSelectedPage] = useState(0);
  const sellerCount = summary?.bySeller.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(sellerCount / SELLERS_PER_PAGE));
  const currentPage = Math.min(selectedPage, pageCount - 1);

  // A refreshed summary can remove the selected page.
  if (currentPage !== selectedPage) {
    setSelectedPage(currentPage);
  }

  if (isError) {
    return (
      <Alert
        tone="error"
        title="Não foi possível carregar agora"
        actions={
          <Button variant="navy" onClick={onRetry}>
            Tentar de novo
          </Button>
        }
      >
        {null}
      </Alert>
    );
  }

  if (summary?.count === 0) {
    return <EmptyState {...EMPTY_SUMMARY} />;
  }

  const pageStart = currentPage * SELLERS_PER_PAGE;
  const rows =
    summary?.bySeller
      .slice(pageStart, pageStart + SELLERS_PER_PAGE)
      .map((seller, index) => ({ ...seller, position: pageStart + index })) ??
    [];

  return (
    <div className="space-y-md">
      {summary ? (
        <>
          <ColorField label="Pedidos" value={String(summary.count)} />
          <dl className="flex flex-wrap gap-sm">
            <dt className="text-body text-muted">Valor total</dt>
            <dd className="ml-auto text-right text-body-strong text-primary tabular-nums">
              {formatCents(summary.totalCents)}
            </dd>
          </dl>
        </>
      ) : (
        <>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="ml-auto h-5 w-36" />
        </>
      )}
      <DataTable
        caption="Pedidos bloqueados por vendedor"
        columns={SELLER_COLUMNS}
        rows={rows}
        getRowKey={(seller) => String(seller.position)}
        emptyState={EMPTY_SUMMARY}
        loading={summary === undefined}
      />
      {pageCount > 1 && (
        <nav
          aria-label="Paginação de vendedores"
          className="flex flex-wrap items-center justify-between gap-sm"
        >
          <Button
            disabled={currentPage === 0}
            onClick={() => setSelectedPage(currentPage - 1)}
          >
            Página anterior
          </Button>
          <p role="status" className="text-small text-muted">
            Página {currentPage + 1} de {pageCount}
          </p>
          <Button
            disabled={currentPage === pageCount - 1}
            onClick={() => setSelectedPage(currentPage + 1)}
          >
            Próxima página
          </Button>
        </nav>
      )}
    </div>
  );
}

export function BlockedOrdersCard(props: BlockedOrdersCardProps) {
  return (
    <Section title="Pedidos bloqueados por crédito">
      <BlockedOrdersContent {...props} />
    </Section>
  );
}
