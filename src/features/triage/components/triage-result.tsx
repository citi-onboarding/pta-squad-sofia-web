import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import {
  CHOICE_FAILED,
  chooseCustomer,
  readTriageFailure,
} from "../api/triage";
import { triageQueryKey, triageQueryOptions } from "../queries/triage-queries";
import type { TriageResult as Result } from "../types/triage";

import { AgentSteps } from "./agent-steps";
import { CustomerChoice } from "./customer-choice";
import { OutsidePortfolioNotice } from "./outside-portfolio-notice";

const TYPE_LABELS: Record<Result["documentType"], string> = {
  ORDER: "Pedido",
  CONTRACT: "Contrato",
  OTHER: "Outro documento",
};

export interface TriageResultProps {
  client: ApiClient;
  documentId: string;
  // S3-06 (A11): shown at the end of the block when the document is a
  // contract. The page fills it by role; the triage does not know contracts.
  contractNotice?: ReactNode;
  // S3-06 (B4): the sales manager may choose any customer of a contract.
  canChooseAnyOnContract?: boolean;
  onCustomerChosen?: () => void;
  // S3-05: the page's order review, for an order whose customer is known and
  // in the portfolio.
  renderOrderReview?: () => ReactNode;
}

// Every text from the API goes in as React text, never as HTML.
export function TriageResult({
  client,
  documentId,
  contractNotice,
  canChooseAnyOnContract = false,
  onCustomerChosen,
  renderOrderReview,
}: TriageResultProps) {
  const queryClient = useQueryClient();
  const triage = useQuery(triageQueryOptions(client, documentId));
  const choice = useMutation({
    mutationFn: (customerCode: string) =>
      chooseCustomer(client, documentId, customerCode),
    onSuccess: (chosen) => {
      queryClient.setQueryData(triageQueryKey(documentId), chosen);
      onCustomerChosen?.();
    },
  });

  if (triage.isFetching && triage.data === undefined) {
    return <p role="status">Analisando o documento…</p>;
  }
  if (triage.isError) {
    const failure = readTriageFailure(triage.error);
    return (
      <Alert
        tone="error"
        title="Triagem não concluída"
        actions={
          failure.canRetry ? (
            <Button onClick={() => void triage.refetch()}>
              Tentar de novo
            </Button>
          ) : undefined
        }
      >
        {failure.message}
      </Alert>
    );
  }
  const result = triage.data;
  if (result === undefined) {
    return null;
  }

  // B4: on a contract the sales manager chooses among the found customer and
  // the candidates, until a choice is made here.
  const anyPortfolio =
    canChooseAnyOnContract && result.documentType === "CONTRACT";
  const chosenHere = choice.data?.documentId === documentId;
  const options =
    anyPortfolio && result.customer !== null
      ? [
          result.customer,
          ...result.candidates.filter(
            ({ code }) => code !== result.customer?.code,
          ),
        ]
      : result.candidates;
  const settled =
    result.customer !== null && (!anyPortfolio || chosenHere)
      ? result.customer
      : null;

  return (
    <section aria-label="Resultado da triagem" className="flex flex-col gap-3">
      <p className="font-medium">{TYPE_LABELS[result.documentType]}</p>
      <p>{result.reason}</p>
      {settled !== null ? (
        settled.outsidePortfolio && !anyPortfolio ? (
          <OutsidePortfolioNotice name={settled.name} />
        ) : (
          <p className="font-medium">
            {settled.name} · {settled.code}
          </p>
        )
      ) : (
        <CustomerChoice
          candidates={options}
          anyPortfolio={anyPortfolio}
          choosing={choice.isPending}
          error={
            choice.isError
              ? readTriageFailure(choice.error, CHOICE_FAILED).message
              : null
          }
          onChoose={(code) => choice.mutate(code)}
        />
      )}
      {result.observations.length > 0 && (
        <ul aria-label="Observações">
          {result.observations.map((observation, index) => (
            <li key={index}>
              <p>{observation.text}</p>
              {observation.fromDocument && (
                <p className="text-sm text-muted">
                  escrito no documento · não foi seguido
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <AgentSteps steps={result.steps} />
      {result.documentType === "CONTRACT" ? contractNotice : null}
      {result.documentType === "ORDER" &&
        result.customer !== null &&
        !result.customer.outsidePortfolio &&
        renderOrderReview?.()}
    </section>
  );
}
