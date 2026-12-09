---
change_id: add-contract-review
date: 2026-12-09
status: in-progress
owners: []
tags: [contracts]
related_adrs: []
openspec_change: openspec/changes/add-contract-review/
---

# Contract review from a PDF (web)

## Objective

Give the sales manager the screens of S3-06: what the triage proposed as a
contract waits in "Para conferir" on `/contratos`, and she reviews each one
next to its PDF and saves or discards it, so no contract date is typed by
hand (US-020).

## Change made

In the `contracts` feature:

- `types/contract-proposal.ts`: Zod schemas of the API S3-06 answers (queue,
  proposal), copied from `contract-proposal.http-schemas.ts`, not strict.
- `api/contract-proposals.ts`: the five `/api/v1/contract-proposals` routes
  through the injected `ApiClient`.
- `api/review-failure.ts`: each Problem Details `code` to its Portuguese
  text, with `fields` (missing fields) and `number` (the contract an
  amendment waits for). The API's English `detail` is never shown.
- `components/reais.ts`: the minimum volume in reais (`1.234,56` or `1234`)
  to integer cents and back (RN-13), with the PostgreSQL integer as ceiling.
- `components/review-queue.tsx`: "Para conferir", oldest upload first.
- `components/review-form.tsx`: one section per contract or amendment, its
  title ("Contrato <number>" or "Aditivo nº …") above the white box with the
  line of `Section` (S2-01), never inside the box's border; under
  each field "No documento" and "Trecho" as text, or "Vem do contrato" /
  "Não encontrado no documento"; "Fim da vigência" and "Data limite de aviso"
  from the API. The save body holds only filled fields and never a customer.
- `queries/contract-proposals-queries.ts`: keys under `["contracts", …]`, so
  a save refreshes the list and the queue; while `EXTRACTING`, the proposal
  is asked for every 3 s.

In `src/app`:

- `routes/contract-review-page.tsx` at `/contratos/conferir/:documentId`
  (sales manager only, in `route-access.ts`): joins the `documents` PDF
  preview and the `contracts` form, the read-only customer with "Trocar
  cliente" (A10), the states, and save, discard and read again.
- A save, discard or read-again error shows in the page alert and in the
  S2-01 failure toast at the bottom of the screen; focus and scroll move to
  the alert. Field errors stay below each field.

In `src/features/documents` (S3-02a viewer, so `/triagem` changes too):

- `components/pdf-viewer.tsx` and `use-object-url.ts`: the PDF opens fit to
  the width (`#view=FitH` on the `blob:` address), with a frame of the full screen
  height on a phone (`h-svh`), and "Abrir PDF em tela cheia" opens the same
  `blob:` in a new tab.

In `src/app` (continued):

- `routes/use-reading-wait.ts`: the wait stops after 2 minutes ("A leitura
  está demorando. Tente de novo."); "Tentar de novo" waits again. The
  interval belongs to the query observer, so leaving the page stops it.
- `routes/discard-action.tsx`: "Descartar" asks first, on the page.
- `routes/contracts-page.tsx`: the queue above the list and the notice
  "Contrato salvo." / "Contrato descartado." after a decision.

## Resulting behavior

- The sales manager sees on `/contratos` the proposals waiting, oldest first,
  with file, number, customer, sender and role, day, state and warnings.
- The review shows the PDF beside the fields, each with the document's text
  and excerpt; the end in force and the deadline are the API's.
- Saving sends the reviewed values and returns to the list with
  "Contrato salvo."; discarding asks first and returns with
  "Contrato descartado.".
- Every error code of the API has a Portuguese text; `proposal_incomplete`
  marks the named fields "Obrigatório." and keeps what was typed.
- A reading in progress is asked for every 3 s, for up to 2 minutes.
- After the task owner's screen test: an error also shows at the bottom of
  the screen and focus goes to the page alert; each contract and amendment
  title sits above its box as a section; the PDF fits the width on phones
  (360 to 430 px) and opens full screen, on the review and on `/triagem`.
- A seller, finance or admin gets the no-access page and no proposal call.
- Pending (A11): in `/triagem`, "Encaminhado à gerente" for the seller and
  "Conferir contrato" for the sales manager. The S3-02b Web triage screen
  (Fernando, Web #17) is neither on `develop` nor on this base.

## Impact

- API: consumes API S3-06 (`add-contract-proposal`) and
  `GET /api/v1/documents/:id/file`; no API change. Until API #30 is wired,
  saving answers `503 contracts_unavailable`, shown as "Não é possível salvar
  contratos agora. Tente mais tarde." with the form kept.
- Base: built on the S3-03 Web branch `feat/s3-03-contratos`, not yet on
  `develop`; rebase after it merges.
- Tests: the shared MSW handlers answer an empty queue by default; the
  S3-03 e2e answers an empty queue too.

## Validations executed

On 2026-12-09, Windows, at `c450ac0` (the last code commit):

- Red: `ce571b8` and `2791521` (tests only); the unit tests failed on the
  missing modules, the route and the section, and the e2e on the web server
  typecheck (missing modules).
- Green `2eb1a48`: `pnpm exec vitest run src/features/contracts src/app/routes …`
  `Tests 191 passed` then the full unit suite `Tests 2187 passed (2187)`;
  `pnpm exec playwright test e2e/contract-review.spec.ts e2e/contracts.spec.ts`
  `61 passed`.
- Refactor `c450ac0`: `Tests 553 passed (553)` on `src/features/contracts`
  and `src/app`.
- Proofs of breakage: each guard removed, the named test failed, then
  restored: customer in the save body (3 tests), no 2-minute limit (1),
  seller allowed on the route (2), English detail shown (23), excerpt as
  markup (1), volume not checked (1), discard without confirming (2),
  deadline computed in the portal (1), queue in API order (1).
- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, test, spec:validate, skills:check):
  `Test Files 101 passed (101)`, `Tests 2199 passed (2199)`,
  `Totals: 14 passed, 0 failed (14 items)`.
- `pnpm test:coverage`: `Tests 2199 passed (2199)`; all files 96.97%
  statements, 93.04% branches, 97.28% functions, 97.57% lines.
- `pnpm build`: exit code 0.
- `pnpm test:e2e`: `270 passed`, `6 skipped` (the real-API spec).
- `openspec validate add-contract-review --strict`: "Change
  'add-contract-review' is valid".

Screen fixes, 2026-12-09, after the task owner's test (the OpenSpec was
updated after the code, in `486f4ce`):

- Red `e7ac0d3`: 17 tests failed for the expected reasons (no item region,
  no text in the "Mensagens" region, `src` without `#view=FitH`).
- Green `1138568`: `Tests 620 passed (620)` on `src/app`,
  `src/features/contracts` and `src/features/documents`; typecheck and
  eslint clean.
- `486f4ce` e2e in `mcr.microsoft.com/playwright:v1.65.1-noble`, Node
  22.23.5, no `.env`: `contract-review.spec.ts` and `triage.spec.ts`
  `77 passed`.

Rebase on `develop` (`7b99bd2`, with #20, #21 and #17), 2026-12-09: the
hashes above are the rebased ones. `30c5787` replaced `h-[75svh]`, which
the design token rule refuses, after the full unit suite caught it:
typecheck clean, `Tests 2347 passed (2347)`.

## Related artifacts

- Proposal: `openspec/changes/add-contract-review/proposal.md`
- Specification: `openspec/changes/add-contract-review/specs/contracts/spec.md`
- Design: `openspec/changes/add-contract-review/design.md`
- Tasks: `openspec/changes/add-contract-review/tasks.md`
- API: `add-contract-proposal` on the API branch `feat/s3-06-contrato-pdf`.
- ADR: Not applicable. A new route and screens inside one feature and the
  app layer, reversible by reverting the change.

## Usage

- Sales manager: `/contratos`, section "Para conferir", "Conferir" on a
  proposal, then "Salvar" or "Descartar".
- Direct address: `/contratos/conferir/<documentId>`.

## Implementation notes

- The schemas are a hand copy of the API's; the real-API test checks them.
- The reading wait counts from when the page opened, not from the upload; a
  reading already stuck on the API is retried with "Tentar de novo", which
  the API allows after twice its run timeout.
- Leaving the page stops the polling because the interval belongs to the
  query observer; there is no separate guard to remove, so that rule has a
  test but no proof of breakage.
