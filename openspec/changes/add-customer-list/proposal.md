## Why

The prototype opens "Clientes" with the portfolio already listed. Today the screen is empty until a person types 2 characters, so a seller cannot browse and a manager cannot see how many customers there are. The API now answers `GET /api/v1/customers` without `q` with the first customers and the total.

## What Changes

- `/clientes` opens listing up to 50 customers, ordered by name, read from `GET /api/v1/customers` without `q` (`{ items, total }`).
- Subtitle by role: seller "Sua carteira tem N clientes."; sales manager and finance "Todos os clientes, de todas as carteiras (N)." (N = `total`). When `total` is larger than the rows shown: "Mostrando 50 de N. Refine a busca."
- Each row: initials in a square, legal name, `code · …`, city/state, the situation only when it is not `ATIVO`, and an arrow; choosing it opens `/clientes/:code`.
- The existing search stays: with 2+ characters it shows the search result; clearing it brings the list back. The last search is still remembered.
- States: loading, error with "Tentar de novo", empty list, no result in the search.

Out of scope (version B, later): the available credit value and the filter chips (Todos, Em risco, Com títulos vencidos, Não podem comprar); the API does not send that data.

## Capabilities

### New Capabilities

- `customers`: the customer list that opens the screen, next to the search and profile of `add-customer-search-and-profile`.

### Modified Capabilities

None.

## Impact

- API contract: consumes `GET /api/v1/customers` without `q` → `{ items: CustomerSummary[], total }` (API branch `feat/customers-list`). With `q` the answer is unchanged (`{ items }`). The portal validates both with Zod at the feature boundary.
- Security and privacy: the API limits a seller to the own portfolio; the portal shows what it receives. No new credentials or `VITE_*` values. Test data is fictional.
- The order screen (`/pedidos/novo`) keeps using the search alone, with no list.
- Other features: none imported.
