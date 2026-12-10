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
  cliente" (A10), the states, and save, discard and read again. In the
  `triage` feature, on a contract the sales manager chooses the found
  customer or any candidate, whatever the portfolio (B4); the triage page
  then asks for the proposal again. Orders and sellers keep the S3-02b rule.
- A warning code the portal does not know is left out, on the review and on
  the queue.
- A save, discard or read-again error shows in the page alert and in the
  S2-01 failure toast at the bottom of the screen; focus and scroll move to
  the alert. Field errors stay below each field.

In `src/features/documents` (S3-02a viewer, so `/triagem` changes too):

- `components/pdf-viewer.tsx` and `use-object-url.ts`: the PDF opens fit to
  the width (`#view=FitH` on the `blob:` address), with a 448 px frame on a
  phone (`h-112`), and "Abrir PDF em tela cheia" opens the same
  `blob:` in a new tab.

In `src/app` (continued):

- `routes/use-reading-wait.ts`: the wait stops after 2 minutes ("A leitura
  está demorando. Tente de novo."); "Tentar de novo" waits again. The
  interval belongs to the query observer, so leaving the page stops it.
- `routes/discard-action.tsx`: "Descartar" asks first, on the page.
- `routes/triage-page.tsx` (A11): fills the new optional `contractNotice` of
  the triage feature's `TriageResult` by role. The block shows it last, only
  for a `CONTRACT`, and keeps its layout; the triage feature does not import
  contracts. `routes/link-style.ts` holds the text link style both pages use.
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
- A11: in `/triagem`, when the triage result says `CONTRACT`, the S3-02b
  result block ends with "Encaminhado à gerente" for the seller (B8) or the
  link "Conferir contrato" to `/contratos/conferir/<id>` for the sales
  manager; an order shows neither.

## Impact

- API: consumes API S3-06 (`add-contract-proposal`, #35, merged, saving
  through the contracts module of #30) and `GET /api/v1/documents/:id/file`;
  no API change.
- Base: `develop`, with Web #20 (S3-03), #21 (S3-07) and #24 (the triage
  result on `/triagem`).
- Follow-up: the error map (`api/review-failure.ts`) still has
  `contracts_unavailable`, which the API no longer answers; remove it, its
  unit case and the two page tests that mock a `503` in a later change. The
  S3-03 list's "Contratos indisponíveis" is its own load error and stays.
- Tests: the shared MSW handlers answer an empty queue by default; the
  S3-03 e2e answers an empty queue too.

## Validations executed

On 2026-12-09, Windows, at `004b604` (the last code commit):

- Red: `0e41983` and `90b43eb` (tests only); the unit tests failed on the
  missing modules, the route and the section, and the e2e on the web server
  typecheck (missing modules).
- Green `5ad17e0`: `pnpm exec vitest run src/features/contracts src/app/routes …`
  `Tests 191 passed` then the full unit suite `Tests 2187 passed (2187)`;
  `pnpm exec playwright test e2e/contract-review.spec.ts e2e/contracts.spec.ts`
  `61 passed`.
- Refactor `004b604`: `Tests 553 passed (553)` on `src/features/contracts`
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
updated after the code, in `d9282eb`):

- Red `eed5009`: 17 tests failed for the expected reasons (no item region,
  no text in the "Mensagens" region, `src` without `#view=FitH`).
- Green `4069c83`: `Tests 620 passed (620)` on `src/app`,
  `src/features/contracts` and `src/features/documents`; typecheck and
  eslint clean.
- `d9282eb` e2e in `mcr.microsoft.com/playwright:v1.65.1-noble`, Node
  22.23.5, no `.env`: `contract-review.spec.ts` and `triage.spec.ts`
  `77 passed`.

Rebases on `develop` (`7b99bd2`, then `c4603d7` with #24), 2026-12-09: the
hashes above are the rebased ones. `6d12318` replaced `h-[75svh]`, which
the design token rule refuses, with `h-svh`; full height trapped the finger
inside the PDF, so `926f99a` (Red, 60 to 75% of a 700 px screen with page
left below) and `693c48a` (Green, `h-112`, 448 px) fixed it.

A11 (triage notice): Red `30a5cb1` (3 tests failed: no notice, no
"Encaminhado à gerente", no "Conferir contrato" link), Green `ef24366`
(`Tests 2354 passed (2354)`), Refactor `f0c6d00` (one link style), e2e
`3a808f7` (the sales manager sees "Conferir contrato").

Simulated CI on `3a808f7` (clean clone, Node 22.24.0, no `.env`, inside
`mcr.microsoft.com/playwright:v1.65.1-noble`): `format:check` clean;
`verify` `Tests 2358 passed (2358)`, skills `16 passed, 0 failed`; `build`
ok; `test:e2e` `292 passed`, `6 skipped` (real-API spec); "CI SIMULATION
RESULT: PASSED".

Review of the pull request, 2026-12-10 (spec first): Red `64e6925` (4 tests:
the sales manager had no "É este"), Green `3cd9a81` (`Tests 548 passed` on
triage and app); Red `26fb4d2` (an unknown warning broke the review and the
queue), Green `6b24022`. At `6b24022`: `format:check`, `typecheck`, `lint`
and `openspec validate --strict` clean; unit `Tests 2364 passed (2364)`; e2e
in the Playwright image (`contract-review`, `triage`, `application`, `login`,
`contracts`): `150 passed`.

The manual verification with the real API was done on 2026-12-09; its
screenshots are in the pull request comment. Other outputs are local
evidence, outside the repository (customer data does not go into the repo).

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
