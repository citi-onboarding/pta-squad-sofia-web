---
change_id: add-customer-search-and-profile
date: 2026-12-04
status: in-progress
owners: [giovannareis7]
tags: [web, customers, credit, sprint-2]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-customer-search-and-profile/
---

# Customer search and profile screens (S2-05)

## Objective

Let sellers, sales managers, and finance find a customer and read the profile
with the available credit from the API, and start an order only for an active
customer (US-004, RN-01, RN-02).

## Change made

- `customers` feature: calls, Zod schemas, and queries for the two API
  operations; the search with the Base UI combobox (one request per 300 ms
  pause, from 2 characters); the profile with the header, the status as a word
  and a color, the color field, the credit breakdown, overdue receivables, the
  last sync badge, and "Novo pedido".
- Shared formatters: `formatCents` (`src/shared/lib/money.ts`) and
  `formatCalendarDate` (`src/shared/lib/datetime.ts`).
- The 300 ms wait hook `useDebouncedValue` moved from the customers feature to
  `src/shared/lib`, with its own tests, so the order screens (S2-06) reuse it.
- Pages `src/app/routes/customers-page.tsx` and `customer-profile-page.tsx`
  take the role from the S2-02 session and navigate to `/clientes/<code>` and
  `/pedidos/novo?cliente=<code>` (agreed with S2-06). `route-access.ts` marks
  `/clientes` and `/clientes/:code` ready for `SELLER`, `SALES_MANAGER`, and
  `FINANCE`, which puts "Clientes" in their menu.
- Tab closes the suggestion list (WAI-ARIA combobox pattern). The end-to-end axe
  check found that, with the list open, Base UI hides the rest of the page from
  assistive technology and Tab moved the focus into those hidden links.
- **PM decision, 2026-12-02 (Sofia): credit breakdown.** "Não pagos" shows the
  unpaid amount from `getAvailableCredit` (for example, R$ 15.000,00). Right
  below it, "dos quais vencido" shows the sum of the unpaid receivables already
  past due (for example, R$ 3.000,00), as information only, indented under
  "Não pagos". The available credit does not change; it keeps coming from
  `getAvailableCredit`. The screen reads both amounts from the API and never
  adds, subtracts, or splits them.
- **PM decision, 2026-12-02 (Sofia): spreadsheet receivables.** Each
  receivable appears once. An overdue receivable, from the ERP or the
  spreadsheet, is in "Títulos vencidos" with the source "ERP" or "planilha".
  The other spreadsheet receivables are in "Títulos antigos", with the
  "fonte: planilha" tag on each row and the sentence "fonte: planilha,
  exportada em 06/11/2026" (date from `SPREADSHEET_RECEIVABLES_EXPORTED_ON`).
  When "Títulos antigos" would be empty, the section does not appear (card);
  if an overdue receivable came from the spreadsheet, the sentence goes with
  "Títulos vencidos". Without any spreadsheet receivable, the sentence does not
  appear. Without an export date, the sentence is "fonte: planilha · data da
  exportação a confirmar" (card).
- **Difference from the card:** a negative available credit keeps the navy
  color field and shows a red "Acima do limite" tag below it, because red text
  on navy fails WCAG AA contrast.

- **Profile layout from the prototype (task owner, 2026-12-04):** a "‹ Clientes"
  link; the legal name with the status (dot and word) next to it and a code · segment
  · city line;
  one error notice for a customer that is not active ("Este cliente não pode
  comprar agora", "Está bloqueado no ERP." or "Está inativo no ERP.", plus
  "Fale com o financeiro." for sellers and sales managers); the last sync badge
  with the credit; "disponível de R$ <limit>" and a usage meter in the color
  field; a red mark on "dos quais vencido"; "Nenhum título vencido. O cliente
  está em dia."; a "Dados do ERP" side panel on wide screens; the DistriLux tab
  title (`VITE_APP_NAME` default, `index.html`, `.env.example`).
- **Usability improvement, beyond the card (task owner, 2026-12-04):** coming
  back to `/clientes` (the browser's back, the "Clientes" link, or the menu)
  shows the last typed search and its results again. It lives only in the app's
  memory, next to the session: a reload starts empty, nothing goes to browser
  storage or the address, and signing out or an expired session erases it. No
  new business rule.
- **Receivable tables on a phone (task owner, 2026-12-04):** a layout decision
  for small screens, with no new business rule. Below 1024 px, "Títulos
  vencidos" hides the "Parcela", "Vencimento", and "Origem" columns and shows
  the due date and the source ("ERP" or "planilha", as a small tag) under each
  receivable number; "Títulos antigos" hides "Vencimento" and the per-row
  "fonte: planilha" tag, shows the due date under each number, and the sentence
  "fonte: planilha, exportada em …" above the table covers the source. From
  1024 px the columns show as before. The shared `DataTable` is not changed.
- **Differences from the card (layout):** the notice uses the error tone and
  new wording instead of the card's attention notice; the
  empty overdue sentence is longer; the usage meter computes only the used
  proportion (limit − available, both from the API); the tab title is not part
  of the card.

## Resulting behavior

- The search suggests customers while typing, navigates with the keyboard, and
  explains an empty result by role or a failure with "Tentar de novo".
- The profile shows the limit, "Não pagos", "dos quais vencido", sent orders
  without a receivable, approved or sending orders, and the available credit.
- "Novo pedido" is enabled for an active customer, disabled with the reason
  for any other status, and absent for finance; a `404` shows "Cliente não
  encontrado" with a link back to the search.
- "Títulos antigos" lists the spreadsheet receivables that are not overdue,
  with status words; overdue receivables show their source.
- At 390 px both receivable tables fit the screen, with the due date (and, for
  overdue receivables, the source) under each receivable number.
- `/clientes` and `/clientes/:code` open for `SELLER`, `SALES_MANAGER`, and
  `FINANCE`, with "Clientes" in their menu; `ADMIN` gets the no-access page.
- Tab or Escape closes the suggestion list.

## Impact

- Depends on #9 (S2-02): the pages use its session, layout, route map, and
  `RequireRole`. This branch sits on `feat/s2-02-login` until #9 merges.
- Consumes the API change `add-customer-search-and-profile` (API PR #18),
  including `overdueReceivablesCents` and `spreadsheetReceivables`.
- No change to shared components; two shared formatters and the wait hook added
  to `src/shared/lib`.
- S2-02 tests that treated `/clientes` as a page not yet available, or today's
  menu as empty, were updated: they now use `/pedidos` and expect "Clientes".
- Accessibility: the axe check with the suggestion list open skips only
  `aria-hidden-focus`, which axe reports statically for Base UI's hiding; a test
  proves the keyboard cannot reach the hidden links.

## Validations executed

Run on 2026-12-04 at the last code commit `6127b4f`; every command exited
with code 0.

- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, `pnpm test`, `pnpm spec:validate`,
  `pnpm skills:check`): "Test Files 57 passed (57), Tests 1210 passed (1210)";
  OpenSpec "Totals: 5 passed, 0 failed (5 items)"; the other checks printed no
  error.
- `pnpm test:coverage`: "Tests 1210 passed (1210)"; all files 98.72%
  statements, 96.99% branches, 97.95% functions, 99.26% lines.
- `pnpm build`: built with no error.
- `pnpm test:e2e`: "120 passed", "6 skipped" (`real-api.spec.ts`, which runs
  only with `E2E_API=real`), including the 12 tests of `e2e/customers.spec.ts`.
  Run with `VITE_APP_NAME=DistriLux` in the process, because the local `.env`
  (not committed, not changed) still sets the old name; CI has no `.env`.
- `openspec validate add-customer-search-and-profile --strict`: valid.

## Related artifacts

- [Proposal](../../openspec/changes/add-customer-search-and-profile/proposal.md)
- [Spec](../../openspec/changes/add-customer-search-and-profile/specs/customers/spec.md)
- [Design](../../openspec/changes/add-customer-search-and-profile/design.md)
- [Tasks](../../openspec/changes/add-customer-search-and-profile/tasks.md)
- [ADR-0007](../adr/0007-design-system.md)
- ADR: Not applicable. The screens follow ADR-0007 (Base UI for behavior,
  DESIGN.md tokens for the look) and the S2-02 route map and session. Moving
  the wait hook to `src/shared` and closing the list on Tab are local,
  reversible changes inside one feature and the shared library; the
  `aria-hidden-focus` exception is limited to one test state and explained in
  the design. No new dependency, provider, or cross-cutting rule.

## Usage

Sign in as a seller, sales manager, or finance user and open "Clientes" in the
menu, or go to `/clientes/<code>`. The profile's "Novo pedido" leads to
`/pedidos/novo?cliente=<code>` (S2-06).

## Implementation notes

- The role reaches the feature as a prop and navigation leaves through
  callbacks, because a feature does not import the auth feature.
- The search tests keep the fake clock moving (`shouldAdvanceTime`), because
  Testing Library only advances its own `setTimeout(0)` under Jest.
