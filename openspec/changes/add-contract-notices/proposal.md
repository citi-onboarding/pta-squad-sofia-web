## Why

The sales manager has missed a contract notice deadline before. S3-03 shows the deadline on `/contratos`, but nothing calls her attention to it when she signs in. US-022 asks for a visible notice for every contract in "Avisar até" or "Prazo de aviso vencido", which she marks as handled, keeping who did it and when. This change is the portal side (web); the API side is the `s3-16-api` session.

## What Changes

- Add a "Avisos de contrato" block that lists the contracts with a pending notice, read from `GET /api/v1/contracts/notices`: customer, contract number and situation ("Avisar até dd/mm/aaaa" or "Prazo de aviso vencido"), each with a "Marcar como tratado" button and a "Ver contratos" link to `/contratos`.
- "Marcar como tratado" calls `POST /api/v1/contracts/{id}/notice-handled`; the notice leaves the list. The API records who handled it and when.
- Show the block on the sales manager's home and on top of the contracts screen. Seller, finance and admin never see it and the portal never calls the endpoints for them.
- States: loading, error with "Tentar de novo", and "Nenhum aviso de contrato pendente." when there is none.

Out of scope: the "Precisa de você" block (cut, see design); recording a non-renewal (US-017); the mobile app; computing situations in the portal (the API owns them).

## Capabilities

### New Capabilities

- `contracts`: contract notices for the manager, with handling.

### Modified Capabilities

None. The `contracts` list requirements come from `add-contracts-list`, which is not archived yet, so this change only ADDS.

## Impact

- Business: the manager sees at sign-in which contracts need a notice and closes each one with one click.
- API contract: consumes `GET /api/v1/contracts/notices` → `{ items: Contract[] }` (same item as the list) and `POST /api/v1/contracts/{id}/notice-handled` (no body in the answer; 404 unknown contract; 409 `contract_notice_not_pending`). Answers are validated with Zod at the feature boundary.
- Security and privacy: contracts hold no personal data. Only `SALES_MANAGER` sees the block; the API checks the role again. No new credentials and no `VITE_*` values.
- Other features: none imported; the pages in `src/app` compose the block.
