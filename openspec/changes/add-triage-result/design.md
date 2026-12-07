## Context

The API change `add-document-triage-agent` answers the triage with the agreed
`TriageResult` and every failure as a problem with `detail` and, for a run that
ended without a valid answer, `runStatus`. The `/triagem` page belongs to
S3-02a, which has no web pull request yet.

## Decisions

### 1. The block receives the API client

`TriageResult` takes `client` and `documentId`, as `SendPanel` takes `client`.
The page passes the portal's client, and the feature stays free of `src/app`.

### 2. The triage starts once

`useTriage` runs the `POST` as a query keyed by the document, with no automatic
retry and no refetch. React Query shares one request between renders, so the
block never starts two runs. "Tentar de novo" runs the query again.

### 3. The API writes the messages

The block shows the `detail` of the problem. "Tentar de novo" appears for
`INVALID_OUTPUT`, `STEP_LIMIT`, `COST_LIMIT`, `TIMEOUT`, `PROVIDER_ERROR`, and a
503 without a key, because a new attempt can work. An unreadable document
(422 without `runStatus`), a document out of reach (404), and a running triage
(409) show the message without the button. Anything else shows a fixed message
with the button.

### 4. Choosing the customer

The options show "É este" for customers the person may choose. For a seller, a
candidate from another portfolio shows only its name, because the API refuses
that choice. The answer of the choice replaces the cached result, so the block
shows the chosen customer.

### 5. Text only

Every string from the API goes into React as text. No `dangerouslySetInnerHTML`.

## Risks / Trade-offs

- [S3-02a's page changes its slot] → the block is one component with two props.
- [No page yet] → the scenarios run as component tests with MSW; the end-to-end
  test with axe waits for the page.
