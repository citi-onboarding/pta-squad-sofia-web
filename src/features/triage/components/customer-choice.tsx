import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import type { TriageResult } from "../types/triage";

interface CustomerChoiceProps {
  candidates: TriageResult["candidates"];
  choosing: boolean;
  error: string | null;
  onChoose: (customerCode: string) => void;
}

// A candidate of another portfolio shows only its name: the API refuses it.
export function CustomerChoice({
  candidates,
  choosing,
  error,
  onChoose,
}: CustomerChoiceProps) {
  if (candidates.length === 0) {
    return <p>Nenhum cliente encontrado no documento.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Clientes possíveis" className="flex flex-col gap-2">
        {candidates.map((candidate) => (
          <li
            key={candidate.code}
            className="flex items-center justify-between gap-3"
          >
            <span>
              {candidate.outsidePortfolio
                ? candidate.name
                : `${candidate.name} · ${candidate.code}`}
            </span>
            {!candidate.outsidePortfolio && (
              <Button
                disabled={choosing}
                onClick={() => onChoose(candidate.code)}
              >
                É este
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error !== null && (
        <Alert tone="error" title="Escolha não salva">
          {error}
        </Alert>
      )}
    </div>
  );
}
