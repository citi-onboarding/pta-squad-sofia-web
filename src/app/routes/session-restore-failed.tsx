import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

type SessionRestoreFailedProps = {
  onRetry: () => void;
  onSignOut: () => void;
};

export function SessionRestoreFailed({
  onRetry,
  onSignOut,
}: SessionRestoreFailedProps) {
  return (
    <main className="flex min-h-screen items-center justify-center p-lg">
      <Alert
        tone="error"
        title="Não foi possível abrir o portal agora"
        actions={
          <>
            <Button variant="primary" onClick={onRetry}>
              Tentar de novo
            </Button>
            <Button onClick={onSignOut}>Sair</Button>
          </>
        }
      >
        A sua sessão continua guardada. Tente de novo em instantes.
      </Alert>
    </main>
  );
}
