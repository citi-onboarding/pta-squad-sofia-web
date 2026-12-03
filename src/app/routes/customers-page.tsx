import { useNavigate } from "react-router-dom";

import { CustomerSearch } from "@/features/customers/components/customer-search";

import type { ApiClient } from "@/shared/lib/api/create-client";

import type { SearchMemory } from "../search-memory";
import { useSessionUser } from "../session-user";

type CustomersPageProps = {
  apiClient: ApiClient;
  // The last search, kept while the session lasts.
  searchMemory: SearchMemory;
};

const SCREEN = "customers";

// The app layer gives the customers feature the role and the navigation.
export function CustomersPage({ apiClient, searchMemory }: CustomersPageProps) {
  const { role } = useSessionUser();
  const navigate = useNavigate();

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <CustomerSearch
        client={apiClient}
        role={role}
        initialText={searchMemory.get(SCREEN)}
        onTextChange={(text) => searchMemory.set(SCREEN, text)}
        onSelect={(code) =>
          void navigate(`/clientes/${encodeURIComponent(code)}`)
        }
      />
    </main>
  );
}
