## Why

Sellers only notice that a customer stopped buying after 60 days. S3-07 gives
each active customer a weekly churn band in the API, with an early warning
before the 60-day rule. This change shows that list to sellers and managers,
lets sellers and managers record the contact, and shows the band in the customer
profile.

## What Changes

- New screen "Clientes em risco" at `/clientes-em-risco` for `SELLER` and
  `SALES_MANAGER`, in the sidebar before "Triagem" and, on the phone, in the account menu: the tab bar keeps four tabs. It lists the customers in
  `HIGH` or `MEDIUM` of the latest weekly run, with the main reason, the last
  purchase, the revenue of the last 12 months, and the last contact.
- Filters by seller (manager only), segment, and "only who needs contact",
  kept in the address.
- Customers in `HIGH` for more than 5 business days without contact are
  highlighted (RN-28). The seller or the manager records a contact from the card.
- The customer profile shows the band and the reasons when the customer is
  in `HIGH` or `MEDIUM`.
- The dashboard card with the count stays with S3-04; the mobile app with S3-01.

## Capabilities

### New Capabilities

- `customer-risk` shows the customers at risk and records contacts.

### Modified Capabilities

None. The band in the customer profile is specified in `customer-risk`.

## Impact

- **API contract.** Consume `GET /api/v1/risk/customers`,
  `POST /api/v1/risk/customers/{code}/contacts`, and the `risk` field of
  `GET /api/v1/customers/{code}` from the API change `add-customer-risk`.
- **Security.** The API applies the portfolio rule and the roles; the portal
  only hides what a role cannot use.
- **Web.** New feature `src/features/customer-risk/`, a route page, the route
  map, and the risk block in the customer profile. Covered by Vitest, and by
  Playwright with axe against the simulated API.
