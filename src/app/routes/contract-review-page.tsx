import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { readReviewFailure } from "@/features/contracts/api/review-failure";
import type { ReviewFailure } from "@/features/contracts/api/review-failure";
import { proposalCustomerLabel } from "@/features/contracts/components/proposal-customer-label";
import { ReviewForm } from "@/features/contracts/components/review-form";
import {
  discardProposalMutationOptions,
  extractAgainMutationOptions,
  proposalQueryKeys,
  proposalQueryOptions,
  saveProposalMutationOptions,
} from "@/features/contracts/queries/contract-proposals-queries";
import type { ProposalDetail } from "@/features/contracts/types/contract-proposal";
import { OriginalPreview } from "@/features/documents/components/original-preview";
import { originalQueryOptions } from "@/features/documents/queries/documents-queries";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { Section } from "@/shared/ui/section";
import { useToast } from "@/shared/ui/use-toast";

import { useSessionUser } from "../session-user";

import { DiscardAction } from "./discard-action";
import { NoAccessPage } from "./no-access-page";
import { useReadingWait } from "./use-reading-wait";

const READING = "Lendo o contrato. Isso pode levar alguns segundos.";
const SLOW = "A leitura está demorando. Tente de novo.";
const BACK = "Voltar aos contratos";
export const SAVED_NOTICE = "Contrato salvo.";
export const DISCARDED_NOTICE = "Contrato descartado.";

const LINK =
  "inline-flex min-h-11 items-center text-body-strong text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type ContractReviewPageProps = {
  apiClient: ApiClient;
};

// /contratos/conferir/:documentId (S3-06): the PDF of the documents feature
// beside the review of the contracts feature; only the app joins the two.
export function ContractReviewPage({ apiClient }: ContractReviewPageProps) {
  const { documentId = "" } = useParams();
  const { id: userId } = useSessionUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [failure, setFailure] = useState<ReviewFailure | null>(null);
  const [confirming, setConfirming] = useState(false);

  const wait = useReadingWait();
  const proposal = useQuery(
    proposalQueryOptions(apiClient, documentId, !wait.timedOut),
  );
  const original = useQuery({
    ...originalQueryOptions(apiClient, userId, documentId),
    enabled: proposal.isSuccess,
  });

  function leave(notice: string) {
    void queryClient.invalidateQueries({ queryKey: ["contracts"] });
    void navigate("/contratos", { state: { notice } });
  }

  const toast = useToast();
  const failureBox = useRef<HTMLDivElement>(null);
  const onError = (error: unknown) => {
    const read = readReviewFailure(error);
    setFailure(read);
    if (!read.noAccess) toast.showFailure(read.message);
  };

  // The alert sits at the top of the page, above the form the manager was
  // filling: take focus and scroll there, for screen readers and phones.
  useEffect(() => {
    if (!failure || !failureBox.current) return;
    failureBox.current.focus({ preventScroll: true });
    failureBox.current.scrollIntoView({ block: "center" });
  }, [failure]);
  const save = useMutation({
    ...saveProposalMutationOptions(apiClient, documentId),
    onMutate: () => setFailure(null),
    onSuccess: () => leave(SAVED_NOTICE),
    onError,
  });
  const discard = useMutation({
    ...discardProposalMutationOptions(apiClient, documentId),
    onMutate: () => setFailure(null),
    onSuccess: () => leave(DISCARDED_NOTICE),
    onError,
  });
  const readAgain = useMutation({
    ...extractAgainMutationOptions(apiClient, documentId),
    onMutate: () => setFailure(null),
    onSuccess(result: ProposalDetail) {
      queryClient.setQueryData(proposalQueryKeys.detail(documentId), result);
      wait.restart();
    },
    onError,
  });
  const busy = save.isPending || discard.isPending || readAgain.isPending;

  if (
    failure?.noAccess ||
    readReviewFailure(proposal.error).noAccess ||
    readReviewFailure(original.error).noAccess
  ) {
    return <NoAccessPage />;
  }

  const triageLink = `/triagem?documento=${encodeURIComponent(documentId)}`;
  const data = proposal.data;

  const discardAction = (
    <DiscardAction
      busy={busy}
      confirming={confirming}
      onAsk={() => setConfirming(true)}
      onCancel={() => setConfirming(false)}
      onConfirm={() => {
        setConfirming(false);
        discard.mutate();
      }}
    />
  );

  function body() {
    if (proposal.isError) {
      const { message } = readReviewFailure(proposal.error);
      return (
        <Alert
          tone="error"
          title={message}
          actions={
            <Link to="/contratos" className={LINK}>
              {BACK}
            </Link>
          }
        >
          {null}
        </Alert>
      );
    }
    if (!data) {
      return <p className="text-body text-muted">Carregando o contrato…</p>;
    }
    if (data.status === "SAVED" || data.status === "DISCARDED") {
      return (
        <div className="flex flex-col gap-md">
          <p className="text-body text-ink">
            {data.status === "SAVED"
              ? "Este contrato já foi salvo."
              : "Esta proposta foi descartada."}
          </p>
          <Link to="/contratos" className={LINK}>
            {BACK}
          </Link>
        </div>
      );
    }
    if (data.status === "EXTRACTING" || data.status === "FAILED") {
      const slow = data.status === "EXTRACTING" && wait.timedOut;
      if (data.status === "EXTRACTING" && !slow) {
        return (
          <p role="status" className="text-body text-ink">
            {READING}
          </p>
        );
      }
      return (
        <div className="flex flex-col gap-md">
          <p className="text-body text-ink">
            {slow ? SLOW : "Não foi possível ler o contrato."}
          </p>
          <div className="flex flex-wrap gap-sm">
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => readAgain.mutate()}
            >
              Tentar de novo
            </Button>
            {data.status === "FAILED" ? discardAction : null}
          </div>
        </div>
      );
    }
    return (
      <ReviewForm
        proposal={data}
        busy={busy}
        missing={failure?.fields ?? []}
        onSave={(items) => save.mutate(items)}
        secondaryAction={discardAction}
      />
    );
  }

  return (
    <main className="flex min-w-0 flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        title="Conferir contrato"
        description={data?.document.fileName}
      />
      {failure ? (
        <div ref={failureBox} tabIndex={-1} className="outline-none">
          <Alert
            tone="error"
            title={failure.message}
            actions={
              failure.offerCustomerChange ? (
                <Link to={triageLink} className={LINK}>
                  Trocar cliente
                </Link>
              ) : undefined
            }
          >
            {null}
          </Alert>
        </div>
      ) : null}
      <div className="grid min-w-0 grid-cols-1 gap-lg tablet:grid-cols-2">
        <section aria-label="Documento enviado" className="min-w-0">
          {data && original.data ? (
            <OriginalPreview
              file={original.data}
              filename={data.document.fileName}
            />
          ) : original.isError ? (
            <p className="text-body text-muted">
              Não foi possível abrir o documento.
            </p>
          ) : null}
        </section>
        <div className="flex min-w-0 flex-col gap-lg">
          {data ? (
            <Section title="Cliente">
              <div className="flex flex-wrap items-center justify-between gap-sm wrap-anywhere">
                <p className="flex flex-wrap gap-x-sm text-body text-ink">
                  <span>{proposalCustomerLabel(data.customer)}</span>
                  {data.customer?.name?.trim() ? (
                    <span className="text-muted">{data.customer.code}</span>
                  ) : null}
                </p>
                <Link to={triageLink} className={LINK}>
                  Trocar cliente
                </Link>
              </div>
            </Section>
          ) : null}
          {body()}
        </div>
      </div>
    </main>
  );
}
