import { useNavigate, useParams } from "react-router-dom";

import { CustomerProfile } from "@/features/customers/components/customer-profile";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { useSessionUser } from "../session-user";

type CustomerProfilePageProps = {
  apiClient: ApiClient;
};

export function CustomerProfilePage({ apiClient }: CustomerProfilePageProps) {
  const { role } = useSessionUser();
  const { code = "" } = useParams();
  const navigate = useNavigate();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <CustomerProfile
        client={apiClient}
        code={code}
        role={role}
        // Agreed with S2-06: the order screen reads the "cliente" parameter.
        onStartOrder={(customerCode) =>
          void navigate(
            `/pedidos/novo?cliente=${encodeURIComponent(customerCode)}`,
          )
        }
      />
    </main>
  );
}
