## Context

See the [proposal](proposal.md) and [blocked-orders specification](specs/blocked-orders/spec.md).
The home page already has the authenticated user and the injected `ApiClient`.
The S2-01 `DataTable` accepts a caller-supplied row key, caps the rendered rows at
50, and offers a search hint when it receives more. The
[API response](https://github.com/citi-onboarding/pta-squad-sofia-api/blob/f652ec60d48b02e88c629347ea8763e7555ab79f/src/modules/orders/blocked-summary.schemas.ts)
has no seller identifier and no row limit.

## Goals / Non-Goals

**Goals**

- Keep the summary request, query options, and presentation in the new feature
  and compose the role-specific card in the existing home route.
- Use the S2-01 components and the existing authenticated transport and
  query cache.

**Non-Goals**

- A new route, transport, query client, shared table mode, or dependency.
- Changes to the API contract, authentication, or session renewal policy.

## Decisions

### Compose the request and role-specific card at the home boundary

Use the session role in `src/app/routes/role-home-page.tsx` to mount the query
and card only for `SALES_MANAGER`. Hiding the rendered markup after starting
the query would still send a request for other roles. Keep the current API
status and the rest of the home page alongside the card.

Put the relative `GET` call and its Zod response schema in
`src/features/blocked-orders/api/get-blocked-summary.ts`. Mirror the published
shape, including the required UTC timestamp and integer cent values. Use the
injected `ApiClient` and pass the query's cancellation signal through to it.
Validate `generatedAt` as part of the response. The card displays the order
aggregates and the seller breakdown.

### Use the existing query client for refresh and retry

In `src/features/blocked-orders/queries/blocked-summary-query.ts`, follow
`last-sync-query.ts` with query options that accept an `ApiClient`, a stable
feature key, and `refetchOnWindowFocus: "always"`. Set
`refetchOnMount: "always"` for this feature because the home page needs to fetch
on entry even with a recent result in the cache. Use `networkMode: "always"`
so a failed offline attempt reaches the card. Disable automatic retries so
the retry button can explicitly repeat the request. Use the existing query
client's connection-restoration and session handling policies.

A polling interval or a feature-specific listener would duplicate update or
session behavior already handled by the portal. The summary has no scheduled
reads. If making an allowed request needs a renewed session, the portal
client handles it on demand as described in
[ADR-0008](../../../docs/adr/0008-portal-session.md).

### Present the summary with S2-01 components

Use `src/features/blocked-orders/components/blocked-orders-card.tsx` for the
view. Use `Section` for the summary heading, `ColorField` for the prominent
order count, and `DataTable` for the seller breakdown. Use `formatCents` for
the overall and seller amounts and right-align the monetary values. Keep the
table read-only by omitting the row-click callback and rendering plain cells.
Reuse `Skeleton` and the table's loading rows during the initial load,
`EmptyState` for the zero result, and a local `Alert` and `Button` for failures
and manual retries. The UI uses the specified Portuguese error text for HTTP
and invalid-response failures.

### Use local pages of 50 sellers

The S2-10 task card leaves the behavior above 50 seller entries open. The task
owner approved client-side pagination in the Web planning review on
2026-12-07. Slice the response into contiguous pages of up to 50 rows before
passing the visible page to `DataTable`. Show the previous and next controls
and the current page only above 50 entries. Use accessible controls that work
by keyboard at both boundaries. Keep the selected page in local UI state
and keep it within the available range when the response changes.

Pass only the current slice to `DataTable`. It stays within the S2-01
row limit, so its search hint never appears in the card. Page changes operate
on the already-fetched array, preserve its order, and leave the query and the
overall response totals alone.

Truncation would hide sellers. Server pagination would change the contract and
require a request per page. Raising the shared table limit would affect its
other consumers. Local paging keeps the full response in memory and limits
the number of rows rendered at once.

### Key seller rows by their original response position

The task owner approved using the original response position as the internal
render key. Use the position in the complete response array across pages.
The name and even the combination of name, count, and amount can repeat.
Using either as a key would risk collisions or duplicate rows being lost.
The position is unique within the response. Rows carry no individual UI state
or action that requires identity across responses.

## Risks / Trade-offs

- A refreshed summary may have fewer pages. Keep the visible page valid so
  reaching the previous last page cannot leave a non-empty result hidden.
- The Playwright order simulator currently matches general order paths.
  Let the literal summary path reach the dedicated handler in the shared
  simulator so existing order flows and the new summary can run together.

## Migration Plan

Deploy the Web change in an environment that exposes the endpoint from API
commit `f652ec6` or a revision with the same contract. A Web rollback removes
the home integration. No data migration or separate ADR is needed for the
local, reversible paging and presentation decisions.
