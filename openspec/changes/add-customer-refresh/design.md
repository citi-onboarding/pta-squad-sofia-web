## Context

See proposal.md - Why. The profile is a TanStack Query query keyed
`["customers", code]`. The API answers the refresh with the same profile shape.

## Decisions

- The refresh is a mutation; on success its answer replaces the profile query
  data, so no second GET is needed. Rejected: invalidating and refetching
  (one more request and a flash of old data).
- On failure the query data is untouched, so the screen keeps the previous
  data. The `429` and `503` `detail` are written by the API for the person (in
  Portuguese) and shown as they come; any other failure shows a fixed fallback.
- The badge keeps the time of the last sync (decided in the S3-13 review, 2026-12-11); the
  button sits next to it, and the refresh time is shown in a success message.

## Risks / Trade-offs

- [The API answers 429 for a refresh by another user] → the message explains it;
  the button stays enabled so the person can try after the minute.
