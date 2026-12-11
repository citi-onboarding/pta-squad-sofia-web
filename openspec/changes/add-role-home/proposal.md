## Why

The home (`/`) is still the provisional page of S2-02: the title "Portal de
pedidos", a sentence per role, and the API status ("API online"). It tells no
one what to do next. S3-12 gives each role the home its work starts from: the
seller sees the customers of their own portfolio in high risk and why (US-028),
the sales manager keeps the orders blocked by credit (S2-10), finance opens on
its approval queue, and the administrator keeps the home S3-09 made. Signing in
(US-001) then lands each person on the screen of their role (RN-08).

## What Changes

- The home title becomes "Início" for the seller and the sales manager, in place
  of "Portal de pedidos". **BREAKING** for anyone (tests, manuals) that looked
  for the old title.
- The API status ("API online", "API fora do ar", "Verificando API...") leaves
  the home. **BREAKING** for the `api-connectivity` requirement that placed it
  there; the API address and the no-secrets rules stay.
- The seller's home gets the "Clientes em risco" section: only customers in high
  risk of their own portfolio, at most 5, highest priority first, each with its
  main reason; a customer without contact for more than 5 business days is
  highlighted; a "Ver todos" link opens `/clientes-em-risco`. It has three
  states besides the list: not calculated yet, no customer in high risk, and an
  error with "Tentar de novo".
- The sales manager's home keeps the "Pedidos bloqueados por crédito" card,
  unchanged.
- Finance, at `/`, goes to `/aprovacoes`.
- The administrator's home stays the "Início" of S3-09.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-shell`: the home of each role (which screen each role sees at `/`, the
  title "Início", no API status).
- `customer-risk`: the seller's high-risk section on the home.
- `api-connectivity`: the API status is no longer shown on the home.

## Impact

- **Business**: the seller sees at once which customers to call this week, with
  the reason, instead of a generic page; finance saves one click.
- **Security**: none new. The seller's section reads the same endpoint as
  `/clientes-em-risco`, and the API already restricts a seller to their own
  portfolio; the browser filters only for display (band and count), never for
  access. Finance's redirect is navigation, not access control: the route
  guards of S2-02 stay as they are.
- **API contract**: unchanged. `GET /api/v1/risk/customers` (S3-07) is reused
  as it is; no new endpoint, field, or migration.
- **Code (web only)**: the home route of `src/app`, the `customer-risk`
  feature (a home section), and the e2e that expected "Portal de pedidos" or
  "API online".

### In scope

- The home per role, the seller's high-risk section and its states, the
  finance redirect, the updated e2e, accessibility (axe) and 390 px without
  horizontal scroll.

### Out of scope

- Any change to the API, the risk calculation, or the `/clientes-em-risco`
  screen.
- A home for finance other than the approval queue; new content on the
  administrator's or the manager's home.
- Recording a contact from the home (it stays on `/clientes-em-risco`).
