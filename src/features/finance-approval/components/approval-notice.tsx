import type { ReactNode } from "react";

import { Alert } from "@/shared/ui/alert";

import { formatDayTime } from "../lib/format";
import type { OrderApproval } from "../types/finance-approval";
import { AwaitingFinance } from "./awaiting-finance";

type ApprovalNoticeProps = {
  status: string;
  // The `approval` field of the order.
  approval: OrderApproval;
  // "Cancelar pedido", given by the page for a refused order.
  cancelAction?: ReactNode;
};

// What the seller sees of the finance decision, next to the send block.
export function ApprovalNotice({
  status,
  approval,
  cancelAction,
}: ApprovalNoticeProps) {
  if (status === "AWAITING_FINANCE") {
    return <AwaitingFinance decisionDueAt={approval?.decisionDueAt ?? null} />;
  }

  if (status === "REFUSED") {
    return (
      <Alert tone="error" title="Pedido recusado" actions={cancelAction}>
        {/* Typed by finance: shown as text, never as HTML. */}
        <p>
          Recusado pelo financeiro:{" "}
          {approval?.decisionReason ?? "sem motivo registrado"}
        </p>
      </Alert>
    );
  }

  if (
    status === "SEND_ERROR" &&
    approval?.decision === "APPROVED" &&
    approval.validUntil
  ) {
    return (
      <p className="text-label text-ink">
        Aprovação válida até {formatDayTime(approval.validUntil)}
      </p>
    );
  }

  return null;
}
