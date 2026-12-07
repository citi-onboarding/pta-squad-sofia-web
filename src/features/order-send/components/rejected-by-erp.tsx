import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

type RejectedByErpProps = {
  reason: string | null;
  editing: boolean;
  onEdit: () => void;
};

export function RejectedByErp({ reason, editing, onEdit }: RejectedByErpProps) {
  return (
    <Alert
      tone="error"
      title="Recusado pelo ERP"
      actions={
        <Button loading={editing} onClick={onEdit}>
          Editar pedido
        </Button>
      }
    >
      <p>{reason ?? "O ERP recusou o pedido."}</p>
    </Alert>
  );
}
