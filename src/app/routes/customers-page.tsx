import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { CustomerList } from "@/features/customers/components/customer-list";
import { CustomerSearch } from "@/features/customers/components/customer-search";

import { MIN_SEARCH_LENGTH } from "@/features/customers/queries/customers-queries";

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
  const [text, setText] = useState(() => searchMemory.get(SCREEN));
  const open = (code: string) =>
    void navigate(`/clientes/${encodeURIComponent(code)}`);

  return (
    <main className="flex flex-col gap-lg px-page-x-mobile py-xl tablet:px-page-x tablet:py-3xl">
      <CustomerSearch
        client={apiClient}
        role={role}
        initialText={searchMemory.get(SCREEN)}
        onTextChange={(value) => {
          setText(value);
          searchMemory.set(SCREEN, value);
        }}
        onSelect={open}
      />
      {/* From 2 characters on, the search result takes the list's place. */}
      {text.trim().length >= MIN_SEARCH_LENGTH ? null : (
        <CustomerList client={apiClient} role={role} onSelect={open} />
      )}
    </main>
  );
}
