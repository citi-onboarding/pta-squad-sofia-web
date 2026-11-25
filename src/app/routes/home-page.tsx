import { ApiStatus } from "@/features/api-connectivity/components/api-status";

import { apiClient } from "@/app/api-client";

export function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col px-6 py-20 sm:px-10">
      <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Portal de pedidos
      </h1>
      <div className="mt-6">
        <ApiStatus client={apiClient} />
      </div>
    </main>
  );
}
