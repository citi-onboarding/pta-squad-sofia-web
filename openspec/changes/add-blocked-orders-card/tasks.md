## 1. SDD

- [x] 1.1 Review and approve the [proposal](proposal.md), the
      [blocked-orders spec](specs/blocked-orders/spec.md), and the
      [design](design.md), including the separately recorded paging decision.

Use the approval checkpoints in
[AGENTS.md](../../../AGENTS.md#tdd-test-driven-development-flow) between
the Red, Green, and Refactor phases of each cycle.

## 2. Cycle 1 · Home summary and request lifecycle

- [x] 2.1 In Red, the developer writes Vitest and Testing Library cases using
      MSW for HTTP. Cover the published response contract and invalid success
      responses, the authorized GET and the three other roles with zero
      summary requests, the API totals and ordered read-only rows (including
      identical seller entries), loading, empty, and 503 followed by a manual
      retry with the rest of the page available. Cover reopening with recent
      data and returning to the tab with a changed response.
- [x] 2.2 In Red, the developer adds the scoped Playwright flow with a simulated
      API, signs in as a sales manager, and verifies that 20 idle minutes
      using the browser clock produce neither another summary GET nor a
      session renewal. Run the narrow suites and confirm the new tests fail
      for the missing behavior.
- [x] 2.3 In Green, add the Zod-validated endpoint call, query options, card
      states, and sales-manager-only composition in `role-home-page.tsx`.
      Reuse the S2-01 components. Run the same suites and confirm they pass.
- [x] 2.4 In Refactor, review the feature boundary, request cancellation, and
      render state handling. Make behavior-preserving improvements if needed
      and rerun the cycle tests.

### Cycle 1 Red evidence

Executed on 2026-12-07 with Node.js 22.23.2 and pnpm 12.5.1.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders summary"
```

```text
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times
TestingLibraryElementError: Unable to find role="table"
 Test Files  1 failed (1)
      Tests  11 failed | 3 passed | 106 skipped (120)
```

The exit code was 1. The assertions for `SELLER`, `FINANCE`, and `ADMIN`
passed with zero requests to the summary endpoint. The sales manager cases
failed on the missing request, table, total, or state message. The two refresh
cases stopped at the missing initial total. They assert that a second request
replaces `R$ 61.300,00` with `R$ 29.000,00` and replaces Patrícia's row with
Dora's after reopening the home or returning to the tab.

```powershell
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium
```

```text
Error: initial blocked-summary GET
Expected length: 1
Received length: 0
Received array:  []
1 failed
```

The exit code was 1 after Chromium was installed and the browser reached the
sales manager's home. The test stopped at the initial GET assertion before
advancing the clock, so this run supplies no result for the 20-minute interval.
The test requires one authenticated GET and the rendered total before the clock
advances. After the interval it checks that the total request count remains one
and the session renewal request count remains zero.

### Cycle 1 Green evidence

Executed on 2026-12-07 with Node.js 22.23.2 and pnpm 12.5.1.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders summary"
```

```text
 Test Files  1 passed (1)
      Tests  14 passed | 106 skipped (120)
```

The suite verified role gating, the authenticated GET, schema validation,
read-only seller rows in API order, status messages, manual retry after 503,
and updated totals and seller data on home reentry and tab return. The seller
value cells use the shared BRL formatter and a regular space after the currency
symbol. The shared table already keeps the amount on one line.

```powershell
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium
```

```text
  1 passed (2.0s)
```

Chromium verified one authenticated summary GET and the rendered total, then
confirmed that the ensuing 20 idle minutes left the summary count at one and
the session renewal count at zero.

The full router file also passed (`120 passed (120)`). The Playwright
regressions for the sales manager's home and creating a draft from a customer
profile passed (`2 passed (3.4s)`). The build (including typecheck) and
targeted ESLint and Prettier checks passed.

The test and simulator files match their Red versions byte for byte. The
review against the branch base found only the new S2-10 cases, the router's
summary response handler, the dedicated Playwright response, and the order
simulator's delegation for that endpoint.

### Cycle 1 Refactor evidence

The review kept the Green implementation and tests. The home route owns the
role check and passes query results and retry to the card. The card handles
the error and empty states before rendering the loading placeholders or
totals and table. The query passes its abort signal through the endpoint
function to the shared `ApiClient`. Session cleanup cancels pending queries
and clears the cache.

Executed on 2026-12-07 with Node.js 22.23.2 and pnpm 12.5.1.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders summary"
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium
```

```text
 Test Files  1 passed (1)
      Tests  14 passed | 106 skipped (120)
  1 passed (1.9s)
```

The full router suite and the existing transport cancellation test also passed.

```powershell
pnpm test src/app/router.test.tsx
pnpm test src/shared/lib/api/create-client.test.ts -t "combines caller abort signals"
pnpm test:e2e e2e/login.spec.ts e2e/new-order.spec.ts --project=chromium -g "shows SALES_MANAGER its name and profile|from the profile: creates one draft"
```

```text
      Tests  120 passed (120)
      Tests  1 passed | 9 skipped (10)
  2 passed (3.1s)
```

The build and typecheck passed.

## 3. Cycle 2 · Local pagination and browser accessibility

- [x] 3.1 In Red, the developer writes Vitest and Testing Library cases for
      exactly 50 entries, multiple pages in API order, overall totals and
      request count unchanged on page changes, and an updated response that
      now fits on one page. Extend the sales-manager Playwright flow to
      navigate a 51-seller summary with the keyboard and check the home with
      axe. Run the narrow suites and confirm the new tests fail for the
      missing behavior.
- [x] 3.2 In Green, add local paging to the seller table, preserve the original
      response position as the row key, and keep the shared table and API
      contract intact. Run the same suites and confirm they pass.
- [x] 3.3 In Refactor, review focus behavior and page bounds, make
      behavior-preserving improvements if needed, and rerun the cycle tests.

### Cycle 2 Red evidence

Executed on 2026-12-07 with Node.js 22.23.2 and pnpm 12.5.1.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders pagination"
```

```text
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Próxima página"
 Test Files  1 failed (1)
      Tests  2 failed | 1 passed | 120 skipped (123)
```

The exit code was 1. The case for exactly 50 sellers passed. The 101-seller
case verified the first 50 rows, the API totals, and the initial request
count before failing on the missing next-page button. The refresh case also
stopped at that button before it could move to the later page and trigger
the refresh. The cases assert the complete sequence of 50, 50, and 1 rows,
stable overall totals and request counts while paging, and a refreshed
25-seller breakdown that fits on one page.

```powershell
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium -g "paginates the seller breakdown by keyboard"
```

```text
Error: expect(locator).toBeVisible() failed
Expected: visible
Error: element(s) not found
1 failed
```

The exit code was 1. Chromium verified the first 50 of 51 sellers, the total,
and one summary request. The test stopped at the missing "Próxima página"
button. The Tab and Enter steps and axe scans follow that assertion.

The first-cycle summary cases and the browser idle case still passed
(`14 passed | 109 skipped (123)` in Vitest and `1 passed (2.3s)` in
Playwright). Typecheck and the targeted lint and formatting checks passed.

### Cycle 2 Green evidence

Executed with Node.js 22.23.2 and pnpm 12.5.1.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders pagination"
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium -g "paginates the seller breakdown by keyboard"
```

```text
 Test Files  1 passed (1)
      Tests  3 passed | 120 skipped (123)
  1 passed (4.3s)
```

Vitest verified the 50-seller boundary, the 50/50/1 distribution of 101
sellers in API order, stable overall totals and request count while paging,
and the adjustment to one page after a refresh. Chromium used Tab and
Enter to visit both pages without new API requests. Both axe scans reported
zero violations.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders summary"
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium
```

```text
 Test Files  1 passed (1)
      Tests  14 passed | 109 skipped (123)
  2 passed (4.7s)
```

The browser suite included the 20-minute idle scenario from Cycle 1. The build
and typecheck passed, as did the targeted lint and formatting checks. The test
files, shared `DataTable`, and endpoint client match their Red versions byte
for byte.

### Cycle 2 Refactor evidence

Retained the Green implementation. Page controls are disabled at the relevant
boundaries. The rendered page is bounded before slicing, and a refresh that
removes the selected page stores the last valid page. Row keys keep the
original API positions across the slices.

```powershell
pnpm test src/app/router.test.tsx -t "blocked orders summary"
pnpm test src/app/router.test.tsx -t "blocked orders pagination"
pnpm test:e2e e2e/blocked-orders.spec.ts --project=chromium
```

```text
      Tests  14 passed | 109 skipped (123)
      Tests  3 passed | 120 skipped (123)
  2 passed (5.3s)
```

An additional Chromium check with 51 sellers confirmed that Tab reached Next,
Shift+Tab reached Previous from the last page, and Tab reached Next again
after going back. Both TDD cycles are complete.

## 4. Consolidation

- [x] 4.1 Run `pnpm format:check`, `pnpm verify` (includes typecheck and
      lint), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`.
- [x] 4.2 Run `pnpm exec openspec validate add-blocked-orders-card --strict`.
- [x] 4.3 Record the validation evidence and ADR assessment in
      [docs/changes/add-blocked-orders-card.md](../../../docs/changes/add-blocked-orders-card.md)
      following the change template.

### Acceptance and scope review

All 14 scenarios in the [blocked-orders specification](specs/blocked-orders/spec.md)
have automated coverage.

| Acceptance area     | Evidence                                                                                                                                                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access              | Router tests cover the authenticated request for `SALES_MANAGER` and the absence of the card and request for `SELLER`, `FINANCE`, and `ADMIN`.                                                                                                        |
| Summary and table   | Router tests cover the API count and BRL amounts, right-aligned values, read-only rows, API ordering, and separate rows even for identical seller entries.                                                                                            |
| Loading and failure | Router tests cover skeletons, the empty message, an invalid payload, the local 503 error, and recovery by manual retry.                                                                                                                               |
| Request lifecycle   | Router tests cover home reentry and return to the tab. Playwright checks for zero additional requests and session renewals after 20 idle minutes.                                                                                                     |
| Pagination          | Router tests cover the 50-seller boundary, 101 sellers in three pages, preserved totals and order, stable request count, and a refresh that reduces the list to one page. Playwright covers Tab and Enter with 51 sellers and runs axe on both pages. |

Reviewed against local `develop` at `9fea9c5` using
`git diff develop` and `git ls-files --others --exclude-standard`. At
validation time, the 13 files were the home route, the three feature files,
the router tests, the Playwright test and two simulator files, and the five
OpenSpec artifacts. Consolidation adds the change document.
The route composes the presentation and preserves authorization boundaries.
The feature validates the API response with Zod, uses a stable query key for
the parameterless request, and obtains authentication through the existing
client. The diff contains no new environment values or secrets and preserves
the dependency manifest, lockfile, API contract, and shared design system.

### Final validation evidence

The Web gates ran locally with Node.js 22.23.2 and pnpm 12.5.1.

| Command                                                        | Result                                                                                                                                                                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                            | `All matched files use Prettier code style!` on a temporary LF copy that matches the Git index convention.                                                            |
| `pnpm verify`                                                  | `Test Files 67 passed (67)`, `Tests 1454 passed (1454)`, and `Totals: 7 passed, 0 failed (7 items)` for strict OpenSpec. Typecheck, lint and skill validation passed. |
| `pnpm build`                                                   | Exit 0, with 587 modules transformed and the existing Vite warning about chunks larger than 500 kB.                                                                   |
| `pnpm test:coverage`                                           | `1454 passed (1454)`. Coverage was 98.76% statements, 97.13% branches, 98.44% functions, and 99.44% lines. The configured thresholds passed.                          |
| `pnpm test:e2e`                                                | `139 passed (2.4m)` and `6 skipped` across the production preview and development projects. The pagination scenario passed keyboard navigation and both axe scans.    |
| `pnpm exec openspec validate add-blocked-orders-card --strict` | `Change 'add-blocked-orders-card' is valid`.                                                                                                                          |

The original Windows formatting run reported 280 files with CRLF line
endings. The LF copy isolated that checkout difference. After preparing the
copy, a clean `pnpm install --frozen-lockfile` restored the workspace's local
dependencies and the missing native Vite binding. The successful runs above
used the restored installation.

The Vitest suites include the HTTP integration tests with MSW. The six
Playwright cases for the real API were skipped by their opt-in condition, as
in CI. This diff changes neither static delivery nor date conversion, so
container and timezone validation did not apply.

### Post-rebase validation

Validated 2026-12-08 on Node.js 22.23.2 and pnpm 12.5.1. The S2-10
commit **44176f1** is one commit ahead of **f0b068d** (origin/develop),
with 14 files in the branch diff. The range-diff against **6570218**
shows only the router test setup context, which retains the S2-X1
matchMedia setup alongside the S2-10 HTTP fixture.

| Command                                                      | Result                                                                                                      |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| pnpm format:check                                            | 345 warnings in the Windows checkout. Prettier passed on an LF archive of HEAD.                             |
| pnpm verify                                                  | Exit 0. 76 test files, 1,640 tests, and 10 OpenSpec items passed. Typecheck, lint, and skill checks passed. |
| pnpm build                                                   | Exit 0. 659 modules transformed, with the existing Vite chunk-size warning.                                 |
| pnpm test:coverage                                           | Exit 0. 1,640 tests passed. Statements 96.99%, branches 94.09%, functions 97%, lines 97.62%.                |
| pnpm test:e2e                                                | Exit 0. 170 passed and 6 skipped. The idle and keyboard pagination cases passed, including both axe scans.  |
| pnpm exec openspec validate add-blocked-orders-card --strict | Exit 0. Change is valid.                                                                                    |

Playwright completed the tests and reported no failed or flaky cases. Its
Windows teardown needed the two Vite servers started for the run to be
stopped manually. The six real-API account and session checks remain opt-in
and are excluded from the required S2-10 acceptance gates.

The before and after captures were regenerated from the production builds
of f0b068d and 44176f1 with the same simulated sales manager and API fixture.
