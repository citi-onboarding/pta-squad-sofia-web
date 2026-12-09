## ADDED Requirements

### Requirement: Triage result block

The system SHALL start the triage of a read document once, show "Analisando o documento…" while it runs, and then show the document type, the reason, the customer or the options, and the agent steps in order.

#### Scenario: Resultado

- **WHEN** the triage answers with a type, a reason, a customer, and three steps
- **THEN** the block shows the type, the reason, the customer name and code, and the steps as an ordered list in the order received

#### Scenario: Starts once

- **WHEN** the block renders more than once for the same document
- **THEN** only one triage request is sent

### Requirement: Customer choice

The system SHALL show "É este" for each option the person may choose and, after a choice, show the chosen customer.

#### Scenario: Opções

- **WHEN** the triage answers with two options and no customer, and the person clicks "É este" on the second
- **THEN** the block sends that code to the choice route and shows the chosen customer

#### Scenario: Option of another portfolio

- **WHEN** one of the options is a customer outside the seller's portfolio
- **THEN** the block shows only that customer's name, without its code and without "É este"

#### Scenario: No customer found

- **WHEN** the triage answers with no customer and no options
- **THEN** the block shows "Nenhum cliente encontrado no documento."

#### Scenario: Choice not saved

- **WHEN** the choice route fails
- **THEN** the block shows the Portuguese text of the error code, or "Não foi possível salvar a escolha. Tente de novo." for an unknown code, and keeps the options

### Requirement: Customer of another portfolio

The system SHALL tell a seller when the document belongs to a customer outside the seller's portfolio.

#### Scenario: Outra carteira

- **WHEN** the triage answers that the customer X is outside the portfolio
- **THEN** the block shows "Este documento é de X, que não está na sua carteira. Encaminhe ao vendedor responsável." and no "É este" for that customer

### Requirement: Type and steps

The system SHALL name the document type in Portuguese and mark a step the API refused.

#### Scenario: Type labels

- **WHEN** the type is `ORDER`, `CONTRACT`, or `OTHER`
- **THEN** the block shows "Pedido", "Contrato", or "Outro documento"

#### Scenario: Refused step

- **WHEN** a step comes with `refused` true
- **THEN** the step shows its summary followed by "(recusado)"

### Requirement: Observations and plain text

The system SHALL show instructions found in the document as observations marked "escrito no documento · não foi seguido", and SHALL render every text from the API as plain text.

#### Scenario: Observação

- **WHEN** the triage answers with an observation
- **THEN** the block shows its text with "escrito no documento · não foi seguido"

#### Scenario: Texto puro

- **WHEN** the reason is `<img src=x onerror=alert(1)>`
- **THEN** the block shows those characters as text and adds no image to the page

### Requirement: Failures

The system SHALL show the Portuguese text of the error code of a failed triage, never the API's English detail, and offer "Tentar de novo" when a new attempt can work.

#### Scenario: Erro e limite

- **WHEN** the triage fails with `triage_invalid_output`, `triage_limit_reached`, `triage_timeout`, or `triage_unavailable`
- **THEN** the block shows the Portuguese text of the code and "Tentar de novo", and clicking it starts the triage again

#### Scenario: Triage still running

- **WHEN** the triage answers `triage_in_progress`, because the page stopped waiting before the API or another tab started it
- **THEN** the block says the triage is still running and offers "Tentar de novo", and once the run ends a new attempt shows the saved result

#### Scenario: Failure without a new attempt

- **WHEN** the triage fails with `document_not_found`, `triage_not_found`, or `triage_retry_limit` (the daily limit of failed runs)
- **THEN** the block shows the Portuguese text of the code without "Tentar de novo"

#### Scenario: Unexpected failure

- **WHEN** the triage fails in any other way
- **THEN** the block shows "Não foi possível fazer a triagem agora. Tente de novo." with "Tentar de novo"

#### Scenario: Unreadable document

- **WHEN** the triage fails with `document_unreadable`
- **THEN** the block shows "Não foi possível ler este arquivo. Envie o documento de novo." without "Tentar de novo"

### Requirement: Accessibility

The system SHALL keep the triage block free of accessibility violations on the page that shows it.

#### Scenario: Acessibilidade

- **WHEN** the `/triagem` page shows the result, the options, and a failure
- **THEN** axe reports no violations
