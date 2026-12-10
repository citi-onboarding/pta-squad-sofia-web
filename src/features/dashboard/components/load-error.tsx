import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

// The same error of the dashboard screens, with a way to try again.
export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      title="Não foi possível carregar agora"
      actions={
        <Button variant="navy" onClick={onRetry}>
          Tentar de novo
        </Button>
      }
    >
      {null}
    </Alert>
  );
}
