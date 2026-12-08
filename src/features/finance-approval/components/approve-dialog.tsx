import { Dialog } from "@base-ui/react/dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Button } from "@/shared/ui/button";
import { useToast } from "@/shared/ui/use-toast";

import { approveOrder } from "../api/approve-order";
import { formatCents } from "../lib/format";
import { APPROVALS_KEY } from "../queries/approvals-queries";
import type { ApproveResult, QueueEntry } from "../types/finance-approval";
import { DecisionDialog } from "./decision-dialog";
import { GONE_MESSAGE, isGone } from "./decision-failure";

const UNCONFIRMED_MESSAGE =
  "Não foi possível confirmar a aprovação. A lista foi atualizada; confira o pedido antes de tentar de novo.";

type ApproveDialogProps = {
  client: ApiClient;
  entry: QueueEntry;
};

// What happened to the automatic send right after the approval.
function sendNews(result: ApproveResult) {
  switch (result.status) {
    case "SENT_TO_ERP":
      return {
        ok: true,
        text: `Pedido aprovado e enviado ao ERP · nº ${String(result.erpOrderNumber ?? "")}`,
      };
    case "SEND_ERROR":
      return {
        ok: false,
        text: "Pedido aprovado. O envio ao ERP falhou; o vendedor pode tentar de novo.",
      };
    case "AWAITING_FINANCE":
      return {
        ok: false,
        text: `Pedido aprovado, mas voltou para a fila: ${result.reason ?? "o pedido mudou"}`,
      };
    case "REJECTED_BY_ERP":
      return {
        ok: false,
        text: `Pedido aprovado, mas o ERP recusou o envio: ${result.reason ?? "sem motivo informado"}`,
      };
    case "CREDIT_BLOCKED":
      return {
        ok: false,
        text: "Pedido aprovado, mas ficou bloqueado por crédito no envio.",
      };
    default:
      return { ok: true, text: "Pedido aprovado." };
  }
}

// Finance approves the order as it is: no amount is typed (card S2-08).
export function ApproveDialog({ client, entry }: ApproveDialogProps) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => approveOrder(client, entry.orderId),
    onSuccess: (result) => {
      const news = sendNews(result);
      if (news.ok) toast.showSuccess(news.text);
      else toast.showFailure(news.text);
      setOpen(false);
    },
    onError: (error) => {
      if (isGone(error)) {
        toast.showFailure(GONE_MESSAGE);
        setOpen(false);
        return;
      }
      if (error instanceof ApiError && error.status >= 500) {
        // The approval commits before the send: it may have gone through.
        toast.showFailure(UNCONFIRMED_MESSAGE);
        setOpen(false);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: APPROVALS_KEY }),
  });
  const failed =
    mutation.isError &&
    !isGone(mutation.error) &&
    !(mutation.error instanceof ApiError && mutation.error.status >= 500);

  return (
    <DecisionDialog
      triggerLabel="Aprovar"
      triggerName={`Aprovar o pedido de ${entry.customer.legalName}`}
      triggerVariant="navy"
      title={`Aprovar o pedido de ${entry.customer.legalName}?`}
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        mutation.reset();
        setOpen(next);
      }}
    >
      <Dialog.Description className="text-body text-ink">
        Aprovar o pedido de {formatCents(entry.totalCents)}, válido por 24 h
      </Dialog.Description>
      <p className="text-small text-muted">
        O pedido vai para o ERP logo depois da aprovação.
      </p>
      {failed ? (
        <p role="alert" className="text-small text-status-error-ink">
          Não foi possível aprovar agora. Tente de novo em instantes.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-sm">
        <Button
          variant="primary"
          loading={mutation.isPending}
          onClick={() => {
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          Aprovar
        </Button>
        <Dialog.Close
          render={<Button variant="secondary" disabled={mutation.isPending} />}
        >
          Voltar
        </Dialog.Close>
      </div>
    </DecisionDialog>
  );
}
