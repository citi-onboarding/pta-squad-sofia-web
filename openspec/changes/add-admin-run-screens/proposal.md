## Why

The administrator signs in and reads "O portal ainda não tem telas para o seu
perfil". Go-live needs the historical load with its pending report (US-012), and
IT needs to see that the ERP synchronization runs.

## What Changes

- Screen "Carga do histórico" and screen "Sincronização com o ERP", both for the
  administrator only, in the menu and, on a phone, as the tabs "Carga" and "ERP".
- "Início" leads the administrator menu and tabs, and the logo leads home for
  every role.
- The administrator home becomes "Início": what needs attention and shortcuts to
  the two screens.

In scope: reading `GET /api/v1/admin/history-load` and
`GET /api/v1/admin/sync-runs`. Out of scope: users, password change, audit
(S3-10), uploading or running the load, synchronizing from the portal, paging,
server-side filters.

## Capabilities

### New Capabilities

- `historical-load`: the administrator reads the report of the latest load.
- `erp-sync`: the administrator reads the synchronization and job runs.

### Modified Capabilities

None.

## Impact

- Business: the load and the synchronization can be checked on screen.
- Security: original spreadsheet rows hold customer data; they are shown only to
  the administrator, only when opened, and are never logged. The API checks
  access again.
- API contract: consumes the two new routes of the API change
  `add-admin-run-reports`.
