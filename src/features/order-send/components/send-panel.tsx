import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { StatusBadge } from "@/shared/ui/status-badge";
import { useToast } from "@/shared/ui/use-toast";

import {
  editOrder,
  readSendFailure,
  retryOrder,
  submitOrder,
} from "../api/order-submission";
import type { SendFailure } from "../api/order-submission";
import type { SubmissionResult } from "../types/order-submission";
import { CreditBlocked } from "./credit-blocked";
import { PriceConfirmation } from "./price-confirmation";
import { RejectedByErp } from "./rejected-by-erp";
import { SendError } from "./send-error";

export type SendPanelOrder = {
  id: string;
  status: string;
  contentVersion: number;
};

type SendPanelProps = {
  client: ApiClient;
  order: SendPanelOrder;
  // The page opens /pedidos/:id/editar after "Editar pedido".
  onEdited: (orderId: string) => void;
  // The page reloads the order after each answer.
  onChanged?: (result: SubmissionResult) => void;
  // S2-08 puts "Encaminhar ao financeiro" and "Cancelar" here.
  blockedActions?: ReactNode;
};

type Action =
  { kind: "submit"; version: number } | { kind: "retry" } | { kind: "edit" };

const failureTitles: Record<
  Exclude<SendFailure["kind"], "price-changed">,
  {
    tone: "error" | "attention" | "info";
    title: string;
  }
> = {
  "customer-blocked": { tone: "error", title: "Envio bloqueado" },
  "erp-not-checked": { tone: "attention", title: "Nada foi enviado" },
  "order-changed": { tone: "info", title: "O pedido mudou" },
  unexpected: { tone: "error", title: "Não foi possível concluir" },
};

export function SendPanel({
  client,
  order,
  onEdited,
  onChanged,
  blockedActions,
}: SendPanelProps) {
  const toast = useToast();
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [failure, setFailure] = useState<SendFailure | null>(null);

  const mutation = useMutation({
    mutationFn: (action: Action) => {
      if (action.kind === "submit") {
        return submitOrder(client, order.id, action.version);
      }
      return action.kind === "retry"
        ? retryOrder(client, order.id)
        : editOrder(client, order.id);
    },
    onMutate: () => setFailure(null),
    onSuccess: (answer, action) => {
      setResult(answer);
      onChanged?.(answer);
      if (answer.status === "SENT_TO_ERP" && answer.erpOrderNumber !== null) {
        toast.showSuccess(
          `Pedido enviado ao ERP · nº ${String(answer.erpOrderNumber)}`,
        );
      }
      if (action.kind === "edit") onEdited(order.id);
    },
    onError: (error) => setFailure(readSendFailure(error)),
  });

  const sending = mutation.isPending;
  const status = result?.status ?? order.status;
  const version =
    failure?.kind === "price-changed"
      ? failure.change.contentVersion
      : order.contentVersion;

  function run(action: Action) {
    // A second click while the first is on its way does nothing.
    if (!mutation.isPending) mutation.mutate(action);
  }

  const send = () => run({ kind: "submit", version });
  const edit = () => run({ kind: "edit" });

  function body() {
    if (failure?.kind === "price-changed") {
      return (
        <PriceConfirmation
          change={failure.change}
          sending={sending}
          onConfirm={send}
        />
      );
    }

    switch (status) {
      case "DRAFT":
        return (
          <Button variant="primary" loading={sending} onClick={send}>
            {sending ? "Enviando ao ERP…" : "Enviar ao ERP"}
          </Button>
        );
      case "SENDING":
        return (
          <Button variant="primary" loading>
            Enviando ao ERP…
          </Button>
        );
      case "SENT_TO_ERP":
        return (
          <p className="flex items-center gap-sm">
            <StatusBadge status="SENT_TO_ERP" />
            {result?.erpOrderNumber != null ? (
              <span className="text-label">· nº {result.erpOrderNumber}</span>
            ) : null}
          </p>
        );
      case "CREDIT_BLOCKED":
        return (
          <CreditBlocked
            credit={result?.credit ?? null}
            sending={sending}
            onEdit={edit}
            onSendAgain={send}
            blockedActions={blockedActions}
          />
        );
      case "SEND_ERROR":
        return (
          <SendError
            message={result?.message ?? null}
            sending={sending}
            onRetry={() => run({ kind: "retry" })}
          />
        );
      case "REJECTED_BY_ERP":
        return (
          <RejectedByErp
            reason={result?.reason ?? null}
            editing={sending}
            onEdit={edit}
          />
        );
      default:
        return <StatusBadge status={status} />;
    }
  }

  return (
    <section aria-label="Envio ao ERP" className="flex flex-col gap-md">
      {failure && failure.kind !== "price-changed" ? (
        <Alert
          tone={failureTitles[failure.kind].tone}
          title={failureTitles[failure.kind].title}
        >
          <p>{failure.message}</p>
        </Alert>
      ) : null}
      {body()}
    </section>
  );
}
