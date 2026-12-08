## 1. SDD

- [x] 1.1 Rewrite proposal, spec and design on the current develop with the photo increment, codes, automatic 503 retry, prototype layout and the texts approved on 2026-12-07.
- [x] 1.2 Check S3-02b (#17): `TriageResult({ client, documentId })` goes in the page's `resultSlot`.

## 2. Shared transport

- [x] 2.1 Red. Write the client tests for multipart, Blob of any type, body deadline, cancellation, 401 in Blob mode and the origin check. Run them and record the failures.
- [x] 2.2 Green. Extend the shared client with opt-in modes. Run the client tests and the existing suite.

## 3. Documents feature

- [x] 3.1 Red. Write MSW tests for the upload, quota, metadata and file calls (schemas, 90-second deadline, error mapping by code). Run and record.
- [x] 3.2 Green. Implement the injected API functions and query options.
- [x] 3.3 Red. Write component tests for the upload area (pointer, keyboard, drop, accept hint, disabled while reading). Run and record.
- [x] 3.4 Green. Implement the upload area with the prototype layout.
- [x] 3.5 Red. Write tests for the reading state, every refusal code, unknown failures, the single 3-second retry after 503 and unreadable. Run and record.
- [x] 3.6 Green. Implement the reading state and the upload mutation with the retry.
- [x] 3.7 Red. Write tests for the PDF and photo preview (`blob:`, title and alternative text, release on replacement and unmount). Run and record.
- [x] 3.8 Green. Implement the PDF and photo viewers.
- [x] 3.9 Red. Write tests for the triage layout (default result text, supplied `resultSlot`). Run and record.
- [x] 3.10 Green. Implement the triage layout.

## 4. Page, route and menu

- [x] 4.1 Red. Write tests for `/triagem` (limits and quota, upload to `?documento=`, reload, 404 and failure texts, 403 no-access, session change) and for the route map and menu by role. Run and record.
- [x] 4.2 Green. Compose the page in `src/app`, add the route and the menu item. Adjust Sprint 2 tests in separate commits, keeping their intent.
- [x] 4.3 Refactor. Review the feature and page structure and rerun the tests.

## 5. Whole card, phones and accessibility

- [x] 5.1 Write the card scenario → test table. Cover what is missing Red → Green.
- [x] 5.2 Playwright with axe: entry, keyboard (Enter and Space), refusals, 503, unreadable, PDF and photo preview, reload, finance without the menu.
- [x] 5.3 Playwright at 360, 375 and 390 pixels: no sideways scroll, 16-pixel margins, one-line buttons, long file names wrap.
- [x] 5.4 Measure the four-tab bar labels at 320–430 pixels on Windows and Linux before the change.
- [x] 5.5 Red. Four tabs use the 12-pixel tag type and fewer keep the small type (unit); the phone e2e at the nine widths with one-line tabs from 344 pixels. Run and record.
- [x] 5.6 Green. Switch the tab labels to the tag token only with four tabs or more; measure again on Windows and Linux.

## 6. Consolidation

- [ ] 6.1 Simulate `.github/workflows/ci.yml` in a clean worktree without `.env`; run the end-to-end tests also in the official Playwright Linux image.
- [ ] 6.2 Run format:check, verify, test:coverage, build, test:e2e and strict OpenSpec validation on the final commit.
- [ ] 6.3 After the owner's manual test: change summary, PR text with the notice to #17.
