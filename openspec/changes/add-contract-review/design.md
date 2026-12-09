## Context

See proposal.md for why. The API side is the change `add-contract-proposal` on the API branch `feat/s3-06-contrato-pdf`; its design sections 8 to 11 (routes and answers, save and discard races, customer choice B4, business rules B1 to B8) fix what this portal consumes. The task owner's labels: A8 and A9 are the routes, answers, save and discard; A10 is the customer read only with "Trocar cliente" to `/triagem?documento=<id>`; A11 is the triage notices ("Encaminhado à gerente" for the seller, "Conferir contrato" for the sales manager), added at the end of the S3-02b result block once #24 wired it on `/triagem`. This branch starts from the S3-03 Web branch, which has `/contratos` and the `contracts` feature; the triage result screen of S3-02b (Web #17) is on neither.

## Goals / Non-Goals

**Goals:** the queue on `/contratos`; the review page with the PDF; save and discard with every error code in Portuguese; sales-manager-only access.

**Non-Goals:** computing the end or the deadline in the portal; keeping edits after leaving the page.

## Decisions

1. **The proposal lives in `src/features/contracts`.** The API groups it under document triage, but the portal capability is the sales manager's contracts; the spec says so. Endpoints (`api/contract-proposals.ts`) validate every answer with Zod schemas copied from the API's `contract-proposal.http-schemas.ts`, and the query options receive the `ApiClient`.
   - Rejected: a new `contract-proposals` feature. It would be a second capability for one screen flow and would need the contracts list invalidation across features.

2. **The page is composed in `src/app`.** `/contratos/conferir/:documentId` is `src/app/routes/contract-review-page.tsx`. It puts the `documents` feature's `OriginalPreview` (and its file query) next to the `contracts` feature's form. Features do not import each other (`AGENTS.md`), so only the app joins them.

3. **The end and the deadline are the API's.** The form shows `items[i].conditions.endDate` and `noticeDeadline`. The portal does not recompute them after an edit; the saved list shows the result. Rejected: copying the S3-03 date rules into the portal, which would drift from the API.

4. **The save body is built from the form, never from the proposal object.** Only filled fields go, the customer never does (the API refuses it with `400`). The money field takes reais in pt-BR and converts to integer cents in a pure function with its own tests.

5. **Errors by `code`, one table.** `readReviewFailure(error)` parses the Problem Details body with Zod and maps the code to the Portuguese text of the spec; `fields` and `number` are parsed when present. Unknown codes fall back to the generic text. The API's English `detail` is never shown.

6. **Queue order in the portal.** The API already sends oldest first; the portal sorts again by `uploadedAt` so the rule holds even if the API changes. Cheap and stable.

7. **Discard asks inline.** The confirmation is an alert with "Descartar" and "Voltar" on the page; no modal component exists in `src/shared/ui` and adding one is out of scope.

8. **`EXTRACTING` polls, for a while.** The proposal query refetches every 3 s while the state is `EXTRACTING`, and stops otherwise. The page gives up after 2 minutes of waiting (task owner, 2026-12-09) and offers "Tentar de novo", which calls the read-again route and starts a new 2-minute wait. The interval belongs to the query observer, so leaving the page stops it.
   - Rejected: polling with no limit. A stuck extraction would ask the API forever while the tab stays open.

## Risks / Trade-offs

- [API schemas copied by hand drift] → The e2e simulated API and the unit fixtures use the API's shapes; the real-API test plan covers the drift.
- [Save answers 503 until API #30 is wired] → The screen shows the `contracts_unavailable` text and keeps the form.
- [Triage notices depend on the S3-02b block] → They are an optional `contractNotice` of `TriageResult`, filled by the page by role, so the block keeps its layout and the triage feature does not import contracts.
- [Base branch not merged] → The PR is based on `feat/s3-03-contratos`; it is rebased on `develop` after S3-03 Web merges.

## Migration Plan

No data. The route is new; rollback is reverting the change.
