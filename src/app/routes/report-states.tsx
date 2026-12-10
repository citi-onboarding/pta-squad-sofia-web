import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

// The loading and failure states of the administrator screens (S3-09).
export function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-md border-t-2 border-rule pt-md">
      <p role="status" className="sr-only">
        Carregando
      </p>
      {["1", "2", "3", "4", "5", "6"].map((row) => (
        <Skeleton key={row} className="h-11 w-full" />
      ))}
    </div>
  );
}

export function ReportFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      tone="error"
      title="Não foi possível carregar"
      actions={
        <Button variant="secondary" onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    >
      Os dados não chegaram agora.
    </Alert>
  );
}
