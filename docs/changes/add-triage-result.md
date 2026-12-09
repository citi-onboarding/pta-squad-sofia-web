---
change_id: add-triage-result
date: 2026-12-07
status: in-progress
owners: [Luiz Fernando]
tags: [documents, triage, ai]
related_adrs: []
openspec_change: openspec/changes/add-triage-result/
---

# Triage result block

## Objective

The triage agent of the API classifies a document and finds its customer. This
change shows that answer to the seller, with the steps the agent took, and lets
them confirm the customer when there are options.

## Change made

- New feature `src/features/triage/` that imports only `src/shared`.
- `api/triage.ts` calls `POST /api/v1/documents/:id/triage` and
  `POST /api/v1/documents/:id/customer`, checks every answer with Zod, and reads
  a failure into its message and whether a new attempt can work.
- `queries/triage-queries.ts` runs the triage as a query keyed by the document, with no
  automatic retry and no refetch, so the block starts one run. The customer
  choice, a mutation in the component, replaces the cached result.
- `TriageResult` receives `client` and `documentId`, like `SendPanel`, and
  shows the type, the reason, the customer or the options, the notice for a
  customer of another portfolio, the observations, and the steps. Notices and
  errors use the shared `Alert`; buttons use the shared `Button`.
- The `/triagem` page passes `TriageResult` in the `resultSlot` of its layout
  for a readable document. An unreadable file keeps the page's own message and
  starts no triage.
- The e2e simulated API answers `POST /documents/:id/triage` and
  `/customer` with a result, options, or a failure.

## Resulting behavior

- While the triage runs, the block shows "Analisando o documento…".
- The result shows the type, the reason, the customer name and code, and the
  steps as an ordered list in the order received.
- With options, each customer the person may choose has "É este"; after the
  choice the block shows the chosen customer.
- An option of another portfolio shows only the customer's name, without its
  code and without "É este". With no customer and no options, the block shows
  "Nenhum cliente encontrado no documento."
- A choice that fails keeps the options and shows the Portuguese text of the
  error code, or "Não foi possível salvar a escolha. Tente de novo."
- The type shows as "Pedido", "Contrato", or "Outro documento"; a refused step
  ends with "(recusado)".
- A customer of another portfolio shows only "Este documento é de X, que não está
  na sua carteira. Encaminhe ao vendedor responsável.", without "É este".
- Instructions found in the document show with "escrito no documento · não foi
  seguido".
- Every text from the API renders as text; `<img src=x onerror=alert(1)>` adds no
  image.
- Failures show the Portuguese text of the API's error code, never its English
  detail. A run without a valid answer, a hit limit, or a 503 shows it with
  "Tentar de novo", which starts the triage again. A triage still running
  (`triage_in_progress`) also offers it: the page stops waiting after 90 s,
  before the API frees a running triage, and once the run ends the API returns
  the saved result. An unreadable document, a document out of reach, and the
  daily limit of failed triages show the message without it.

## Impact

- Web only. It calls the routes of the API change `add-document-triage-agent`
  (pull request #28, merged).
- No route, navigation, or environment change. The block shows on the
  `/triagem` page of S3-02a (#19, merged), beside the original.
- No new dependency.

## Validations executed

Run on 2026-12-08, after the fix for a triage still running:

- `npx vitest run src/features/triage`: before the fix, `Tests 2 failed | 34
passed (36)` ("offers a new attempt after 409 triage_in_progress", "shows the
  failure 409 and starts again on Tentar de novo"); after it, `Tests 36 passed
(36)`.
- `pnpm verify` (typecheck, lint, test, spec:validate, skills:check):
  `Test Files 92 passed (92)`, `Tests 2007 passed (2007)`, skills check
  `Totals: 13 passed, 0 failed (13 items)`.
- `pnpm build`: exit code 0.
- Coverage of `src/features/triage`: `Tests 36 passed (36)`, 95.65% of lines,
  94.87% of branches, and 100% of functions.
- `openspec validate add-triage-result --strict`: "Change 'add-triage-result' is
  valid".
- `prettier --check --end-of-line auto` on the files of this change: "All
  matched files use Prettier code style!". Without that flag it fails on this
  Windows checkout only because of CRLF line endings; CI on Linux passes.

Run on 2026-12-09, after wiring the block into `/triagem` (task 3.1):

- `npx vitest run src/app/routes/triage-page.test.tsx`: before the wiring,
  `Tests 2 failed | 16 passed (18)` (the upload and the reload expected the
  triage reason in the result area); after it, `Tests 18 passed (18)`.
- `pnpm verify`: `Test Files 100 passed (100)`, `Tests 2184 passed (2184)`,
  skills check `Totals: 15 passed, 0 failed (15 items)`.
- `pnpm build`: exit code 0.
- `pnpm prettier --check . --end-of-line auto`: "All matched files use Prettier
  code style!".
- `pnpm test:e2e` with axe: `249 passed`, `6 skipped`. It covers the result,
  the options and the saved choice, and a failure with "Tentar de novo", each
  with no accessibility violations.
- After the review fixes (the simulated triage answer checked with the strict
  schema, a choice outside the offered options refused with 422
  `customer_not_a_candidate`, and the options kept after a choice, as the API
  does): `pnpm playwright test e2e/triage.spec.ts` `38 passed`.

## Related artifacts

- Proposal: `openspec/changes/add-triage-result/proposal.md`
- Specifications: `openspec/changes/add-triage-result/specs/triage/spec.md`
- Design: `openspec/changes/add-triage-result/design.md`
- Tasks: `openspec/changes/add-triage-result/tasks.md`
- ADRs: Not applicable. The block follows the feature pattern already in the
  web (a component that receives the API client, React Query, Zod, MSW tests)
  and adds no dependency, boundary, or contract of its own; the contract it reads
  is recorded by the API in ADR-0011.

## Usage

The page passes the portal's API client and the document id:

```tsx
<TriageResult client={apiClient} documentId={document.id} />
```

## Implementation notes

- The visual is plain on purpose. It gets tuned once the block sits on the
  `/triagem` page.
- "Tentar de novo" runs the query again; the API decides whether a new run
  happens.
