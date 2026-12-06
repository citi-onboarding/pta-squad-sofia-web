import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { useToast } from "@/shared/ui/use-toast";

import { refuseOrder } from "../api/refuse-order";
import { APPROVALS_KEY } from "../queries/approvals-queries";
import type { QueueEntry } from "../types/finance-approval";
import { DecisionDialog } from "./decision-dialog";
import { GONE_MESSAGE, isGone } from "./decision-failure";
import { TextForm } from "./text-form";

type RefuseDialogProps = {
  client: ApiClient;
  entry: QueueEntry;
};

// A refusal always has a reason, which the seller reads on the order.
export function RefuseDialog({ client, entry }: RefuseDialogProps) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (reason: string) => refuseOrder(client, entry.orderId, reason),
    onSuccess: () => {
      toast.showSuccess("Pedido recusado.");
      setOpen(false);
    },
    onError: (error) => {
      if (isGone(error)) {
        toast.showFailure(GONE_MESSAGE);
        setOpen(false);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: APPROVALS_KEY }),
  });
  const close = (next: boolean) => {
    if (mutation.isPending) return;
    mutation.reset();
    setOpen(next);
  };

  return (
    <DecisionDialog
      triggerLabel="Recusar"
      triggerName={`Recusar o pedido de ${entry.customer.legalName}`}
      triggerVariant="danger"
      title={`Recusar o pedido de ${entry.customer.legalName}?`}
      open={open}
      onOpenChange={close}
    >
      <TextForm
        framed={false}
        label="Motivo da recusa"
        submitLabel="Recusar"
        submitVariant="danger"
        sending={mutation.isPending}
        failure={
          mutation.isError && !isGone(mutation.error)
            ? "Não foi possível recusar agora. Tente de novo em instantes."
            : null
        }
        onSubmit={(reason) => mutation.mutate(reason)}
        onBack={() => close(false)}
      />
    </DecisionDialog>
  );
}
