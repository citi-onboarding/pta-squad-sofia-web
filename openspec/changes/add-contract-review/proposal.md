## Why

The sales manager still reads every supply contract to find its dates and notice deadline (US-020). The API branch of S3-06 (`add-contract-proposal`) now turns a PDF triaged as a contract into a proposal; the portal needs the screens where she sees what is waiting, checks each field next to the PDF, and saves or discards it, so the contract reaches the S3-03 list without typing a date by hand.

## What Changes

- `/contratos` gets a "Para conferir" section above the list, for the sales manager only: the proposals of `GET /api/v1/contract-proposals`, oldest upload first, each with its warnings and a link to review it.
- New route `/contratos/conferir/:documentId`, sales manager only: the PDF next to a form with one block per contract or amendment. Each field is editable and shows below it, as text, what the document says and the excerpt it came from. The customer is read only, with "Trocar cliente" leading to `/triagem?documento=<id>`. The end in force and the notice deadline are the ones the API computed. Buttons "Salvar" and "Descartar"; a failed reading offers "Tentar de novo".
- Every error of the save, discard and read-again routes is shown by its stable `code`, in Portuguese.
- A seller, finance or admin cannot open the queue or the review; an API `403` shows the no-access page.

Out of scope:

- In `/triagem`, "Encaminhado à gerente" for the seller (B8) and "Conferir contrato" for the sales manager: the triage result screen (S3-02b Web, Fernando) is not on `develop` nor on the S3-03 Web branch. Recorded as pending; it is added when that screen exists.
- Editing a saved contract (US-032), notices (US-022), keeping unsaved edits across visits (the form keeps them only while the page is open).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: adds the review queue, the review of a proposal and its save and discard. The capability is introduced by the open change `add-contracts-list` (S3-03); this change adds requirements to it.

## Impact

- Business: nothing becomes a contract without the sales manager's review (RN-10); the dates and deadline she sees are the API's, computed with the S3-03 rules (RN-11).
- Security: the routes are sales-manager-only in the portal and the API checks every call again. Document text arrives already masked (`[CNPJ_n]`, `[ENDERECO]`) and is rendered as text, never as markup. The save body carries no customer: the API reads it from the document.
- API contract: consumes the five `/api/v1/contract-proposals` routes and `GET /api/v1/documents/:id/file` of API S3-06, validated with Zod at the feature boundary. No API change. Saving answers `503 contracts_unavailable` until API #30 is wired; the screen shows it.
- Base: built on the S3-03 Web branch (`feat/s3-03-contratos`), which is not on `develop` yet.
