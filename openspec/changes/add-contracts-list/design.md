## Context

See proposal.md for why. The API side (`add-contract-deadlines`) computes the current term, the notice deadline and the situation on every read, sorts the list, and builds the situation label ("Avisar até 30/12/2026"). The portal only shows that list. `/contratos` already exists in `route-access.ts` for `SALES_MANAGER` with a provisional page and no menu entry. The S2-01 `StatusBadge` knows only the 11 order statuses: anything else is drawn neutral and reported as an unknown order status. The S3-02a tab bar switches to the 12 px `tag` type from four tabs; with the contracts entry the manager gets five tabs.

## Goals / Non-Goals

**Goals:**

- A `contracts` feature that mirrors `my-orders`: `api/` with the Zod schema at the boundary, a query with every input in its key, presentational components, and the page composed in `src/app`.
- Reuse `DataTable`, `StatusBadge`, `EmptyState`, `Alert`, `Button` and the Base UI drawer without changing their default behavior.

**Non-Goals:**

- Sorting or computing anything about dates in the portal: the API is the single source of the order, the deadline and the situation.
- A route per contract (`/contratos/:id`): the panel holds only the amendments, so it is local state, not an address.

## Decisions

### The situation comes from the API; the portal maps the code to a tone

The label is the API's (`situation.label`), so "Avisar até dd/mm/aaaa" can never disagree with the deadline the API computed. The portal maps `situation.code` to a tone in the feature (`ON_TRACK` neutral, `NOTICE_DUE` attention, `NOTICE_OVERDUE`/`EXPIRED` error, `AUTO_RENEWED` info). The schema accepts any string as code: a code added later by US-022 is shown with its label in the neutral tone and reported once, as `DESIGN.md` says for statuses outside the list, instead of turning the whole list into an error.

- Rejected: building the label in the portal from the code and the deadline. It duplicates a rule the API owns.
- Rejected: `z.enum` on the code. One new code would hide every contract.

### `StatusBadge` gains an opt-in `display`

`StatusBadge` gets an optional `display: { label, tone }`. When given, it draws that label and tone and does not look up the order map or report anything. Without it, the badge is byte-for-byte the same: the 11 order statuses and an unknown one are rendered before and after the change and compared. The contract situation badge lives in the feature and reports its own unknown codes through `reportError`.

- Rejected: adding the five situations to `ORDER_STATUSES`. They are not order statuses: an order could then show "Vencido", and the order filter would accept them.
- Rejected: a second badge in `src/shared/ui`. It would duplicate the dot + word markup and the tone classes.

### Amendments: a button under the number opens a drawer

The count is a button inside the "Número" cell. Below 1024 px that column is hidden, so the same button is drawn under the customer through the `DataTable` `after` slot, as "Continuar" in `my-orders`. The rows themselves are not clickable: only contracts with amendments have a detail, and a clickable row that opens nothing would be a dead control. The drawer is Base UI's modal drawer, as in `my-orders`: it traps the focus, closes on Esc, and returns the focus to the button.

### Five tabs: content-sized tabs and an 11 px label

Measured in Chromium with Inter (`evidencias-web/20261208-fase0-medicao-abas.txt`): the five labels add up to 307 px at 12 px. Equal tabs need 82 px each for "Meus pedidos", so they fit only from 417 px. Content-sized tabs at 12 px fit from 315 px, but at 320 px the labels are 1 px apart. At 11 px with content-sized tabs, they are 6 px apart at 320 px. So with five tabs each tab is `flex-auto` (its label plus an equal share of the rest), the label does not wrap, and the type is a new `tab-compact` token (Inter 600, 11 px). The ladder stays monotonic: 13 px up to three tabs, 12 px with four, 11 px with five. With four tabs or fewer nothing changes.

- Rejected: equal tabs at 12 px. Two labels wrap from 320 to 416 px.
- Rejected: a "Mais" tab hiding Contratos and Triagem. It adds a component and hides Sprint 3 entries.
- Rejected: shorter labels. They would change Sprint 2 texts ("Meus pedidos", "Novo pedido").

### Phone layout

As in S2-05 and S2-09: `Número`, `Fim`, `Aviso prévio` and `Data limite` are `secondary` columns. Below 1024 px they are hidden and shown under the customer as "CF-2026-005 · Fim 28/02/2027 · Aviso prévio 60 dias · Data limite 30/12/2026". Customer and situation stay as columns.

## Risks / Trade-offs

- [The API label changes wording] → The portal shows it as it comes; the tone still follows the code. The API's own tests pin the five labels.
- [The API sends an empty situation label] → The API builds the label from a closed list of five codes (`contractSituationCodes` in `contracts.schemas.ts`), so an empty label is an API bug. The portal does not invent a fallback text the card does not define; the badge would show only the dot. Not guarded here, by decision; a fallback would need a text from the task owner.
- [The API sends a blank customer name] → The name comes from the customer record, outside the contracts API. A name made only of spaces is treated like a missing one and the code is shown, with no new text.
- [11 px labels are smaller than the rest of the bar] → Only for five tabs, and the same size as the `eyebrow`. Native tab bars use 10–12 px. Contrast is unchanged.
- [The e2e server on port 4173 may be someone else's stale preview] → The e2e runs in the official Playwright container (own network), as in the CI.
- [The API PR is not on `develop` yet] → The schema mirrors the API branch's `contractListItemSchema`, and the e2e simulator parses its answers with the portal's schema made strict.

## Migration Plan

No data migration. Deploy after the API change: without it, the screen shows the error state for the manager only. Rollback: revert the web PR; `/contratos` returns to the provisional page.
