## Why

The administrator has no screen to create the DistriLux accounts, link each seller to
their ERP portfolio, hand out temporary passwords, or see who changed what (US-029).
The API (change `add-user-administration` of the API repository) already answers these
routes; the portal needs the screens and the forced password change (RN-26). Card S3-10.

## What Changes

- Screen "Usuários" (administrator only): list, create, edit, deactivate, reactivate,
  and give a new temporary password. The ERP seller is picked from the list of the ERP.
- Screen "Auditoria" (administrator only): the most recent user events.
- Screen "Trocar senha" for every role, in the menu of every role.
- Mandatory password change: when the sign-in or `/auth/me` says the account must change
  its password, the portal sends the person to "Trocar senha" and keeps them there until
  they change it; only the current user, password, renewal, and sign-out calls are made.
- Menu of the administrator, in order: Usuários, Carga do histórico, Sincronização com o
  ERP, Auditoria. The two middle items belong to S3-09; this change adds only its own.

Out of scope: historical load and ERP sync screens (S3-09), "forgot my password",
deleting users, pagination, and creating the real accounts after the deploy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `access`: user administration, the mandatory password change, and the user audit,
  seen from the portal. It matches the `access` capability of the API.

## Impact

- **Business:** US-029, RN-26, RN-08, RN-09.
- **Security:** the temporary and the new passwords are never kept in React state beyond
  the field, never in the URL, storage, logs, or error reports. Every call is checked
  again by the API; the portal is never the only barrier.
- **API contract:** uses the routes of the API change as they are. Nothing is invented.
  Merge order: API first, then web.
- **Other features:** S3-09 registers two more administrator routes in the same map;
  whoever lands second resolves the order.
