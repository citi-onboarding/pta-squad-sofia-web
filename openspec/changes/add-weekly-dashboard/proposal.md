## Why

The sales manager needs to see in seconds how the week is going (US-013) and
which customers are overdue (US-014). S3-04 delivers both screens on top of the
API routes of the same task.

## What Changes

- `/painel` becomes the weekly dashboard: invoiced sales as the hero number,
  the change against the previous week in reais and percent ("—" without a
  base), portal orders with their own label, sales by seller and by state,
  a week picker, and the last sync time.
- New `/painel/atraso`: overdue customers ordered from the longest delay, with
  overdue amount, largest delay, and seller, a seller filter, and the overdue
  titles of the chosen customer.
- Both routes are for `SALES_MANAGER` only (RN-08) and enter the menu.
  Finance no longer opens `/painel`.
- Out of scope: risk (S3-07), the app (S3-01), monthly evolution (US-015),
  PDF (US-031), and the blocked-orders card, which stays on the home page.

## Capabilities

### New Capabilities

- `dashboard`: weekly sales and overdue customers screens.

### Modified Capabilities

None. The route access table changes only for `/painel`.

## Impact

- **Business.** Numbers come from the API; the web only formats them.
- **Security.** The screens show sales and titles of every customer; the menu
  and route guard hide them from other roles, and the API checks again.
- **API.** Reads `GET /api/v1/dashboard/week`,
  `GET /api/v1/dashboard/overdue-customers`, and
  `GET /api/v1/dashboard/overdue-customers/{code}`, validated with Zod.
- **Documentation.** Change summary in the API repository records the screen
  design.
