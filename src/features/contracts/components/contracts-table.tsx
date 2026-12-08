import { formatCalendarDate } from "@/shared/lib/datetime";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";

import type { Contract } from "../types/contract";
import { customerLabel } from "./customer-label";
import { SituationBadge } from "./situation-badge";

export type ContractsTableProps = {
  contracts: Contract[];
  loading: boolean;
  onOpenAmendments: (contract: Contract) => void;
};

const noticeText = (days: number) => `${String(days)} dias`;

function AmendmentsButton({
  contract,
  onOpen,
  narrow = false,
}: {
  contract: Contract;
  onOpen: (contract: Contract) => void;
  narrow?: boolean;
}) {
  const count = contract.amendments.length;

  if (count === 0) return null;

  const label = count === 1 ? "1 aditivo" : `${String(count)} aditivos`;

  return (
    <button
      type="button"
      // The name starts with the visible words and says which contract.
      aria-label={`${label} do contrato ${contract.number}`}
      // On a phone a tap target is 44 px tall at least.
      className={`self-start text-left text-label text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${narrow ? "min-h-11" : ""}`}
      onClick={() => onOpen(contract)}
    >
      {label}
    </button>
  );
}

function columns(
  onOpen: (contract: Contract) => void,
): DataTableColumn<Contract>[] {
  return [
    {
      key: "customer",
      header: "Cliente",
      // Below 1024 px the number, end, notice and deadline columns go away, so
      // they show here, as in the S2-05 and S2-09 tables.
      render: (contract) => (
        <span className="flex flex-col">
          <span className="wrap-break-word max-desktop-sm:w-0 max-desktop-sm:min-w-full">
            {customerLabel(contract)}
          </span>
          <span className="text-small font-normal text-muted">
            {contract.customerCode}
          </span>
          <span className="text-small font-normal text-muted desktop-sm:hidden">
            {[
              contract.number,
              `Fim ${formatCalendarDate(contract.endDate)}`,
              `Aviso prévio ${noticeText(contract.noticeDays)}`,
              `Data limite ${formatCalendarDate(contract.noticeDeadline)}`,
            ].join(" · ")}
          </span>
        </span>
      ),
      after: (contract) =>
        contract.amendments.length > 0 ? (
          <span className="flex desktop-sm:hidden">
            <AmendmentsButton contract={contract} onOpen={onOpen} narrow />
          </span>
        ) : null,
    },
    {
      key: "number",
      header: "Número",
      secondary: true,
      render: (contract) => (
        <span className="flex flex-col gap-xs">
          <span className="whitespace-nowrap">{contract.number}</span>
          <AmendmentsButton contract={contract} onOpen={onOpen} />
        </span>
      ),
    },
    {
      key: "end",
      header: "Fim",
      secondary: true,
      render: ({ endDate }) => formatCalendarDate(endDate),
    },
    {
      key: "notice",
      header: "Aviso prévio",
      secondary: true,
      render: ({ noticeDays }) => noticeText(noticeDays),
    },
    {
      key: "deadline",
      header: "Data limite",
      secondary: true,
      render: ({ noticeDeadline }) => formatCalendarDate(noticeDeadline),
    },
    {
      key: "situation",
      header: "Situação",
      render: (contract) => <SituationBadge contract={contract} />,
    },
  ];
}

export function ContractsTable({
  contracts,
  loading,
  onOpenAmendments,
}: ContractsTableProps) {
  return (
    <DataTable
      caption="Contratos"
      columns={columns(onOpenAmendments)}
      rows={contracts}
      getRowKey={(contract) => contract.id}
      loading={loading}
      emptyState={{
        title: "Nenhum contrato salvo",
        description: "Os contratos entram pela triagem de documentos.",
      }}
    />
  );
}
