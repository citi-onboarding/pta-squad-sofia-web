import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

type SendErrorProps = {
  message: string | null;
  sending: boolean;
  onRetry: () => void;
};

// "Tentar de novo" resends with the same key, so it can't create a second
// order in the ERP.
export function SendError({ message, sending, onRetry }: SendErrorProps) {
  return (
    <Alert
      tone="error"
      title="Erro de envio"
      actions={
        <Button variant="primary" loading={sending} onClick={onRetry}>
          {sending ? "Enviando ao ERP…" : "Tentar de novo"}
        </Button>
      }
    >
      <p>{message ?? "Não foi possível enviar ao ERP."}</p>
    </Alert>
  );
}
