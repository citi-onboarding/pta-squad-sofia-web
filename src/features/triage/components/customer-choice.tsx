import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import type { TriageResult } from "../types/triage";

interface CustomerChoiceProps {
  candidates: TriageResult["candidates"];
  choosing: boolean;
  error: string | null;
  // S3-06 (B4): every option may be chosen, whatever its portfolio.
  anyPortfolio?: boolean;
  onChoose: (customerCode: string) => void;
}

// A candidate of another portfolio shows only its name: the API refuses it,
// except from the sales manager on a contract.
export function CustomerChoice({
  candidates,
  choosing,
  error,
  anyPortfolio = false,
  onChoose,
}: CustomerChoiceProps) {
  if (candidates.length === 0) {
    return <p>Nenhum cliente encontrado no documento.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Clientes possíveis" className="flex flex-col gap-2">
        {candidates.map((candidate) => {
          const blocked = candidate.outsidePortfolio && !anyPortfolio;
          return (
            <li
              key={candidate.code}
              className="flex items-center justify-between gap-3"
            >
              {/* The name wraps; the button keeps its label on one line. */}
              <span className="min-w-0 wrap-anywhere">
                {blocked
                  ? candidate.name
                  : `${candidate.name} · ${candidate.code}`}
              </span>
              {!blocked && (
                <Button
                  className="shrink-0"
                  disabled={choosing}
                  onClick={() => onChoose(candidate.code)}
                >
                  É este
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {error !== null && (
        <Alert tone="error" title="Escolha não salva">
          {error}
        </Alert>
      )}
    </div>
  );
}
