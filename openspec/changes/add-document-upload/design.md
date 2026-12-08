## Context

See proposal.md for why. The portal has one role map (`src/app/route-access.ts`) read by the route guard and the menu, and one injected `ApiClient` wired to the session callbacks. Since S2-02 the current `develop` added the customers, orders and my-orders screens; they extend the same route map, menu and router. The API side is PR #27 (`9359357`), which answers problems in English with a stable `code` and accepts PDF, JPEG and PNG by content.

The first version of this change was written on the S2-02 base, 117 commits behind `develop`, and kept only in the local branch `backup/s3-02a-web-codex`. It is redone here test-first on the current `develop`.

## Goals / Non-Goals

**Goals:** the card's Web scenarios with the approved photo increment, the prototype's entry layout, and a `resultSlot` that S3-02b can fill from `src/app`.

**Non-Goals:** showing extracted text, triage results, the recent-uploads list, HEIC.

## Decisions

### Shared transport

Extend the injected `ApiClient` with opt-in modes instead of a second client:

- a `FormData` body is passed to fetch as is, and the JSON `Content-Type` is not set, so the browser writes the boundary;
- `responseType: "blob"` returns a successful body as a Blob and asks for `*/*`, because the original may be a PDF or a photo; errors are still read as JSON problems;
- the deadline and the caller's signal stay active until the body is read, not only until the headers arrive;
- a path is refused when the resolved URL leaves the configured origin (for example a backslash path), before credentials are attached.

Rejected: a separate upload client (two places for authentication and the 401 callback); `XMLHttpRequest` for progress (the card shows no progress, only "Lendo o documento…").

### Deadline

The upload request uses its own 90-second deadline: transfer plus the synchronous read (the reference two-page scan reads in about 11 seconds in the production image). Other requests keep the 10-second default.

### Messages by code

The API sends English `detail` and a stable `code`. The feature maps `code` to the card's Portuguese text (spec table). The English `detail` is never shown, so wording changes on the API cannot leak into the screen. 401 and 403 have no `code` on the API (shared guards): 401 follows the session callback, as in S2-02, and 403 renders the existing no-access state. Everything else shows "Tente de novo.". The notice title "Não foi possível enviar o documento" and the reload texts were approved by the task owner on 2026-12-07 because the card does not define them.

### Automatic retry after 503

`document_reading_unavailable` means the OCR capacity was busy or the read failed transiently; the API keeps no partial state and a resend does not consume quota. The upload mutation retries once, only for that code, after 3 seconds, and keeps "Lendo o documento…" during the wait. Other errors are not retried: 409 means a read is running, and the others are final. Rejected: TanStack Query's generic retry (it would also retry refusals and network errors that already took the full deadline).

### Preview

After a completed upload the page writes `?documento=<id>`; on reload it reads the metadata and then the original, both with TanStack Query keyed by the document id and the user id. The original is fetched in Blob mode and validated at the feature boundary. A PDF goes to a titled iframe and a photo to an `<img>` with alternative text, chosen by the `Content-Type` of the original, which the API sets from the type it verified by content (the public metadata has no media type field). Each component creates its `blob:` address in an effect and revokes it on replacement and unmount. The page is keyed by the session user so a new session starts empty.

### Layout and composition

The entry follows the prototype (`scrTriagem`): `PageHeader` with title and subtitle, a dashed rounded area with the upload icon in an orange circle and the sentence "Arraste o documento aqui ou clique para escolher", the formats and limits line, and the protection line with a shield icon. The dashed area is a drop zone holding a native `<button>` that opens a hidden file input, so Enter and Space work the same in every browser (a `<label>` is not focusable, and a focused file input reacts to keys differently per browser). The button holds the icon and the call, which is its whole name; the limits line sits beside it in the zone as its description, because visible text inside a button must be part of its name (WCAG 2.5.3, found by axe). The button's layer covers the zone, so a click anywhere opens the chooser; only the button fades while reading, so the limits keep their contrast. The zone accepts dropped files. The input is cleared after each choice so the same file can be chosen again after a refusal. The recent-uploads list of the prototype is left out (not in the PRD).

`triage-layout.tsx` takes `preview` and `resultSlot`; the original is on the left and the result on the right from tablet width, stacked on phones. `resultSlot` defaults to "A leitura do documento aparece aqui". The page in `src/app/routes/triage-page.tsx` composes the feature's components and owns `resultSlot`, so S3-02b adds `<TriageResult client={apiClient} documentId={id} />` there without one feature importing another. S2-01 components are used with their default behavior.

The triage tab makes the phone tab bar of `AppLayout` (S2-02/S2-X1) four tabs wide, (width − 8)/4 pixels each. Measured before the change in Chromium on Windows and in the Playwright Linux image, "Meus pedidos" in the 13-pixel small text is 86.8 and 89 pixels wide: it takes two lines at 320 and 344 pixels, and at 360 pixels on Linux. The bar switches its labels to the 12-pixel tag token only when it has four tabs or more (about 80 pixels), so the one-line rule holds from 344 pixels; with three tabs or fewer nothing changes. At 320 pixels a tab is 78 pixels and no token of a readable size fits "Meus pedidos", so it may take two lines there (owner's decision, 2026-12-08). Shortening the label was rejected because it changes a Sprint 2 text; accepting two lines at 360 pixels was rejected because it breaks the one-line rule.

## Risks / Trade-offs

- [A read longer than 90 s fails on the screen while the API finishes] → The API keeps the document; resending the same file returns it without a new read or quota use.
- [The automatic retry doubles the wait on a second 503] → One retry only; the second 503 is shown with the resend message.
- [Merging with Sprint 2 changes to the route map, menu and their tests] → Adjust old tests in separate commits, keeping their intent.
- [Fonts differ between Windows and the Linux CI] → Run the end-to-end tests also in the official Playwright Linux image.
- [The tab bar is shared with Sprint 2 screens] → The smaller labels apply only with four tabs; fewer tabs keep the Sprint 2 type, measured before and after on Windows and Linux, and the PR points out the change.
- [S3-02b depends on `resultSlot`] → Name and place agreed with #17; the page passes it.

## Migration Plan

No data migration. Deploy after API PR #27. Rollback removes the route and the menu item; the shared client modes are opt-in.
