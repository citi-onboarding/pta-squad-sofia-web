## ADDED Requirements

### Requirement: Sales manager chooses the customer of a contract

On a `CONTRACT` result seen by the sales manager, the system SHALL offer "É este" for the customer the triage found and for each candidate, each once, with name and code, whatever portfolio it belongs to (PM decision B4, 2026-12-08). A choice SHALL be sent to the same choice route as any other, and afterwards the block SHALL show the chosen customer's name and code. A seller, and any document that is not a contract, SHALL keep the portfolio rule.

#### Scenario: Found customer of another portfolio

- **WHEN** the sales manager sees a contract whose found customer is outside the uploader's portfolio, and clicks its "É este"
- **THEN** the block sends that code to the choice route and shows the customer's name and code, with no "Encaminhe ao vendedor responsável"

#### Scenario: Candidate of another portfolio

- **WHEN** the sales manager sees a contract with a found customer and candidates, one outside the uploader's portfolio
- **THEN** each of them is listed once with name, code and "É este", and choosing the outside one sends its code

#### Scenario: An order keeps the portfolio rule

- **WHEN** the sales manager sees an order with a candidate outside the portfolio
- **THEN** that candidate shows only its name, without "É este"

#### Scenario: A seller keeps the portfolio rule

- **WHEN** a seller sees a contract whose found customer is outside the portfolio
- **THEN** the block says to forward it to the responsible seller and offers no "É este"
