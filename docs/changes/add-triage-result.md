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
  "Tentar de novo", which starts the triage again. An unreadable document, a
  document out of reach, and a running triage show the message without it.

## Impact

- Web only. Depends on the API change `add-document-triage-agent`; the block
  calls routes that exist only after that pull request merges.
- No route, navigation, or environment change. The block is not on any page yet:
  the `/triagem` page of S3-02a passes it in its `resultSlot` when that page
  exists.
- No new dependency.

## Validations executed

- `pnpm verify` (typecheck, lint, test, spec:validate, skills:check):
  `Test Files 73 passed (73)`, `Tests 1580 passed (1580)`, skills check
  `Totals: 9 passed, 0 failed (9 items)`.
- `pnpm build`: exit code 0.
- `pnpm test:coverage` on the feature: `Tests 33 passed (33)`, 96.07% of lines,
  95.34% of branches, and 100% of functions in `src/features/triage`.
- `openspec validate add-triage-result --strict`: "Change 'add-triage-result' is
  valid".
- `prettier --check src/features/triage openspec/changes/add-triage-result`: "All
  matched files use Prettier code style!". The full `pnpm format:check` fails on
  this Windows checkout for every file of the repository, because
  `core.autocrlf=true` writes CRLF; the files of this change pass.
- `pnpm test:e2e` with axe: Not applicable yet. It waits for the `/triagem` page
  of S3-02a (task 3.1).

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
