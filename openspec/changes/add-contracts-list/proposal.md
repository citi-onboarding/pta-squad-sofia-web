## Why

The sales manager keeps supply contracts as PDFs and finds each notice deadline by opening them, and she has already missed one. S3-03 (US-021) stores the contracts in the API with their deadlines and situation; this change gives her the `/contratos` screen that lists them, nearest notice deadline first, with the situation of each one for today.

## What Changes

- Replace the provisional `/contratos` page with the contracts list, read from `GET /api/v1/contracts` (API change `add-contract-deadlines`, branch `feat/s3-03-contratos`).
- Show, per contract: customer, number, end of the current term, notice period, notice deadline and situation, in the order the API sends (nearest deadline first, expired last).
- Show the situation as dot + word in the design system's status tones: "Em dia" neutral, "Avisar até dd/mm/aaaa" attention (orange), "Prazo de aviso vencido" and "Vencido" error (red), "Renovado automaticamente" info (blue), with the new period under it.
- Show "1 aditivo" or "N aditivos" under the contract number; it opens a side panel with the number and signing date of each amendment, closed with Esc.
- Empty, loading and error states ("Nenhum contrato salvo. Os contratos entram pela triagem de documentos."; "Tentar de novo" on error).
- Add "Contratos" to the menu for `SALES_MANAGER` only, before "Triagem". Seller, finance and admin keep the no-access state on `/contratos`.
- Phone widths (320–430 px): secondary columns move under the customer, nothing scrolls sideways, and the manager's five tabs keep every label on one line.
- Shared UI, opt-in only: the status badge gains an option to show a given label and tone (off by default; order statuses unchanged), and the tab bar with five tabs uses content-sized tabs and an 11 px label type (one to four tabs unchanged).

Out of scope: reading the contract PDF, the review screen and the manager's queue (S3-06, US-020); notices and recording a non-renewal (US-022, US-017); editing a saved contract (US-032); manual registration (it does not exist); the mobile app; the prototype's "Precisa de você" and "Esperando confirmação" blocks.

## Capabilities

### New Capabilities

- `contracts`: the manager's contracts list with notice deadlines, situations, amendments, its states, and who can reach it.

### Modified Capabilities

None.

## Impact

- Business: the manager sees, for every contract, until when she must give notice, without opening the PDFs; the screen stays right even if the daily job failed, because the API computes the situation on each read.
- API contract: consumes `GET /api/v1/contracts` → `{ items: ContractListItem[] }` as agreed in the S3-03 card. The portal validates the answer with Zod at the feature boundary, keeps the API order, and shows the API's situation label. An unknown situation code is shown with its label in the neutral tone and recorded, instead of breaking the list.
- Security and privacy: contracts hold no personal data. Only `SALES_MANAGER` reaches the screen; the API checks the role again (`403` for others) and the portal never calls the endpoint for other roles. No new credentials, no `VITE_*` values.
- Shared code: two opt-in options in S2-01 and S3-02a pieces, both off by default and measured before and after. A new 11 px `tab-compact` type token in `DESIGN.md`.
- Other features: none imported.
