## 1. SDD

- [x] 1.1 Write the proposal, design, and `triage` spec; validate strictly.

## 2. Red and Green

- [x] 2.1 API calls: paths, the result schema, the choice, and each failure kind.
- [x] 2.2 `TriageResult`: progress, result, options and choice, another portfolio, observations, steps, plain text, and failures with "Tentar de novo".

## 2b. Review fixes

- [x] 2.3 Red and Green: option of another portfolio shows only the name, no customer found, choice not saved, type labels, refused step, and the failure kinds without a new attempt.
- [x] 2.4 Move the query to `queries/triage-queries.ts`, following `orders-queries.ts`.

## 3. Close

- [x] 3.1 Wire `TriageResult` into the `resultSlot` of the S3-02a `/triagem` page and run `pnpm test:e2e` with axe (scenario Acessibilidade; waits for that page).
- [x] 3.2 `pnpm verify`, and `prettier --check` on the files of this change (the full `pnpm format:check` fails on this Windows checkout for every file because of CRLF).
