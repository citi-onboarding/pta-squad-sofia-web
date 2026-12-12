import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { Button } from "@/shared/ui/button";

import { refreshCustomer } from "../api/refresh-customer";
import { customerQueryOptions } from "../queries/customers-queries";
import type { CustomerProfile } from "../types/customer";

type RefreshCustomerProps = {
  client: ApiClient;
  code: string;
};

const FALLBACK = "Não foi possível atualizar agora. Tente de novo.";
// The API writes these two for the person, in Portuguese (S3-13).
const READABLE_STATUSES = [429, 503];

const recifeDateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function failureMessage(error: unknown): string {
  if (
    error instanceof ApiError &&
    READABLE_STATUSES.includes(error.status) &&
    typeof error.body === "object" &&
    error.body !== null &&
    "detail" in error.body &&
    typeof error.body.detail === "string" &&
    error.body.detail.length > 0
  ) {
    return error.body.detail;
  }
  return FALLBACK;
}

function successMessage(profile: CustomerProfile): string {
  const at = profile.refreshedAt ?? profile.dataAsOf;
  return at
    ? `Cliente atualizado em ${recifeDateTime.format(parseAbsolute(at))}`
    : "Cliente atualizado.";
}

// "Atualizar agora" next to the last sync badge. On success the answer
// replaces the profile; on failure the profile on screen stays as it was.
export function RefreshCustomer({ client, code }: RefreshCustomerProps) {
  const queryClient = useQueryClient();
  const refresh = useMutation({
    mutationFn: () => refreshCustomer(client, code),
    onSuccess: (profile) => {
      queryClient.setQueryData(
        customerQueryOptions(client, code).queryKey,
        profile,
      );
    },
  });

  return (
    <div className="flex flex-col items-start gap-xs">
      <Button
        variant="secondary"
        disabled={refresh.isPending}
        onClick={() => refresh.mutate()}
      >
        {refresh.isPending ? "Atualizando…" : "Atualizar agora"}
      </Button>
      <p role="status" className="text-small text-muted">
        {refresh.isSuccess ? successMessage(refresh.data) : null}
        {refresh.isError ? failureMessage(refresh.error) : null}
      </p>
    </div>
  );
}
