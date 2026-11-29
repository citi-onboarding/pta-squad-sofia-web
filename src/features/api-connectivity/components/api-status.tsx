import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { apiHealthQueryOptions } from "../queries/api-health-query";

type ApiStatusProps = {
  client: ApiClient;
};

export function ApiStatus({ client }: ApiStatusProps) {
  const { isPending, isError } = useQuery(apiHealthQueryOptions(client));

  if (isPending) {
    return <p role="status">Verificando API...</p>;
  }

  if (isError) {
    return <p role="status">API fora do ar</p>;
  }

  return <p role="status">API online</p>;
}
