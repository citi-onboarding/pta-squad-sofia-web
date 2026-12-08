---
change_id: add-document-upload
date: 2026-12-08
status: in-progress
owners: [giovannareis7]
tags: [web, documents, triage, sprint-3]
related_adrs: []
openspec_change: openspec/changes/add-document-upload/
---

# Document upload and preview for triage (S3-02a)

## Objective

Sellers and sales managers receive orders and contracts as PDFs or photos and
read them by hand. `/triagem` lets them upload the file, see it being read,
and see the original beside the area where the S3-02b triage result will
appear.

## Change made

- A new feature, `src/features/documents`: Zod schemas for the metadata, the
  quota and the original; one `api/*.ts` file per call (`uploadDocument`,
  `getDocumentQuota`, `getDocument`, `getDocumentFile`), each receiving the
  injected `ApiClient`; query and mutation options; and the components
  `UploadArea`, `ReadingState`, `OriginalPreview` (with `PdfViewer` and
  `PhotoViewer`) and `TriageLayout`.
- `document-errors.ts` maps the API problem `code` to the card's Portuguese
  text. The English `detail` is never read.
- The upload mutation retries once, after 3 seconds, only for
  `503 document_reading_unavailable`, and keeps "Lendo o documento…" during the
  wait. It has its own 90-second deadline; other calls keep the 10-second
  default.
- The original is fetched with the session in Blob mode and shown through a
  `blob:` address that each viewer creates in an effect and revokes on
  replacement and unmount. A PDF goes to a titled iframe and a photo to an
  `<img>` with alternative text, chosen by the original's `Content-Type`.
- The shared `ApiClient` gained opt-in modes: a `FormData` body is sent as is
  (the browser writes the boundary), `responseType: "blob"` returns a Blob and
  asks for `*/*`, the deadline and the caller's signal cover the body read, and
  a path whose resolved URL leaves the configured origin is refused before
  credentials are attached. JSON calls keep their behavior.
- `src/app/routes/triage-page.tsx` composes the feature and owns
  `resultSlot`. `route-access.ts` adds `/triagem` for `SELLER` and
  `SALES_MANAGER` with the "Triagem" menu item; `router.tsx` adds the route.
- The upload area is a drop zone holding a native `<button>`: its name is the
  call, and the limits line is its description (WCAG 2.5.3, found by axe).
- The phone tab bar of `AppLayout` (S2-02/S2-X1) shows its labels in the
  12-pixel tag token when it has four tabs or more. With three tabs or fewer it
  keeps the Sprint 2 small type.

## Resulting behavior

- The entry shows the title, the subtitle, the dashed upload area with the
  orange circle, "PDF, JPG ou PNG · até 10 MB e 10 páginas", "Você pode enviar
  mais N hoje" from the API quota (hidden when the quota cannot be read), and
  the protection line.
- A chosen or dropped file is uploaded in field `file`; "Lendo o documento…"
  shows while the read runs and the area cannot take another file.
- After a read, the address becomes `/triagem?documento=<id>` and the PDF or
  photo appears beside "A leitura do documento aparece aqui".
- An unreadable document shows "Não foi possível ler este arquivo" with the
  original beside it.
- Refusals (413, 415, 422 pages, 422 cannot open, 429, and the other codes in
  the spec table) show "Não foi possível enviar o documento" with the card's
  text; an unknown failure says "Tente de novo.". No English text is shown.
- A brief reading outage (503) is retried once; a second one asks to resend.
- Uploading the same file again returns the same document and does not use
  quota.
- Reloading rebuilds the view from the address without uploading; an unknown
  or foreign id says "Documento não encontrado.".
- `FINANCE` and `ADMIN` have no "Triagem" item; `/triagem` shows the no-access
  state and calls nothing.
- At 320 to 430 pixels nothing scrolls sideways and the page keeps 16 pixels
  from each edge. Tab labels stay on one line from 344 pixels; at 320 pixels
  "Meus pedidos" takes two lines (owner's decision, 2026-12-08).

## Impact

- **Navigation:** new route `/triagem` and a fourth phone tab for sellers and
  sales managers.
- **Shared component — tab bar (S2-02/S2-X1):** with four tabs the labels use
  12 px (tag token, weight 600) instead of 13 px. Measured before and after in
  Chromium on Windows and in the Playwright Linux image at 320, 344, 360, 375,
  390, 393, 412, 414 and 430 px. Before, "Meus pedidos" (86.8 px Windows, 89
  px Linux) took two lines at 320 and 344 px, and at 360 px on Linux; "Novo
  pedido" took two lines at 320 px. After, "Meus pedidos" is 81.7 px and 80 px
  and stays on one line from 344 px; "Novo pedido" fits at every width. The
  one-tab bar (`FINANCE` today) measured 13 px/400 before and after; the
  three-tab case is covered by a unit test that keeps the Sprint 2 class.
- **Shared code — API client:** opt-in multipart and Blob modes, a deadline
  covering the body, and an origin check. Existing JSON calls are unchanged.
- **API contract:** consumes API PR #27 (`POST /api/v1/documents`,
  `GET /api/v1/documents/quota`, `GET /api/v1/documents/:id`,
  `GET /api/v1/documents/:id/file`). The Web depends on `code`, not on
  `detail`. The public metadata has no media type; the viewer uses the
  `Content-Type` of the original.
- **S3-02b (#17):** fills `resultSlot` in `triage-page.tsx` with
  `<TriageResult client={apiClient} documentId={id} />`; no feature imports
  another.
- **Security and privacy:** the browser receives only public metadata and the
  authorized original; extracted text and the CNPJ map stay on the server.
  Nothing about the document is logged.
- **Environment:** no new variable.

## Validations executed

Run on 2026-12-08 in a clean worktree with no `.env`, at commit `02f186c`,
with the CI variables and `CI=true`. Every command below exited with code 0.

- `pnpm install --frozen-lockfile`: no error.
- `pnpm format:check`: "All matched files use Prettier code style!"
- `pnpm verify` (typecheck, lint, `pnpm test`, `pnpm spec:validate`,
  `pnpm skills:check`): "Test Files 84 passed (84)", "Tests 1782 passed
  (1782)"; OpenSpec "Totals: 10 passed, 0 failed (10 items)".
- `pnpm build`: "built in 2.18s", no error.
- `pnpm test:coverage`: "Tests 1782 passed (1782)"; all files 97.04%
  statements, 94.3% branches, 97.01% functions, 97.69% lines. The first run
  in the worktree stopped before any test with "Cannot find module
  'semver/functions/gte'" from `make-dir` (a missing link in that worktree's
  `node_modules`); after deleting that `node_modules` and a new
  `pnpm install --frozen-lockfile`, it passed with the numbers above.
- `pnpm exec openspec validate --all --strict`: "Totals: 10 passed, 0 failed
  (10 items)".
- `pnpm test:e2e` on Windows: "194 passed", "6 skipped" (`real-api.spec.ts`,
  which runs only with real credentials). This includes the 26 tests of
  `e2e/triage.spec.ts`.
- The whole end-to-end suite in the official Playwright image
  (`mcr.microsoft.com/playwright:v1.65.1-noble`, Linux, Node v22.23.5,
  Playwright 1.65.1, `CI=true`, no `.env`): "194 passed", "6 skipped". Before
  the tab bar change, this image showed "Meus pedidos" on two lines at 360 px.
- Tab bar Red → Green: the unit test for four tabs failed before the change
  and the phone end-to-end test failed at 320 and 344 px on Windows and at
  320, 344 and 360 px on Linux, only for tab labels on two lines; after the
  change `src/app/routes/app-layout.test.tsx` passed 36 of 36 and the phone
  tests passed at the nine widths on both systems.
- Horizontal scroll reported in the manual test: it came from the Chrome F12
  device emulator, which drew the page at desktop size and switched to the
  phone size without redrawing; a reload (F5) removed it, and in a private
  window the task owner measured `scrollWidth` = `clientWidth` = 390 and
  `scrollX` 0. Measured in Chromium and in the installed Chrome, with and
  without phone emulation, at the nine widths, on the sign-in, home,
  customers, customer profile, new order, my orders with the panel, and the
  triage states with a real PDF, a photo and an unreadable file:
  `innerWidth`, `visualViewport.width` and `clientWidth` stayed the device
  width and the page scrolled 0 px. Only decorations clipped on purpose pass
  the edge (the sign-in drawing and the profile circle). Nothing was changed
  for it.
- Commit `976ad9d` (end-to-end test only) makes the triage phone test also
  run with phone emulation and check that `innerWidth`,
  `visualViewport.width` and `clientWidth` equal the device width: "35
  passed" on Windows and in the Playwright Linux image; ESLint, typecheck and
  Prettier clean.

## Related artifacts

- Proposal: `openspec/changes/add-document-upload/proposal.md`
- Specification: `openspec/changes/add-document-upload/specs/documents/spec.md`
- Design: `openspec/changes/add-document-upload/design.md`
- Tasks: `openspec/changes/add-document-upload/tasks.md`
- ADR: Not applicable. The change adds a feature on existing boundaries: the
  route map, the injected `ApiClient` and TanStack Query. The client modes are
  opt-in and reversible, the origin check enforces the existing rule that
  request paths stay relative, the `blob:` preview is local to the feature,
  and the tab bar type is a local, measured style choice. None of them changes
  a durable system boundary or data contract, adds a dependency or provider,
  sets a new security, privacy or compatibility invariant, or settles a
  recurring disagreement.

## Usage

Sign in as a seller or sales manager, open "Triagem" and choose or drop a PDF,
JPEG or PNG of up to 10 MB and 10 pages. Requires the API with PR #27.

## Implementation notes

- The texts the card does not define (subtitle, notice title, "Tente de
  novo.", the reload texts, the automatic retry) were approved by the task
  owner on 2026-12-07.
- The prototype's "Enviados recentemente" list is left out (not in the PRD).
  HEIC photos are not accepted.
- The accessible names of the regions, "Documento enviado" and "Resultado",
  are not visible text.
- At 320 px "Meus pedidos" takes two lines: a 78 px tab is narrower than the
  label in any readable token.
