import { Alert } from "@/shared/ui/alert";

export function OutsidePortfolioNotice({ name }: { name: string }) {
  return (
    <Alert tone="attention" title="Cliente de outra carteira">
      Este documento é de {name}, que não está na sua carteira. Encaminhe ao
      vendedor responsável.
    </Alert>
  );
}
