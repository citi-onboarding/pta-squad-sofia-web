## Why

The triage agent (S3-02b) classifies a read document and finds its customer.
The seller needs to see that answer next to the PDF, understand how the agent
got there, and confirm the customer when there are options, without retyping
anything.

## What Changes

- New feature `triage`: the calls `POST /api/v1/documents/:id/triage` and
  `POST /api/v1/documents/:id/customer` with Zod for every answer, and the
  `TriageResult` block with the type, the reason, the customer or the options,
  the notice for a customer of another portfolio, the observations, and the
  agent steps in order.
- The triage starts once when the block opens. A document already triaged
  comes back from the API without a new run.
- Every failure shows the Portuguese text of the API's error code, with
  "Tentar de novo" when a new attempt can work.
- All text from the API is rendered as React text.

## Capabilities

### New Capabilities

- `triage`: the triage result of a document and the choice of its customer.

## Impact

- Web only. Calls the routes of the API change `add-document-triage-agent`.
- The feature imports only `src/shared`. The `/triagem` page of S3-02a passes
  `<TriageResult />` in its `resultSlot`; that one line and the end-to-end test
  with axe come when the page exists.
