import { useNavigate } from "react-router-dom";

import { CustomerSearch } from "@/features/customers/components/customer-search";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { useSessionUser } from "../session-user";

type CustomersPageProps = {
  apiClient: ApiClient;
};

// The app layer gives the customers feature the role and the navigation.
export function CustomersPage({ apiClient }: CustomersPageProps) {
  const { role } = useSessionUser();
  const navigate = useNavigate();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <CustomerSearch
        client={apiClient}
        role={role}
        onSelect={(code) =>
          void navigate(`/clientes/${encodeURIComponent(code)}`)
        }
      />
    </main>
  );
}
