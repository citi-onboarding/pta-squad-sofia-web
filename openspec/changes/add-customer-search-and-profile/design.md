## Context

See proposal.md for motivation and specs/customers/spec.md for the behavior.
The S2-01 design system is on `develop`: the shared components, `useLastSync`,
`LastSyncBadge`, and Base UI 1.9.0 with its combobox. S2-02 (#9), with the
session, `RequireRole`, the layout, and `route-access.ts`, is not merged yet;
its route map already lists `/clientes` and `/clientes/:code` as not ready.

## Goals / Non-Goals

**Goals:**

- A `customers` feature that follows `api-connectivity`: calls in `api/`,
  queries in `queries/`, components in `components/`, and the `ApiClient` by
  injection.
- Screens testable on their own with MSW before S2-02 merges.

**Non-Goals:**

- Pages, routes, menu, and end-to-end tests until S2-02 merges.
- Credit breakdown lines and the spreadsheet section until the PM answers.

## Decisions

### Role and navigation come from the app layer

A feature must not import another feature, and the session lives in the auth
feature of S2-02. The components therefore receive `role` as a prop and report
navigation through callbacks: `onSelect(code)` in the search and
`onStartOrder(code)` in the profile. The pages in `src/app/routes` will read
the session and navigate to `/clientes/<code>` and
`/pedidos/novo?cliente=<code>`. Rejected: importing the session hook (breaks
the feature rule) or `useNavigate` inside the feature (couples it to routing,
which belongs to `src/app`).

### Search with the Base UI combobox

The search uses `Combobox` from `@base-ui/react/combobox` (ADR-0007) with the
input value controlled by the component and Base UI's own filtering turned
off, because the API filters. The text is debounced for 300 ms inside the
feature; the query key `["customers", "search", q]` only changes after the
pause, so TanStack Query makes one request per pause and caches repeated
texts. Rejected: a hand-written listbox (ADR-0007 forbids it).

### Negative available credit (difference from the card)

The card asks for the negative value "in red". The color field is navy with
white text, and red text on navy fails WCAG AA. The color field stays navy,
the value keeps the minus sign, and a red "Acima do limite" tag appears right
below it. Decided by the task owner on 2026-12-02; recorded in the pull
request.

### Customer status in the feature

The shared `StatusBadge` maps order statuses and reports unknown ones, so a
customer status would raise a false alarm. A `customer-status` component in
the feature shows the word and the tone: Ativo `ok`, Bloqueado `error`,
Inativo `closed`. An unknown status is shown as received, in the neutral tone.

### Shared formatters

`formatCents` in `src/shared/lib/money.ts` uses `Intl.NumberFormat("pt-BR",
{ style: "currency", currency: "BRL" })`; `formatCalendarDate` in
`src/shared/lib/datetime.ts` rearranges a `YYYY-MM-DD` string without creating
a `Date`, so no time zone can shift the day. Both are shared because S2-06 and
S2-09 show the same values. Days overdue come from the API; the screen never
computes them.

### Response schemas

The search schema is strict on the fields it shows. The profile schema reads
only the fields this change shows, so the spreadsheet fields the API will add
after the PM answers do not break it.

## Risks / Trade-offs

- [Debounce tests are flaky with real time] → fake timers with
  `userEvent.setup({ advanceTimers })`.
- [The pages wait for S2-02] → the feature is complete and tested first; the
  route rows and the end-to-end tests are the last commit, after #9.
- [Credit lines missing until the PM answers] → the color field is shown alone;
  the lines are added in a later cycle of this change.
