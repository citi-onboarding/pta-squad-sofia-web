## Why

Sales managers need to see how many orders are currently blocked by credit and
how much those orders represent across sellers. S2-10 brings the summary from the
[published API contract](https://github.com/citi-onboarding/pta-squad-sofia-api/commit/f652ec60d48b02e88c629347ea8763e7555ab79f)
to the Web home page.

## What Changes

- Show the credit-blocked orders summary on the home page for `SALES_MANAGER`,
  with a prominent order count, the total in Brazilian reais, and a read-only
  seller breakdown in API order.
- Fetch on home entry and tab return. Show loading placeholders, the empty
  state, or a local failure message with a manual retry as appropriate.
- Apply the task owner's approved [local pagination decision](design.md#use-local-pages-of-50-sellers)
  when the response has more than 50 seller entries. Keep the API totals visible
  on every page.
- Keep the US-010 order listing, the mobile application, additional US-013
  functionality, seller search and sorting, and changes to session behavior,
  the shared table, or the API outside this change.

## Capabilities

### New Capabilities

- `blocked-orders` gives sales managers a read-only credit-blocked order
  summary on the Web home page.

### Modified Capabilities

None.

## Impact

- **Business.** Sales managers can see the overall count and value and review
  every seller entry from the home page.
- **Security.** Only the sales manager's home starts the summary request. The
  API remains responsible for authorizing the existing authenticated request.
- **API contract.** Consume `GET /api/v1/orders/blocked-summary` as published,
  with its aggregate fields, ordered seller array, and UTC generation time.
- **Web.** Add `src/features/blocked-orders/` and integrate it in
  `src/app/routes/role-home-page.tsx`. Cover the flow with automated tests,
  including Playwright and axe.
