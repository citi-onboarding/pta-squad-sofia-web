## Context

The API change `add-document-triage-agent` answers the triage with the agreed
`TriageResult` and every failure as a problem with an English `detail` and a stable `code`. The `/triagem` page belongs to
S3-02a, which has no web pull request yet.

## Decisions

### 1. The block receives the API client

`TriageResult` takes `client` and `documentId`, as `SendPanel` takes `client`.
The page passes the portal's client, and the feature stays free of `src/app`.

### 2. The triage starts once

`useTriage` runs the `POST` as a query keyed by the document, with no automatic
retry and no refetch. React Query shares one request between renders, so the
block never starts two runs. "Tentar de novo" runs the query again.

### 3. The Web writes the messages from the code

The API answers in English, as the repository rules ask, with a stable `code`.
The block maps each code to its Portuguese text and never shows the `detail`.
"Tentar de novo" appears for `triage_invalid_output`, `triage_limit_reached`,
`triage_timeout`, and `triage_unavailable`, because a new attempt can work. An
unreadable document, a document out of reach, a triage not found, a running
triage, and a refused choice show their text without the button. An unknown
code shows a fixed message with the button.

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
