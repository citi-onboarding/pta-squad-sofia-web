---
change_id: add-blocked-orders-card
date: 2026-12-08
status: in-progress
owners: [gabyalvesfv]
tags: [web, orders, credit, sprint-2]
related_adrs: [ADR-0007, ADR-0008]
openspec_change: openspec/changes/add-blocked-orders-card/
---

# Credit-blocked orders on the Web home page (S2-10)

## Objective

Give sales managers a read-only view of current credit-blocked orders, with
the overall count and amount and a breakdown by seller.

## Change made

- Added the `blocked-orders` feature to the existing home route. The route
  mounts the card and query for `SALES_MANAGER`.
- The injected `ApiClient` sends the authenticated
  `GET /api/v1/orders/blocked-summary` request. A strict Zod schema validates
  the published response, including integer cents and the UTC timestamp.
- A stable TanStack Query key stores the summary. The query refreshes on
  entry and tab return, forwards its cancellation signal to the client, and
  lets the user retry a failure. Session cleanup uses the existing query
  cancellation and cache reset.
- The card reuses the S2-01 section, color field, table, skeleton, empty
  state, alert, and button. Monetary amounts use the shared BRL formatter.
- Local pagination passes a contiguous slice of up to 50 sellers to
  `DataTable`. Each row uses its original position in the API response as
  its React key, so even identical entries stay separate. Counts and totals
  come directly from the response regardless of the visible page.

## Resulting behavior

- Sales managers see the card on the home page. `SELLER`, `FINANCE`, and
  `ADMIN` receive neither the card nor a summary request.
- The card highlights the order count and shows the overall amount in BRL.
  The read-only table shows each seller, order count, and right-aligned
  amount in the order received, including sellers with the same name.
- The initial request displays skeletons. An empty response displays
  “Nenhum pedido bloqueado por crédito”.
- Failed requests and invalid responses show “Não foi possível carregar
  agora” and “Tentar de novo” within the card. A successful manual retry
  restores the summary.
- Opening the home page or returning to its tab refreshes the summary even
  with recent cached data. An idle tab sends neither periodic summary
  requests nor periodic session renewals.
- The keyboard-accessible paging controls appear above 50 sellers. Moving
  between pages keeps the API order and overall totals and makes no new
  request. If a refresh removes the selected page, the last available page
  is shown. A refreshed list of at most 50 sellers fits on one page and the
  controls disappear.

## Impact

- The existing home route gains an additional section for sales managers.
  The Web consumes the contract published in API commit `f652ec6`.
- The change leaves shared design-system components, the API contract,
  authorization policy, and dependencies intact. No migration, environment
  variable, deployment configuration, or mobile release is required.
- A Web rollback removes the card from the home route. The deployment
  environment needs the published summary endpoint to display live results.

## Validations executed

The Web checks ran with Node.js 22.23.2 and pnpm 12.5.1.

| Command                                                        | Result                                                                                                                                                            |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                            | `All matched files use Prettier code style!` on a temporary LF copy matching the Git index convention. The Windows checkout reported CRLF differences.            |
| `pnpm verify`                                                  | Typecheck and lint passed. `Test Files 67 passed (67)`, `Tests 1454 passed (1454)`, and OpenSpec `Totals: 7 passed, 0 failed (7 items)`. Skill validation passed. |
| `pnpm build`                                                   | Exit 0, 587 modules transformed, with the existing Vite warning about chunks larger than 500 kB.                                                                  |
| `pnpm test:coverage`                                           | `1454 passed (1454)`. Coverage was 98.76% statements, 97.13% branches, 98.44% functions, and 99.44% lines. The configured thresholds passed.                      |
| `pnpm test:e2e`                                                | `139 passed (2.4m)`, `6 skipped`. The new Chromium scenarios covered idleness and keyboard pagination, with zero axe violations on both pages.                    |
| `pnpm exec openspec validate add-blocked-orders-card --strict` | `Change 'add-blocked-orders-card' is valid`.                                                                                                                      |

### TDD evidence

| Cycle                                      | Red                                                                                                                     | Green                                                                                                                                                       | Refactor                                                                                                                                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Summary and request lifecycle              | Vitest reported 11 expected failures and 3 passes for other roles. Chromium expected one initial GET and received zero. | All 14 targeted Vitest cases and the Chromium idle case passed. The browser observed one summary request and zero renewals after 20 simulated idle minutes. | The 14 targeted cases and the idle case passed again. The implementation was retained after reviewing composition, render states, and signal propagation.                                                |
| Local pagination and browser accessibility | The 50-seller case passed. Two Vitest cases and the Chromium case stopped at the missing “Próxima página” control.      | All three pagination cases and the keyboard and axe case passed.                                                                                            | Both cycles ran together with 14 summary cases, three pagination cases, and two Chromium cases passing. An additional Chromium check verified keyboard movement between enabled controls at both bounds. |

The [OpenSpec tasks](../../openspec/changes/add-blocked-orders-card/tasks.md)
record the exact commands and output for each phase and map the tests to
all 14 acceptance scenarios.

### Opt-in real API cases

The six cases in [e2e/real-api.spec.ts](../../e2e/real-api.spec.ts) were
skipped by their opt-in condition. They require a running, seeded API and
the `E2E_API=real` and `E2E_SEED_PASSWORD` settings.

- Sign-in refusal with an unknown account.
- Seller sign-in, token handling, reload, wrong-role access, and sign-out.
- Sales manager return to the requested page and access to reserved pages.
- Finance access, including no new-order action and dashboard access.
- Administrator home.
- Sign-in in a new tab.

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

## Related artifacts

- [Proposal](../../openspec/changes/add-blocked-orders-card/proposal.md)
- [Specification](../../openspec/changes/add-blocked-orders-card/specs/blocked-orders/spec.md)
- [Design and paging decision](../../openspec/changes/add-blocked-orders-card/design.md#use-local-pages-of-50-sellers)
- [Tasks and validation evidence](../../openspec/changes/add-blocked-orders-card/tasks.md)
- [Published API contract](https://github.com/citi-onboarding/pta-squad-sofia-api/commit/f652ec60d48b02e88c629347ea8763e7555ab79f)
- [ADR-0007, Web design system](../adr/0007-design-system.md)
- [ADR-0008, portal session](../adr/0008-portal-session.md)
- **New ADR.** Not applicable. Local paging and row keys are reversible
  presentation decisions within this feature. They preserve the data
  contract, system boundaries, session policy, and dependencies.

## Usage

Sign in as a sales manager and open the portal home page. Use “Página
anterior” and “Próxima página” to move between seller pages when they are
available. Select “Tentar de novo” if the summary fails to load.

## Implementation notes

The list is paged in the browser using the complete response. That keeps all
seller groups available without changing the endpoint or increasing the
shared table's rendered row limit. The position-based row key represents a
rendering position within a response and carries no persistent seller identity.
