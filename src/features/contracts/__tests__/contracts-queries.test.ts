import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";

import { contractsQueryOptions } from "../queries/contracts-queries";

import { API_URL } from "./contracts-fixtures";

// Spec: contracts — "List states": a failure shows "Tentar de novo" at once.
const client = createApiClient({ baseUrl: API_URL });

describe("contractsQueryOptions", () => {
  it("keys the list with no input, since the request has none", () => {
    expect(contractsQueryOptions(client).queryKey).toEqual([
      "contracts",
      "list",
    ]);
  });

  it("does not retry silently", () => {
    expect(contractsQueryOptions(client).retry).toBe(false);
  });
});
