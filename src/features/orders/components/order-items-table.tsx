import { useId, useRef, useState } from "react";

import { formatCents } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import type { DataTableColumn } from "@/shared/ui/data-table";

import { QUANTITY_MESSAGE, parseQuantity } from "../types/order";
import type { Order, OrderItem } from "../types/order";

type OrderItemsTableProps = {
  order: Order;
  editable: boolean;
  onChange: (productCode: string, quantity: number) => Promise<unknown>;
  onRemove: (productCode: string) => Promise<unknown>;
};

// Sent on Enter or when the field loses focus, only once per new valid value.
function QuantityField({
  item,
  onChange,
}: {
  item: OrderItem;
  onChange: OrderItemsTableProps["onChange"];
}) {
  const unitId = useId();
  const errorId = useId();
  const [text, setText] = useState(String(item.quantity));
  const [error, setError] = useState<string | undefined>();
  const sent = useRef(item.quantity);

  function commit() {
    const quantity = parseQuantity(text);
    if (quantity === null) {
      setError(QUANTITY_MESSAGE);
      return;
    }
    setError(undefined);
    if (quantity === sent.current) return;
    sent.current = quantity;
    onChange(item.productCode, quantity).catch(() => {
      // The editor says why; the same value can be sent again.
      sent.current = item.quantity;
    });
  }

  return (
    <span className="flex flex-col items-start gap-xs">
      <input
        aria-label={`Quantidade de ${item.description}`}
        inputMode="numeric"
        autoComplete="off"
        value={text}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${unitId} ${errorId}` : unitId}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        onBlur={commit}
        className={`h-11 w-20 rounded-md border bg-surface px-sm text-right text-base text-primary tabular-nums outline-hidden focus:shadow-focus-ring tablet:text-body ${error ? "border-status-error-ink" : "border-field-border focus:border-primary"}`}
      />
      {/* The ERP sale unit, without conversion (RN-06). */}
      <span id={unitId} className="text-small text-muted">
        {item.unit}
      </span>
      {error ? (
        <span id={errorId} className="text-small text-status-error-ink">
          {error}
        </span>
      ) : null}
    </span>
  );
}

export function OrderItemsTable({
  order,
  editable,
  onChange,
  onRemove,
}: OrderItemsTableProps) {
  const columns: DataTableColumn<OrderItem>[] = [
    {
      key: "product",
      header: "Produto",
      render: (item) => (
        <span className="flex flex-col items-start gap-xs">
          {item.description}
          <span className="text-small font-normal text-muted">
            {item.productCode}
          </span>
          {/* Below 1024 px the price and subtotal columns go away. */}
          <span className="text-small font-normal text-muted desktop-sm:hidden">
            {`${formatCents(item.unitPriceCents)} · Subtotal ${formatCents(item.subtotalCents)}`}
          </span>
        </span>
      ),
    },
    {
      key: "quantity",
      header: "Quantidade",
      render: (item) =>
        editable ? (
          // A new version of the order starts the field again.
          <QuantityField
            key={`${item.productCode}-${String(order.contentVersion)}`}
            item={item}
            onChange={onChange}
          />
        ) : (
          `${String(item.quantity)} ${item.unit}`
        ),
    },
    {
      key: "unitPrice",
      header: "Preço unitário",
      align: "right",
      secondary: true,
      render: (item) => formatCents(item.unitPriceCents),
    },
    {
      key: "subtotal",
      header: "Subtotal",
      align: "right",
      secondary: true,
      render: (item) => formatCents(item.subtotalCents),
    },
  ];

  if (editable) {
    columns.push({
      key: "remove",
      header: "",
      render: (item) => (
        <Button
          variant="danger"
          aria-label={`Remover ${item.description}`}
          // The S2-01 Button wraps anywhere; at 390 px "Remover" broke in two.
          className="whitespace-nowrap"
          onClick={() => void onRemove(item.productCode).catch(() => undefined)}
        >
          Remover
        </Button>
      ),
    });
  }

  return (
    <DataTable
      caption="Itens do pedido"
      columns={columns}
      rows={order.items}
      getRowKey={(item) => item.productCode}
      emptyState={{
        title: "Nenhum item ainda",
        description: "Busque um produto acima.",
      }}
    />
  );
}
