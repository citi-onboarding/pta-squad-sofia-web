import { Alert } from "@/shared/ui/alert";

import { documentErrorMessage } from "../api/document-errors";

type ReadingStateProps = {
  isReading?: boolean;
  error?: unknown;
  unreadable?: boolean;
};

export function ReadingState({
  isReading = false,
  error,
  unreadable = false,
}: ReadingStateProps) {
  if (isReading) {
    return (
      <p role="status" className="text-body text-primary">
        Lendo o documento…
      </p>
    );
  }
  if (error != null) {
    return (
      <Alert tone="error" title="Não foi possível enviar o documento">
        {documentErrorMessage(error)}
      </Alert>
    );
  }
  if (unreadable) {
    return (
      <Alert tone="attention" title="Não foi possível ler este arquivo">
        {null}
      </Alert>
    );
  }
  return null;
}
