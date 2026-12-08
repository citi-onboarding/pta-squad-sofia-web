## Purpose

Give sales managers a read-only summary of current credit-blocked orders on the
Web home page, with overall totals and a breakdown by seller.

## ADDED Requirements

### Requirement: Sales manager access to the blocked orders summary

The Web home page SHALL show the credit-blocked orders summary only for an
authenticated `SALES_MANAGER`. The Web SHALL request the summary through the
existing authenticated `GET /api/v1/orders/blocked-summary` operation only for
that role on the home page.

#### Scenario: Sales manager opens the home page

- **WHEN** a signed-in `SALES_MANAGER` opens the home page
- **THEN** the Web requests the summary with the current session and shows the
  summary section on the home page

#### Scenario: Another role opens the home page

- **WHEN** a signed-in `SELLER`, `FINANCE`, or `ADMIN` opens the home page
- **THEN** the summary is absent and the Web makes no request to the summary
  endpoint

### Requirement: Overall totals and read-only seller breakdown

With a valid, non-empty response, the Web SHALL prominently display the
overall order count, show the overall amount in Brazilian reais, and display the
seller names, order counts, and amounts in Brazilian reais in a table. It SHALL
align monetary values to the right and retain exactly the order of the entries
returned by the API, including entries with equal amounts. Each seller entry
SHALL be displayed on its own read-only row. Rows SHALL have no action, keyboard
focus, or link to details.

#### Scenario: Show the API totals and breakdown

- **WHEN** a summary has four orders totaling 6,130,000 cents, with two for
  Patrícia totaling 4,100,000 cents followed by two for Carlos totaling
  2,030,000 cents
- **THEN** the summary shows a prominent count of 4 and the overall amount
  `R$ 61.300,00`
- **AND** the table shows Patrícia with 2 and `R$ 41.000,00` followed by Carlos
  with 2 and `R$ 20.300,00`, with monetary values right-aligned
- **AND** the rows introduce no keyboard focus stop and clicking a row does
  not navigate or trigger an action

#### Scenario: Show separate entries for sellers with the same name

- **WHEN** the API returns repeated seller names, including entries with
  identical counts and amounts
- **THEN** each returned entry has its own row in the order received

### Requirement: Loading, empty, and failed summary states

The Web SHALL show skeleton placeholders while the initial summary request is
pending. For a valid empty response, it SHALL show "Nenhum pedido bloqueado por
crédito". If the request fails or its response violates the published contract,
the summary section SHALL show "Não foi possível carregar agora" and a "Tentar
de novo" button while the rest of the home page remains usable, subject to the
portal's existing session handling. The button SHALL start a new request and
display the result when the request succeeds.

#### Scenario: Load the summary for the first time

- **WHEN** the authorized request is pending and the screen has no summary yet
- **THEN** the summary shows skeleton placeholders

#### Scenario: Show an empty summary

- **WHEN** the API returns a valid summary with zero orders, zero total cents,
  and an empty seller array
- **THEN** the summary shows "Nenhum pedido bloqueado por crédito"

#### Scenario: Recover from service unavailability

- **WHEN** the summary request returns HTTP 503
- **THEN** the summary shows "Não foi possível carregar agora" and "Tentar de
  novo", and the rest of the home page remains usable
- **WHEN** the sales manager activates "Tentar de novo" and the API returns a
  valid summary
- **THEN** the summary displays the new result

#### Scenario: Handle a response outside the contract

- **WHEN** an HTTP 200 response has an invalid summary, such as fractional
  cents, a missing seller field, or `generatedAt` without a UTC `Z` suffix
- **THEN** the summary shows the local failure and retry state

### Requirement: Event-driven summary updates

The Web SHALL fetch the summary when the sales manager opens the home page and
when they return to its browser tab, even when a recent result is available.
The Web SHALL make no periodic summary request or periodic session renewal.

#### Scenario: Reopen the home page

- **WHEN** the sales manager leaves the home page and reopens it with a recent
  summary already available
- **THEN** the Web requests the summary again and shows the updated result

#### Scenario: Return to the home page tab

- **WHEN** the sales manager returns to the browser tab with the home page open
- **THEN** the Web requests the summary again and shows the updated result

#### Scenario: Leave the home page idle for 20 minutes

- **WHEN** the initial request has completed and the home page stays visible
  for 20 minutes without any interaction
- **THEN** the Web sends no further summary request and no session renewal
  request during that interval

### Requirement: Local paging for a large seller breakdown

The Web SHALL show pagination only when the response has more than 50 seller
entries. Each page SHALL display a contiguous group of up to 50 entries
in API order, and the sales manager SHALL be able to reach all entries using
the keyboard. The displayed overall count and amount SHALL be the API totals
on every page. Changing the seller page SHALL make no new network request.

#### Scenario: Show exactly 50 seller entries

- **WHEN** the API returns a summary with 50 seller entries
- **THEN** the summary displays all 50 entries together with no pagination
  controls

#### Scenario: Page through 51 sellers by keyboard

- **WHEN** the API returns 51 seller entries
- **THEN** the summary displays the first 50 in API order and offers
  pagination controls
- **WHEN** the sales manager uses the keyboard to advance and then return
- **THEN** the summary displays entry 51 on the second page and entries 1
  through 50 again on the first page
- **AND** the overall count and amount stay the same and neither page change
  sends a request

#### Scenario: Refresh a breakdown that now fits on one page

- **WHEN** the sales manager is viewing a later seller page and an updated
  summary has between 1 and 50 seller entries
- **THEN** all entries from the updated response are visible in one table
  with no pagination controls
