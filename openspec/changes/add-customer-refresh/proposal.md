## Why

The credit and the receivables in the customer profile can be up to one hour
old. When a customer has just paid, the seller cannot see it. Task S3-13
(US-003, RN-01, RN-08) adds an "Atualizar agora" button in the profile that asks
the API to read the customer from the ERP now. Deadline: 2026-12-11.

## What Changes

- "Atualizar agora" button in the customer profile, next to the time of the
  data shown ("Atualizado em DD/MM/AAAA HH:MM").
- The button calls `POST /api/v1/customers/:code/refresh` (API change
  `add-customer-refresh`), is disabled while the call runs, and shows the new
  profile and the new time on success.
- On `429` and `503` the screen keeps the data it had and shows the API's
  message ("Este cliente foi atualizado há menos de 1 minuto." / "O ERP não
  respondeu. Os dados abaixo são de ...").
- The "Atualizado em" time comes from the profile's `dataAsOf` when the API
  sends it, and from the last sync otherwise.

Out of scope: refreshing several customers at once; refreshing products; the
mobile app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customers`: adds the on-demand refresh in the profile.

## Impact

- Business: the seller sees a payment made minutes ago before quoting.
- Security: the browser only calls the API with the session; the ERP key stays
  in the server; the access rules and the one-minute limit are enforced by the
  API.
- API contract: new `POST /api/v1/customers/:code/refresh`; new optional
  `refreshedAt` and `dataAsOf` in the profile (accepted when absent, for an
  older API).
