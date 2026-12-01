import { createQueryClient } from "@/shared/lib/query/create-query-client";

// Outside the providers, so ending the session can erase it.
export const queryClient = createQueryClient();
