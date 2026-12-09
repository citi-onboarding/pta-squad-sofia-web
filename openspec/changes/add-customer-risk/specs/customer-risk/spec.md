## ADDED Requirements

### Requirement: Customers at risk screen

The portal SHALL show, at `/clientes-em-risco`, for `SELLER` and `SALES_MANAGER`,
the customers of the latest weekly run in `HIGH` or `MEDIUM`, each with the name,
code, seller, segment, band, main reason, last purchase, revenue of the last 12
months, and the last contact, and a link to the customer profile. The screen SHALL
show when the run was calculated and how many customers are listed.

#### Scenario: List

- **WHEN** a manager opens the screen
- **THEN** each customer shows its band, main reason, last purchase, and 12-month revenue in reais

#### Scenario: Not calculated yet

- **WHEN** the API answers without a calculated run
- **THEN** the screen says the risk was not calculated yet

#### Scenario: Failure

- **WHEN** the API fails
- **THEN** the screen shows an error with "Tentar de novo"

#### Scenario: Other roles

- **WHEN** a finance or admin user opens the address
- **THEN** the screen is not shown and the menu does not offer it

### Requirement: Filters

The manager SHALL filter by seller; both roles SHALL filter by segment and by
"only who needs contact". The filters SHALL be kept in the address.

#### Scenario: Segment

- **WHEN** a segment is chosen
- **THEN** only customers of that segment are listed and the address keeps it

#### Scenario: No result

- **WHEN** no customer matches the filters
- **THEN** the screen says no customer matches the filters

### Requirement: Contact and the 5 business days

A customer that needs contact SHALL be highlighted. The manager SHALL record a
contact from the card; the list SHALL then show the last contact with the date and
who made it.

#### Scenario: Highlight

- **WHEN** the API marks a customer as needing contact
- **THEN** its card says it is in high risk without contact for more than 5 business days

#### Scenario: Record contact

- **WHEN** the manager records a contact
- **THEN** the portal sends the contact once and shows the last contact from the new list

#### Scenario: Seller

- **WHEN** a seller opens the screen
- **THEN** no card offers to record a contact

### Requirement: Risk in the customer profile

The customer profile SHALL show the band and the reasons when the API sends a risk.

#### Scenario: Band in the profile

- **WHEN** the profile of a customer in `MEDIUM` opens
- **THEN** it shows the band and each reason

#### Scenario: No risk

- **WHEN** the API sends no risk
- **THEN** the profile shows no risk block
