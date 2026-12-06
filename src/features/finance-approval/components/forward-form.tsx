import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Button } from "@/shared/ui/button";

import { forwardOrder } from "../api/forward-order";
import type { ForwardResult } from "../types/finance-approval";
import { AwaitingFinance } from "./awaiting-finance";
import { TextForm } from "./text-form";

type ForwardFormProps = {
  client: ApiClient;
  orderId: string;
  // The page reloads the order after the forward.
  onForwarded?: (result: ForwardResult) => void;
};

function failureOf(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "O pedido não está mais bloqueado por crédito. Recarregue a página.";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "Pedido não encontrado.";
  }
  return "Não foi possível encaminhar agora. Tente de novo em instantes.";
}

// US-008: the seller sends a credit-blocked order to finance with a reason.
export function ForwardForm({
  client,
  orderId,
  onForwarded,
}: ForwardFormProps) {
  const [open, setOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: (justification: string) =>
      forwardOrder(client, orderId, justification),
    onSuccess: (result) => onForwarded?.(result),
  });

  if (mutation.data) {
    return <AwaitingFinance decisionDueAt={null} />;
  }

  if (!open) {
    return (
      <Button variant="navy" onClick={() => setOpen(true)}>
        Encaminhar ao financeiro
      </Button>
    );
  }

  return (
    <TextForm
      label="Justificativa"
      submitLabel="Enviar ao financeiro"
      submitVariant="navy"
      sending={mutation.isPending}
      failure={mutation.isError ? failureOf(mutation.error) : null}
      onSubmit={(text) => mutation.mutate(text)}
      onBack={() => {
        mutation.reset();
        setOpen(false);
      }}
    />
  );
}
