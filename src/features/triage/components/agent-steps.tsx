import type { TriageResult } from "../types/triage";

export function AgentSteps({ steps }: { steps: TriageResult["steps"] }) {
  if (steps.length === 0) {
    return null;
  }
  return (
    <ol aria-label="Passos da triagem" className="list-decimal pl-5 text-sm">
      {steps.map((step, index) => (
        <li key={index}>
          {step.summary}
          {step.refused && " (recusado)"}
        </li>
      ))}
    </ol>
  );
}
