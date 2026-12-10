## ADDED Requirements

### Requirement: Order proposal review

The system SHALL show, under the triage result of an order whose customer is known, the proposed order: the customer, the document's observations as read only, the proposal alerts, each line with the excerpt "No documento: …", the product, quantity, unit and ERP price, the review reason, the count of lines to review, and the total. Text from the API SHALL be rendered as text.

#### Scenario: Proposta pronta

- **WHEN** the proposal is ready with two lines, one of them not closing a 100 m roll
- **THEN** the block shows both excerpts, the product and the ERP price of each line, "não fecha rolo de 100 m" on the second, "1 para revisar", and the total

#### Scenario: Ainda lendo

- **WHEN** the proposal is still being read
- **THEN** the block shows "Lendo os itens do pedido…" and shows the lines once the proposal is ready

#### Scenario: Leitura demorada

- **WHEN** the proposal is still being read 2 minutes after the block opened or after the last "Tentar de novo"
- **THEN** the block stops asking, shows "A leitura está demorando. Tente de novo." with "Tentar de novo", which asks the API to read the order again and waits 2 more minutes

#### Scenario: Leitura falhou

- **WHEN** the proposal failed, or does not exist yet
- **THEN** the block shows "Não foi possível ler os itens do pedido." with "Tentar de novo", which asks the API to read the order again

#### Scenario: Preço diferente

- **WHEN** a line has the price alert
- **THEN** the line shows "O preço do PDF é diferente do ERP; o pedido usa o preço do ERP" and only the ERP price

### Requirement: Order proposal decisions

The system SHALL let the person check a sum of repeated lines, remove any line, and give a product and a quantity to a line for review, and SHALL keep "Criar rascunho e abrir o pedido" locked while a line is to review, no line is left, or the customer cannot buy.

#### Scenario: Total depois de uma decisão

- **WHEN** the person removes a line or chooses another product for a line
- **THEN** the block no longer shows the total read and shows "O total é calculado com o preço do ERP ao criar o rascunho."

#### Scenario: Produto escolhido

- **WHEN** the person chooses another product and quantity for a line for review
- **THEN** the line shows only the chosen product code and quantity, without the product and price read before

#### Scenario: Linha para revisar

- **WHEN** a line is for review
- **THEN** the button stays locked until the person removes the line or chooses its product and quantity

#### Scenario: Soma conferida

- **WHEN** a line is a sum of repeated lines and the person clicks "Conferir"
- **THEN** the line counts as checked and the confirmation sends its product and quantity

#### Scenario: Nenhuma linha mantida

- **WHEN** the person removes every line
- **THEN** "Criar rascunho e abrir o pedido" is locked

#### Scenario: Cliente bloqueado

- **WHEN** the proposal has the alert of a customer not active
- **THEN** the block shows the alert and the button stays locked

#### Scenario: Cliente de outra carteira

- **WHEN** the proposal's customer is outside the seller's portfolio
- **THEN** the block shows only the customer's name in the notice "Cliente de outra carteira", and the button stays locked

### Requirement: Order draft from the proposal

The system SHALL send one decision per line, once, create the draft and open it, and SHALL show "Rascunho criado" with the link to a proposal already confirmed. A refusal SHALL show the Portuguese text of the error code.

#### Scenario: Criar rascunho

- **WHEN** every line is checked and the person clicks "Criar rascunho e abrir o pedido" twice
- **THEN** one confirmation with one decision per line is sent and the new order opens

#### Scenario: Já confirmado

- **WHEN** the proposal is already confirmed
- **THEN** the block shows "Rascunho criado" and a link to the order

#### Scenario: Confirmado sem número

- **WHEN** the proposal is confirmed but the answer has no order
- **THEN** the block shows "Rascunho criado" without the link and without the button

#### Scenario: Recusado

- **WHEN** the confirmation is refused with `customer_not_active`
- **THEN** the block shows "O cliente está bloqueado ou inativo e não pode comprar." and keeps the lines
