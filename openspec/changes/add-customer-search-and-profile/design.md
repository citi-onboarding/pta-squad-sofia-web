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
off, because the API filters. The text is debounced for 300 ms with
`useDebouncedValue`, moved to `src/shared/lib` so the order screens (S2-06)
reuse it; the query key `["customers", "search", q]` only changes after the
pause, so TanStack Query makes one request per pause and caches repeated
texts. Rejected: a hand-written listbox (ADR-0007 forbids it).

While the list is open, Base UI hides the rest of the page from assistive
technology (`aria-hidden`) for any typeable combobox, whatever `modal` says.
Tab used to leave the list open and move the focus into those hidden links, so
the field closes the list on Tab (WAI-ARIA combobox pattern). axe still reports
`aria-hidden-focus` statically while the list is open, because the hidden menu
contains links; the end-to-end check skips only that rule in that state, and a
test proves the keyboard cannot reach the hidden links.

### Profile layout (task owner, 2026-12-04)

The profile follows the prototype more closely: a "‹ Clientes" link on top; the
legal name with the status (dot and word, as DESIGN.md asks) next to it and a
line with code · segment · city/state;
the "Novo pedido" button with its reason on the right; a main column (the color
field with the last sync badge, the five lines, overdue and old receivables)
and, from the desktop width, a "Dados do ERP" side panel that stacks below on a
phone. Differences recorded in the pull request:

- The notice for a customer that is not active uses the error tone and the
  task owner's wording instead of the card's attention notice and sentences,
  and adds "Fale com o financeiro." for sellers and sales managers only.
- The empty overdue sentence is "Nenhum título vencido. O cliente está em dia."
- The meter in the color field shows the limit already used (credit limit
  minus available credit, both from the API); only this proportion is computed
  on screen. The error red on navy is 2.42:1, below the 3:1 for graphics, so
  the full bar above the limit has a white outline (15.7:1) and the state is also
  in text.
- The browser tab title becomes "DistriLux" (not part of the card).

### Search kept while the session lasts (task owner, 2026-12-04)

`createPortalSession` creates a small in-memory search store next to the
session and clears it in the session's `clearData`, which already runs on
sign-out, on an ended session, and on a role change. The customers page reads
the last text from it and writes each change; the feature only receives
`initialText` and reports `onTextChange`, because it cannot import the
session. With a remembered text the field takes the focus and the list opens,
so Tab still closes the list before reaching what Base UI hides. Results come
from the query cache when still there. Nothing goes to browser storage or the
address, so a reload starts empty.

### Tables on a phone (task owner, 2026-12-04)

A layout decision of the task owner for small screens, with no new business
rule. Below 1024 px, the receivable tables drop secondary columns with the
S2-01 `DataTable` (`secondary`), as DESIGN.md asks: "Parcela", "Vencimento",
and "Origem" in "Títulos vencidos"; "Vencimento" and the per-row
"fonte: planilha" tag in "Títulos antigos", where the section sentence above
the table covers the source. What must stay visible goes under the number, in
the "Título" column, hidden from 1024 px where the columns show it: the due
date in both tables, and the source of an overdue receivable as a small tag.
The shared `DataTable` is not changed.

Dropping only "Parcela" and "Origem" was not enough: measured at 390 px, with a
350 px area, the overdue table was 16 px and the old receivables table 30 px
too wide, because the "Título" column keeps the `DataTable` minimum of 96 px.
Rejected alternatives: a short date and a "Venc." header (each table would need
its own measurement, and the date would read differently by screen); moving
"Status" or "Atraso" under the number (the two tables would follow different
rules); letting the table scroll sideways inside its area (the spec asks for
the tables to fit).

### Pages and routes

`src/app/routes/customers-page.tsx` and `customer-profile-page.tsx` read the role
with `useSessionUser` (S2-02) and navigate to `/clientes/<code>` and
`/pedidos/novo?cliente=<code>`. `route-access.ts` marks `/clientes` and
`/clientes/:code` ready, which puts "Clientes" in the menu. S2-02 tests that used
`/clientes` as a page not yet available now use `/pedidos`, and the tests of
today's menu expect "Clientes".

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

### Credit breakdown (PM decision, 2026-12-02)

The lines read `credit` and `overdueReceivablesCents` from the API as they
are. "dos quais vencido" is indented under "Não pagos" because it is part of
that amount, not one more deduction. The API sums the overdue total, so the
screen does not depend on which list shows each overdue receivable.

### Response schemas

The search schema is strict on the fields it shows. The profile schema reads
only the fields this change shows and ignores others.

### Spreadsheet receivables (PM decision, 2026-12-02)

The screen shows each list as the API sends it; the API already puts each
receivable in one list. The source sentence follows the spreadsheet rows: with
"Títulos antigos" when that section has rows, otherwise with the overdue
receivables when one of them comes from the spreadsheet, otherwise nowhere.
The sentence for a missing export date keeps the card's wording, so the screen
never invents a date.

### Decisions made during implementation

- **Search failures do not retry silently.** The search query sets
  `retry: false`: the person is typing, and the notice already offers
  "Tentar de novo", which refetches, reopens the list, and returns the focus to
  the field. The profile keeps one retry, except for a `404`.
- **Label kept while the list is open.** Base UI asks for a native `<label>`
  with `Combobox.Input`, and hides the rest of the page from assistive
  technology while the list is open, label included. The input also points to
  the label with `aria-labelledby`, so its name survives.
- **Short reason next to a disabled "Novo pedido".** The attention notice
  carries the card's sentence ("Cliente bloqueado no ERP. Novos pedidos estão
  suspensos."); the reason next to the button is short ("Cliente bloqueado no
  ERP"), so the same sentence is not read twice.
- **Any status other than ATIVO blocks a new order** (RN-02), shown as
  received with a neutral tone.
- **The 404 link is a router `Link` to `/clientes`.** It is a link, not an
  action, so it stays a link; the actions keep the callbacks.
- **A failure other than `404`** on the profile shows "Não foi possível abrir
  a ficha agora. Tente de novo." with "Tentar de novo".

## Risks / Trade-offs

- [Debounce tests are flaky with real time] → fake timers with
  `shouldAdvanceTime` and `userEvent.setup({ advanceTimers })`. Testing
  Library only advances its own `setTimeout(0)` under Jest, so a frozen clock
  hangs `userEvent` in Vitest. "Not yet" checks advance the clock exactly;
  "arrived" checks wait with `findBy` and `waitFor`.
- [The pages wait for S2-02] → the feature is complete and tested first; the
  route rows and the end-to-end tests are the last commit, after #9.
- [Someone reads "dos quais vencido" as one more deduction] → it sits indented
  under "Não pagos", and the color field keeps the API's available credit.
