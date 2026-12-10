import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { OriginalPreview } from "@/features/documents/components/original-preview";
import { ReadingState } from "@/features/documents/components/reading-state";
import { TriageLayout } from "@/features/documents/components/triage-layout";
import { UploadArea } from "@/features/documents/components/upload-area";
import {
  documentQueryKeys,
  documentQueryOptions,
  originalQueryOptions,
  quotaQueryOptions,
  uploadMutationOptions,
} from "@/features/documents/queries/documents-queries";
import { ProductSearch } from "@/features/orders/components/product-search";
import { OrderReview } from "@/features/triage/components/order-review";
import { TriageResult } from "@/features/triage/components/triage-result";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Alert } from "@/shared/ui/alert";
import { PageHeader } from "@/shared/ui/page-header";

import { useSessionUser } from "../session-user";

import { LINK } from "./link-style";
import type { SessionUser } from "@/features/auth/types/session";

import { NoAccessPage } from "./no-access-page";

const DOCUMENT_PARAM = "documento";
const orderHref = (orderId: string) =>
  `/pedidos/${encodeURIComponent(orderId)}`;
// The task owner's texts where the card has none (2026-12-07).
const NOT_FOUND = "Documento não encontrado.";
const CANNOT_OPEN = "Não foi possível abrir o documento. Tente de novo.";

type TriagePageProps = {
  apiClient: ApiClient;
};

function hasStatus(error: unknown, status: number) {
  return error instanceof ApiError && error.status === status;
}

function previewErrorText(metadataError: unknown, originalError: unknown) {
  if (metadataError) {
    return hasStatus(metadataError, 404) ? NOT_FOUND : CANNOT_OPEN;
  }
  return originalError ? CANNOT_OPEN : undefined;
}

function ShieldIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 size-4 shrink-0"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

export function TriagePage({ apiClient }: TriagePageProps) {
  const { id, role } = useSessionUser();
  // A new session starts empty: nothing of the previous person stays.
  return (
    <TriageContent key={id} apiClient={apiClient} userId={id} role={role} />
  );
}

function TriageContent({
  apiClient,
  userId,
  role,
}: TriagePageProps & { userId: string; role: SessionUser["role"] }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const documentId = params.get(DOCUMENT_PARAM) ?? "";
  const keys = documentQueryKeys(userId);

  const quota = useQuery(quotaQueryOptions(apiClient, userId));
  const metadata = useQuery(
    documentQueryOptions(apiClient, userId, documentId),
  );
  const original = useQuery({
    ...originalQueryOptions(apiClient, userId, documentId),
    enabled: metadata.isSuccess,
  });
  const upload = useMutation({
    ...uploadMutationOptions(apiClient),
    onSuccess(result) {
      queryClient.setQueryData(keys.metadata(result.id), result);
      setParams({ [DOCUMENT_PARAM]: result.id });
    },
    // Done or refused, the remaining count comes from the API again.
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.quota }),
  });

  // 403 by status, as since S2-02: the role cannot use documents.
  if (
    [upload.error, metadata.error, original.error].some((error) =>
      hasStatus(error, 403),
    )
  ) {
    return <NoAccessPage />;
  }

  const remaining = quota.data
    ? Math.max(0, quota.data.limit - quota.data.usedToday)
    : undefined;
  const previewError = previewErrorText(metadata.error, original.error);

  return (
    <main className="flex min-w-0 flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <PageHeader
        variant="entry"
        title="Triagem de documentos"
        description="Envie o pedido ou o contrato que chegou em PDF ou foto."
      />
      <div className="flex min-w-0 flex-col gap-md">
        <UploadArea
          disabled={upload.isPending}
          onFileSelect={(file) => upload.mutate(file)}
        />
        {remaining === undefined ? null : (
          <p className="text-body text-ink">
            {`Você pode enviar mais ${remaining} hoje`}
          </p>
        )}
        <p className="flex items-start gap-sm text-body text-muted">
          <ShieldIcon />
          <span>
            Os dados do documento ficam protegidos: CNPJ, endereço, CPF e RG são
            escondidos antes da análise.
          </span>
        </p>
        <ReadingState
          isReading={upload.isPending}
          error={upload.error}
          unreadable={!upload.isPending && metadata.data?.readable === false}
        />
      </div>
      {previewError ? (
        <Alert tone="error" title={previewError}>
          {null}
        </Alert>
      ) : metadata.data && original.data ? (
        <TriageLayout
          preview={
            <OriginalPreview
              file={original.data}
              filename={metadata.data.originalName}
            />
          }
          // S3-02b: an unreadable file already has its message, so no triage.
          resultSlot={
            metadata.data.readable ? (
              <TriageResult
                client={apiClient}
                documentId={metadata.data.id}
                contractNotice={contractNotice(role, metadata.data.id)}
                canChooseAnyOnContract={role === "SALES_MANAGER"}
                // The review shows the customer: ask for the proposal again.
                onCustomerChosen={() =>
                  void queryClient.invalidateQueries({
                    queryKey: ["contracts"],
                  })
                }
                // S3-05: the proposed order, with the product search of
                // `orders` for the lines to review.
                renderOrderReview={() => (
                  <OrderReview
                    client={apiClient}
                    documentId={metadata.data.id}
                    renderProductChooser={(onChoose) => (
                      <ProductSearch client={apiClient} onInclude={onChoose} />
                    )}
                    onConfirmed={(orderId) => void navigate(orderHref(orderId))}
                    orderHref={orderHref}
                  />
                )}
              />
            ) : undefined
          }
        />
      ) : null}
    </main>
  );
}

// S3-06 (A11, B8): a contract goes to the sales manager. The seller only
// learns it was forwarded; the sales manager gets the review.
function contractNotice(role: SessionUser["role"], documentId: string) {
  if (role === "SALES_MANAGER") {
    return (
      <Link
        to={`/contratos/conferir/${encodeURIComponent(documentId)}`}
        className={LINK}
      >
        Conferir contrato
      </Link>
    );
  }
  return <p className="text-body-strong text-ink">Encaminhado à gerente</p>;
}
