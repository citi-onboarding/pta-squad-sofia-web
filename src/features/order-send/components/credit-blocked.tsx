import type { ReactNode } from "react";

import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { formatCents } from "../lib/format-cents";
import type { SubmissionResult } from "../types/order-submission";

type CreditBlockedProps = {
  credit: SubmissionResult["credit"];
  sending: boolean;
  onEdit: () => void;
  onSendAgain: () => void;
  // "Encaminhar ao financeiro" and "Cancelar" from S2-08, given by the page.
  blockedActions?: ReactNode;
};

// The block never expires: it stays until the seller edits, sends again,
// forwards, or cancels the order.
export function CreditBlocked({
  credit,
  sending,
  onEdit,
  onSendAgain,
  blockedActions,
}: CreditBlockedProps) {
  return (
    <Alert
      tone="attention"
      title="Bloqueado por crédito"
      actions={
        <>
          <Button onClick={onEdit} disabled={sending}>
            Editar pedido
          </Button>
          <Button variant="primary" loading={sending} onClick={onSendAgain}>
            {sending ? "Enviando ao ERP…" : "Enviar de novo"}
          </Button>
          {blockedActions}
        </>
      }
    >
      {credit ? (
        <p>
          Limite disponível {formatCents(credit.availableCreditCents)} · Total{" "}
          {formatCents(credit.totalCents)} · Excesso{" "}
          {formatCents(credit.excessCents)}
        </p>
      ) : (
        <p>O total passa do limite disponível do cliente.</p>
      )}
    </Alert>
  );
}
