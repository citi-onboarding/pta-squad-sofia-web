## 1. SDD

- [x] 1.1 Read the S3-16 card, the contracts feature, the pages and the blocked-orders card
- [x] 1.2 Write proposal, spec, design and tasks; `openspec validate add-contract-notices --strict`

## 2. Red

- [x] 2.1 The developer writes tests for the notices API calls, the `ContractNotices` component (list, handling, 409, failure, empty, error and retry), and the pages (manager only, no call for other roles); run and failing
- [x] 2.2 Write the e2e spec with the simulated API (manager sees and handles, other roles do not, axe, 390 px)

## 3. Green

- [x] 3.1 `api/contract-notices.ts`, `queries/contract-notices-queries.ts`, `components/contract-notices.tsx`
- [x] 3.2 Place it on the contracts page and on the manager's home

## 4. Refactor

- [x] 4.1 Remove duplication with every test green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/add-contract-notices.md`; evaluate the ADR (none: local, reversible)
- [x] 5.3 Prepare the pull request text with `[task:S3-16]`
