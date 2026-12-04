## Purpose

Lets sellers and sales managers build an order draft on the web for an active
customer, with ERP products at their list price, seeing the total against the
available credit while they build it.

## ADDED Requirements

### Requirement: Starting a draft

`/pedidos/novo?cliente=<code>` SHALL create one draft for that customer, even
when the page renders its effects twice, and SHALL replace the address with
`/pedidos/<id>/editar`, leaving no `/pedidos/novo` entry in the browser
history. When the API refuses, the page SHALL show the message for its code and
the customer choice. `/pedidos/novo` without a customer SHALL create nothing
and SHALL ask "Para qual cliente?" with the customer search; choosing a
customer SHALL replace the address with `/pedidos/novo?cliente=<code>`.

#### Scenario: New order

- **WHEN** a seller opens `/pedidos/novo?cliente=C0001`
- **THEN** one draft is created and the address becomes `/pedidos/<id>/editar`

#### Scenario: Reload does not create another draft

- **WHEN** the person reloads after reaching `/pedidos/<id>/editar`
- **THEN** no other draft is created, and going back does not return to `/pedidos/novo?cliente=C0001`

#### Scenario: Created once when effects run twice

- **WHEN** the page renders under React StrictMode, which runs effects twice
- **THEN** exactly one creation request is sent

#### Scenario: No customer

- **WHEN** a seller opens `/pedidos/novo` from "Novo pedido" in the menu
- **THEN** no draft is created, the page title is "Para qual cliente?" under "Novo pedido", and the customer search is there

#### Scenario: Choosing the customer

- **WHEN** the person chooses Construtora Maracatu in "Para qual cliente?"
- **THEN** the address is replaced with `/pedidos/novo?cliente=C0001` and the draft is created

#### Scenario: Customer not found

- **WHEN** the API answers `404` with code `customer_not_found`
- **THEN** the page shows "Cliente não encontrado" and the customer choice

#### Scenario: Customer not active

- **WHEN** the API answers `422` with code `customer_not_active`
- **THEN** the page shows "Cliente não está ativo" and the customer choice

### Requirement: Opening a draft

`/pedidos/:id/editar` SHALL show the customer (legal name and code), the items,
the total, and the available credit returned by the API. An unknown order, or
one created by another person, SHALL show "Pedido não encontrado". Everything
SHALL be saved by the API at each change, so leaving and coming back shows the
draft as it was.

#### Scenario: Coming back

- **WHEN** a draft has 3 items and the person leaves and opens `/pedidos/<id>/editar` again
- **THEN** the 3 items are there

#### Scenario: Another person's order

- **WHEN** Carlos opens the address of Patrícia's draft and the API answers `404` with code `order_not_found`
- **THEN** the page shows "Pedido não encontrado"

#### Scenario: Load failure

- **WHEN** the order cannot be read for another reason
- **THEN** the page shows "Não foi possível abrir o pedido agora. Tente de novo." with "Tentar de novo"

### Requirement: Product search

The product search SHALL request products only when the text has at least 2
characters, 300 ms after the last change, with one request per pause. Each
suggestion SHALL show the code, description, sale unit, and price. People SHALL
move through the suggestions with the arrow keys, choose one with Enter, and
close the list with Escape or Tab. The "Atualizado em" badge SHALL appear next
to the search.

#### Scenario: Suggestions

- **WHEN** a person types `cabo` and stops typing for 300 ms
- **THEN** suggestions show the code, description, unit, and price, such as "P0012", "Cabo flexível 2,5 mm²", "rolo 100 m", and "R$ 289,90"

#### Scenario: Keyboard

- **WHEN** the person presses the down arrow and Enter on a suggestion
- **THEN** that product is chosen for inclusion

#### Scenario: Fewer than 2 characters

- **WHEN** a person types one character and waits 300 ms
- **THEN** no request is made

#### Scenario: Sync badge

- **WHEN** the product search is shown
- **THEN** the "Atualizado em" badge appears next to it

### Requirement: Items

The person SHALL add a chosen product with a quantity, change a line's
quantity, and remove a line. The quantity SHALL be an integer from 1 to 9999,
checked on screen before any request. Each line SHALL show the sale unit of
the catalog next to the quantity, without conversion, the unit price, and the
subtotal returned by the API. The web SHALL NOT send a price. Every change
SHALL send the order's current version and show the order the API returns.
A failure message SHALL stay in view while the person scrolls the page, also
after the order reloads, until the next change to the order or until the
person closes it with "Fechar".

#### Scenario: Subtotal

- **WHEN** P0012 at R$ 289,90 is added with 20
- **THEN** its line shows "R$ 5.798,00"

#### Scenario: Unit

- **WHEN** P0012, sold in "rolo 100 m", is in the order
- **THEN** "rolo 100 m" appears next to its quantity

#### Scenario: Quantity not allowed

- **WHEN** the person enters 0, 10000, or 0,5
- **THEN** the screen shows "Informe um número inteiro de 1 a 9999" and sends nothing

#### Scenario: Repeated product

- **WHEN** P0012 has 20 and the person adds P0012 with 5
- **THEN** the line shows 25 and there is no new line

#### Scenario: Line above 9999

- **WHEN** the API answers `422` with code `quantity_limit`
- **THEN** the screen shows "A quantidade deste item passaria de 9999"

#### Scenario: 51st item

- **WHEN** the order has 50 items and the API answers `422` with code `items_limit`
- **THEN** the screen shows "O pedido pode ter no máximo 50 itens"

#### Scenario: Product unavailable

- **WHEN** the API answers `422` with code `product_unavailable`
- **THEN** the screen shows "Produto indisponível"

#### Scenario: Change and remove

- **WHEN** the person changes a line's quantity and then removes another line
- **THEN** each request sends the current version, and the screen shows the items and total the API returns

#### Scenario: Item no longer in the order

- **WHEN** the API answers `404` with code `item_not_found`
- **THEN** the screen shows "Este item não está mais no pedido" and reloads the order

#### Scenario: Conflict

- **WHEN** the API answers `409` with code `version_conflict`
- **THEN** the screen shows "O pedido mudou em outra aba" and reloads the order

#### Scenario: Conflict seen from the items

- **WHEN** the page is scrolled down to the items and a change gets `409` with code `version_conflict`
- **THEN** "O pedido mudou em outra aba" is in view, on a phone and on a wide screen, and stays in view after the order reloads

#### Scenario: Closing the message

- **WHEN** a failure message is shown and the person chooses "Fechar", or makes the next change
- **THEN** the message goes away

#### Scenario: Unknown failure

- **WHEN** a change fails for another reason
- **THEN** the screen shows "Não foi possível salvar agora. Tente de novo em instantes."

#### Scenario: No price sent

- **WHEN** the person adds or changes an item
- **THEN** the request body has no price field

### Requirement: Total and available credit

The total SHALL be in the color field and the available credit next to it,
both as returned by the API, and both SHALL stay on screen while the person
scrolls: in a sticky side column on wide screens, and in a compact fixed strip
with "Total" and "Disponível" on small screens, above the phone tab bar and
without covering content. When the order has at least one item and the total
is greater than the available credit, the page SHALL show the attention notice
"O total passa o limite disponível em <excess>. Você ainda pode enviar: o
pedido vai ser barrado e poderá ir ao financeiro.", where the excess is the
total minus the available credit, even when the available credit is negative.
The notice SHALL NOT disable or block anything.

#### Scenario: Above the limit

- **WHEN** the total is R$ 23.500,00 and the available credit is R$ 22.000,00
- **THEN** the notice says "O total passa o limite disponível em R$ 1.500,00. Você ainda pode enviar: o pedido vai ser barrado e poderá ir ao financeiro." and no button is disabled

#### Scenario: Within the limit

- **WHEN** the total is not greater than the available credit
- **THEN** no notice appears

#### Scenario: Empty draft with a negative available credit

- **WHEN** the draft has no item and the available credit is negative
- **THEN** no notice appears

#### Scenario: Negative available credit with items

- **WHEN** the draft has items totalling R$ 1.000,00 and the available credit is −R$ 500,00
- **THEN** the notice gives an excess of "R$ 1.500,00"

#### Scenario: Always visible on a phone

- **WHEN** the edit page is shown at 390 px and the person scrolls
- **THEN** a strip with "Total" and "Disponível" stays visible above the tab bar, covers no content, and the page has no horizontal scroll

#### Scenario: Always visible on a wide screen

- **WHEN** the edit page is shown on a wide screen and the person scrolls the items
- **THEN** the summary column with the total and the available credit stays visible

### Requirement: Cancelling a draft

The person SHALL cancel a draft with a reason. An empty reason SHALL show
"Informe o motivo do cancelamento" and send nothing. After the API cancels it,
the screen SHALL go to the customer's profile, `/clientes/<code>`, with the
toast "Rascunho cancelado.".

#### Scenario: Cancel with a reason

- **WHEN** the person cancels the draft with the reason "Cliente desistiu"
- **THEN** the API receives the reason, and the screen goes to `/clientes/C0001` with "Rascunho cancelado."

#### Scenario: Cancel without a reason

- **WHEN** the person confirms the cancellation with an empty reason
- **THEN** the screen shows "Informe o motivo do cancelamento" and sends nothing

### Requirement: Order that is not a draft

An order whose status is not `DRAFT` SHALL open read-only, with the notice "Só o
rascunho pode ser editado", without the product search, quantity fields,
remove buttons, or cancellation. When a change gets `409` with code
`not_draft`, the screen SHALL show the same message and reload the order.

#### Scenario: Read-only order

- **WHEN** the API returns the order with status `CREDIT_BLOCKED`
- **THEN** the page shows its items and total, the notice "Só o rascunho pode ser editado", and no editing control or cancellation

#### Scenario: Status changed while editing

- **WHEN** a change gets `409` with code `not_draft`
- **THEN** the screen shows "Só o rascunho pode ser editado" and reloads the order

### Requirement: Send area and screen rules

The edit page SHALL contain `<section aria-label="Envio do pedido">`, empty
until S2-07 fills it. The page SHALL have no orange button. `/pedidos/novo` and
`/pedidos/:id/editar` SHALL open for `SELLER` and `SALES_MANAGER` only, with
"Novo pedido" in their menu; other roles SHALL get the no-access page.

#### Scenario: Send area

- **WHEN** the edit page is shown
- **THEN** the area "Envio do pedido" exists on the page

#### Scenario: No orange button

- **WHEN** the edit page is shown
- **THEN** no button uses the primary (orange) variant

#### Scenario: Finance

- **WHEN** a finance user opens `/pedidos/novo` or `/pedidos/<id>/editar`
- **THEN** the no-access page appears, and the menu has no "Novo pedido"

### Requirement: End to end, phone, and accessibility

The flow SHALL work end to end against the simulated API, at 390 px without
horizontal scroll, with no automatically detectable accessibility violation,
and with the keyboard only for the search, the quantity, and the removal.

#### Scenario: 10 items

- **WHEN** the end-to-end script builds an order with 10 products
- **THEN** the order is ready with 10 lines and the total; the manual timed script, recorded in the pull request, takes under 3 minutes

#### Scenario: Phone

- **WHEN** the new order flow and the edit page are shown at 390 px
- **THEN** the page has no horizontal scroll, every table fits its area, and "Remover" stays on one line in each item

#### Scenario: Accessibility

- **WHEN** axe checks the customer choice and the edit page
- **THEN** it finds no violation, and the search, the quantity, and the removal work with the keyboard only
