## Context

The API owns which contracts have a pending notice and who handled it. The portal shows the list and sends the handling. The sales manager's home is changing in S3-12 (not on `develop` yet), so the block is a self-contained component that the home only places.

## Decisions

### One isolated component, placed by the pages

`ContractNotices` receives the `ApiClient` and fetches and mutates by itself. The home and the contracts page decide only whether to place it (manager only). This keeps the S3-12 merge to one line.

- Rejected: reading the notices from the contracts list. The list is also sorted and paged by deadline, and the API owns the "pending" flag.

### Handling refetches instead of editing the cache

After "Marcar como tratado" the notice list is invalidated and the notice leaves with the refetch; the button is disabled while the call runs. A 409 `contract_notice_not_pending` (someone else handled it) shows "Este aviso já foi tratado." and refetches; other errors show a retry message and keep the notice.

### "Precisa de você" is cut

The card allows cutting it. The notices are the part that must ship; the block needs the S3-12 home.
