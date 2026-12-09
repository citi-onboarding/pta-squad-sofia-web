## 1. SDD

- [x] 1.1 Read the API decisions (design sections 8 to 11, the HTTP schemas and the error codes) on the API branch `feat/s3-06-contrato-pdf`
- [x] 1.2 Write proposal, spec (`contracts`), design and tasks; `openspec validate add-contract-review --strict`

## 2. Red

- [x] 2.1 The developer writes the tests first: endpoint schemas and calls (MSW), money conversion, save body, error table, queue section, review form, review page, route access
- [x] 2.2 Write the e2e spec with the simulated API: queue, review, save, discard, errors, axe, keyboard, 360/375/390 px without sideways scroll, seller without access
- [x] 2.3 Run the tests and record that they fail for the expected reason

## 3. Green

- [x] 3.1 Endpoints, schemas and query options in `src/features/contracts`
- [x] 3.2 Queue section, review form, error table and money conversion
- [x] 3.3 Review page in `src/app`, its route and access, the queue on `/contratos`
- [x] 3.4 Run the narrow tests, then unit and e2e

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior; tests stay green

## 5. Consolidation

- [x] 5.1 `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [ ] 5.2 CI simulation once on the final commit (clean clone, no `.env`, Playwright Docker image)
- [x] 5.3 `docs/changes/add-contract-review.md` from the template; ADR decision
- [ ] 5.4 Pending: triage notices ("Encaminhado à gerente", "Conferir contrato"). The S3-02b result block is on `develop` (#17), but `/triagem` does not render it yet: its `resultSlot` is still commented out in `src/app/routes/triage-page.tsx:143`, which is S3-02b scope. Added when that slot is wired
- [ ] 5.5 Real-API test plan for the task owner
