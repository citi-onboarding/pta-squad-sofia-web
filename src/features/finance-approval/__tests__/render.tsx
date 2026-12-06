import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { ToastProvider } from "@/shared/ui/toast";

import { API_URL } from "./approval-fixtures";

export const client = createApiClient({ baseUrl: API_URL });

export function renderWithProviders(element: ReactElement) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>{element}</ToastProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
