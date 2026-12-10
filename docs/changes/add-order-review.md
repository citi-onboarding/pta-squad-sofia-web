---
change_id: add-order-review
date: 2026-12-09
status: in-progress
owners: [Luiz Fernando]
tags: [documents, triage, ai, orders]
related_adrs: []
openspec_change: openspec/changes/add-order-review/
---

# Order proposal review on /triagem

## Objective

Sellers retyped every purchase order that arrived as a PDF or a photo (US-019).
The API (`add-order-proposal`, API PR #38) now reads an order after the triage
and proposes its lines. This change lets the seller or the sales manager review
that proposal beside the original and create the order draft in one click.

## Change made

- `src/features/triage` gains the calls to read the proposal, read the order
  again and confirm (`api/order-proposal.ts`), the Zod schema of the answer
  (`types/order-proposal.ts`) and a query that reads again every 2 s while
  the API is still reading (`queries/order-proposal-queries.ts`).
- New block `OrderReview`: the customer, the proposal alerts, the document's
  observations as read only, "Itens lidos" with "No documento: …", product,
  quantity, unit and ERP price of each line, the review reason and line
  alerts, "N para revisar", the total, and "Criar rascunho e abrir o pedido".
- `TriageResult` takes the slot `renderOrderReview`, shown only for an order
  whose customer is known and in the portfolio.
- The `/triagem` page builds the slot: the `ProductSearch` of `orders` chooses
  the product and quantity of a line for review, and the confirmation opens
  `/pedidos/:id`. Features still import only `src/shared`.
- `docs/changes/README.md`: the index had merge markers from an earlier merge;
  the table keeps the same rows plus this change.

## Resulting behavior

- While the API reads the order, the block says "Lendo os itens do pedido…"
  and shows the lines once ready. After 2 minutes it stops asking and shows
  "A leitura está demorando. Tente de novo." with "Tentar de novo", as the
  contract review does (S3-06).
- A failed reading, or an order triaged before the API change, shows "Não foi
  possível ler os itens do pedido." with "Tentar de novo".
- The block reads like a short list: the customer as the title, each
  warning with an attention dot, each line with the product and its code on
  the left, quantity and ERP price on the right, "No documento: …" below, and
  a discreet "Remover" named after the line ("Remover Lâmpada LED bulbo 9W")
  so a screen reader tells the lines apart. The total sits on its own row.
- Each line shows its excerpt as text, never as markup, and only the ERP
  price; a different price in the PDF shows only "O preço do PDF é diferente do
  ERP; o pedido usa o preço do ERP".
- A line for review is fixed by choosing a product and a quantity, or removed.
  A sum of repeated lines is checked with "Conferir". The button stays locked
  while a line is to review, no line is left, the customer is blocked or
  inactive, or the customer is of another portfolio (the notice "Cliente de
  outra carteira" with only the name).
- The confirmation sends one decision per line once, even on a double click,
  and opens the new draft. A confirmed proposal shows "Rascunho criado" and
  "Abrir o pedido".
- A refusal shows the Portuguese text of the API's code and keeps the lines.

## Impact

- Web only; calls the three routes of API PR #38 (`/api/v1/order-proposals`).
- No new route in the web; `/triagem` shows more for orders. Contracts and
  other documents are unchanged.
- No new dependency or environment variable.

## Validations executed

Fixes of the review of pull request #26, on 2026-12-10, after rebasing on
`develop` at `a7521dc` (with #25; four conflicts, kept both sides):

- Wait limit: "stops asking after 2 minutes and offers to read again" (fake
  timers: no new read after the limit, "Tentar de novo" asks the API) failed
  at the Red for the missing message, then passed.
- No line kept: "locks the button once the only line is removed" passed with
  the guard and failed with the guard taken out for a moment.
- `vitest run src/features/triage src/app/routes/triage-page.test.tsx` →
  `Tests 101 passed (101)`.
- `pnpm verify`: `Test Files 107 passed (107)`, `Tests 2420 passed (2420)`,
  `Totals: 17 passed, 0 failed (17 items)`. `pnpm build`: "built in 1.08s".
- `pnpm exec playwright test e2e/triage.spec.ts e2e/contract-review.spec.ts`
  → `83 passed`. The full `pnpm test:e2e` could not be trusted on this
  machine: another worktree ran its own e2e on the same port 4173 at the same
  time, and Playwright reuses a running server, so the tests reached that
  build and then a closed port.

Layout after the check on localhost with the real API (order 2211): Red
"names each Remover by its line and shows the total apart" failed, then
`vitest run src/features/triage src/app/routes/triage-page.test.tsx` →
`Tests 102 passed (102)`. Then `pnpm verify` → `Test Files 109 passed (109)`,
`Tests 2471 passed (2471)`, `Totals: 18 passed, 0 failed (18 items)`;
`pnpm build` → "built in 1.37s"; `pnpm exec playwright test
e2e/triage.spec.ts e2e/contract-review.spec.ts` → `101 passed`.

Earlier run, on top of `develop` at `c4603d7`, before the commits:

- `pnpm verify` (typecheck, lint, test, spec:validate, skills:check): unit
  `Test Files 102 passed (102)`, `Tests 2238 passed (2238)`;
  `Totals: 16 passed, 0 failed (16 items)`.
- `pnpm build`: "built in 889ms".
- `pnpm test:e2e` (simulated API, axe): `250 passed`, `6 skipped`. The new
  test reviews the proposed order on `/triagem`, removes the line for review,
  creates the draft and lands on `/pedidos/<id>`.
- Prettier: `prettier --check` on the files of this change, "All matched files
  use Prettier code style!". The full `pnpm format:check` fails on this
  Windows checkout for 434 files because of CRLF, as recorded in
  `add-triage-result`; CI runs it on Linux.
- Red: `pnpm exec vitest run src/features/triage` failed for the missing API
  module, the missing `OrderReview` and the missing slot. Green:
  `Tests 65 passed (65)`. Page: `src/app/routes/triage-page.test.tsx` failed
  on the order review test, then `Tests 20 passed (20)` after wiring it.
- Review fix (the total and the line after a decision, a confirmed answer
  without an order): 3 tests failed at the Red, then
  `vitest run src/features/triage src/app/routes/triage-page.test.tsx` →
  `Tests 88 passed (88)`.
- Merge check with web PR #25 (S3-06), in a temporary copy: four conflicts,
  each one prop, one import or one row added in the same place by both; kept
  both. Then typecheck and lint clean, `Tests 2412 passed (2412)`, and
  `e2e/triage.spec.ts` with `e2e/contract-review.spec.ts` → `82 passed`.

## Related artifacts

- Proposal: `openspec/changes/add-order-review/proposal.md`
- Specification: `openspec/changes/add-order-review/specs/triage/spec.md`
- Design: `openspec/changes/add-order-review/design.md`
- Tasks: `openspec/changes/add-order-review/tasks.md`
- API: `add-order-proposal` (API PR #38).
- ADR: Not applicable. The block follows the feature and slot pattern of
  `add-triage-result` and decides nothing that lasts beyond this screen.

## Usage

Upload an order on `/triagem` as a seller or the sales manager. Once the
triage finds the customer, the proposed order appears under the result.

## Implementation notes

- On this screen, the product search of `orders` ("Incluir") sets the product
  and the quantity of the line for review.
