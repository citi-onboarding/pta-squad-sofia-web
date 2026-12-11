import type { ApiClient } from "@/shared/lib/api/create-client";

type SellerRiskHomeProps = {
  client: ApiClient;
};

// Red stub: the behavior comes in the Green phase.
export function SellerRiskHome({ client }: SellerRiskHomeProps) {
  void client;
  return null;
}
