import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { markNoticeHandled } from "../api/contract-notices";
import {
  contractNoticesKey,
  contractNoticesQueryOptions,
} from "../queries/contract-notices-queries";
import type { Contract } from "../types/contract";

import { customerLabel } from "./customer-label";

const ALREADY_HANDLED = "Este aviso já foi tratado.";
const HANDLE_FAILED = "Não foi possível marcar como tratado. Tente de novo.";

type ContractNoticesProps = {
  client: ApiClient;
};

// "Avisos de contrato" (S3-16, US-022): the contracts whose notice is pending.
// Only the sales manager's pages place it; the API checks the role again.
export function ContractNotices({ client }: ContractNoticesProps) {
  const queryClient = useQueryClient();
  const list = useQuery(contractNoticesQueryOptions(client));
  const [message, setMessage] = useState<string | null>(null);
  const handle = useMutation({
    mutationFn: (contractId: string) => markNoticeHandled(client, contractId),
    onMutate: () => setMessage(null),
    onError: (error) => {
      const handled = error instanceof ApiError && error.status === 409;
      setMessage(handled ? ALREADY_HANDLED : HANDLE_FAILED);
    },
    // The notice leaves with the reload; a 409 also means it is gone.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: contractNoticesKey }),
  });

  return (
    <section
      aria-labelledby="contract-notices-title"
      aria-busy={list.isPending}
      className="flex flex-col gap-md rounded-lg border border-rule bg-surface p-md"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-sm">
        <h2 id="contract-notices-title" className="text-title text-primary">
          Avisos de contrato
        </h2>
        <Link
          to="/contratos"
          className="inline-flex min-h-11 items-center text-body-strong text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Ver contratos
        </Link>
      </div>
      {message ? (
        <Alert tone="attention" title={message}>
          {null}
        </Alert>
      ) : null}
      {list.isError ? (
        <Alert
          tone="error"
          title="Não foi possível carregar os avisos de contrato."
          actions={
            <Button variant="secondary" onClick={() => void list.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          {null}
        </Alert>
      ) : list.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : list.data.length === 0 ? (
        <p className="text-body text-muted">
          Nenhum aviso de contrato pendente.
        </p>
      ) : (
        <ul className="flex flex-col gap-sm">
          {list.data.map((contract) => (
            <Notice
              key={contract.id}
              contract={contract}
              busy={handle.isPending && handle.variables === contract.id}
              onHandle={() => handle.mutate(contract.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

type NoticeProps = {
  contract: Contract;
  busy: boolean;
  onHandle: () => void;
};

function Notice({ contract, busy, onHandle }: NoticeProps) {
  const customer = customerLabel(contract);

  return (
    <li className="flex min-w-0 flex-col gap-sm rounded-lg bg-accent-tint p-md tablet:flex-row tablet:items-center tablet:justify-between">
      <div className="flex min-w-0 flex-col gap-xs wrap-anywhere">
        <p className="text-body-strong text-primary">{customer}</p>
        <p className="flex flex-wrap gap-x-sm text-body text-ink">
          <span className="whitespace-nowrap">{contract.number}</span>
          <span>{contract.situation.label}</span>
        </p>
      </div>
      <Button
        variant="navy"
        disabled={busy}
        aria-label={`Marcar como tratado: ${customer}, ${contract.number}`}
        onClick={onHandle}
      >
        Marcar como tratado
      </Button>
    </li>
  );
}
