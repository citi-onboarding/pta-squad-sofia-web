import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Button } from "@/shared/ui/button";

import { cancelBlockedOrder } from "../api/cancel-blocked-order";
import { TextForm } from "./text-form";

type CancelOrderButtonProps = {
  client: ApiClient;
  orderId: string;
  // The page says the order was cancelled and leaves it.
  onCancelled?: () => void;
};

function failureOf(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "Este pedido não pode mais ser cancelado aqui. Recarregue a página.";
  }
  return "Não foi possível cancelar agora. Tente de novo em instantes.";
}

// RN-12: a credit-blocked or refused order is cancelled by its seller, with a
// reason kept in the history.
export function CancelOrderButton({
  client,
  orderId,
  onCancelled,
}: CancelOrderButtonProps) {
  const [open, setOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: (reason: string) => cancelBlockedOrder(client, orderId, reason),
    onSuccess: () => onCancelled?.(),
  });

  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        Cancelar pedido
      </Button>
    );
  }

  return (
    <TextForm
      label="Motivo do cancelamento"
      submitLabel="Confirmar cancelamento"
      submitVariant="danger"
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
