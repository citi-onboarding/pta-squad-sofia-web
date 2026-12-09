import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { formatCents } from "../lib/format-cents";
import type { PriceChange } from "../types/order-submission";

type PriceConfirmationProps = {
  change: PriceChange;
  sending: boolean;
  onConfirm: () => void;
};

// Nothing was sent: the seller sees the new prices and sends again with the
// new version.
export function PriceConfirmation({
  change,
  sending,
  onConfirm,
}: PriceConfirmationProps) {
  const count = change.items.length;
  const title =
    count === 1 ? "1 item mudou de preço" : `${count} itens mudaram de preço`;

  return (
    <Alert
      tone="attention"
      title={title}
      actions={
        <Button variant="primary" loading={sending} onClick={onConfirm}>
          {sending ? "Enviando ao ERP…" : "Confirmar e enviar"}
        </Button>
      }
    >
      <ul className="flex flex-col gap-xs">
        {change.items.map((item) => (
          <li key={item.productCode}>
            {item.productCode}: {formatCents(item.oldUnitPriceCents)} →{" "}
            {formatCents(item.newUnitPriceCents)}
          </li>
        ))}
      </ul>
      <p className="mt-sm">Novo total {formatCents(change.totalCents)}</p>
    </Alert>
  );
}
