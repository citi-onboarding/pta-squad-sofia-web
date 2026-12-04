## ADDED Requirements

### Requirement: Listing one's own orders

The portal SHALL offer "Meus pedidos" at `/pedidos` to `SELLER` and
`SALES_MANAGER`, with the header "Meus pedidos" and the "Atualizado em" badge
of the last ERP sync. It SHALL show, in the order the API returns them (latest
update first), the orders of the signed-in person: customer legal name and
code, creation date (day/month/year in Recife), total in reais aligned right,
status as a dot and a word, and ERP order number. A draft SHALL have
"Continuar", which goes to `/pedidos/<id>/editar` without opening the detail.
The portal SHALL show exactly the orders the API returns for the signed-in
person and SHALL never show orders kept from a previous session. When the API
returns no order, with or without filters, it SHALL show "Você ainda não fez
pedidos" with "Buscar cliente", which goes to `/clientes` (task owner,
2026-12-04).

#### Scenario: Lista

- **WHEN** Patrícia opens `/pedidos` and the API returns her orders to Construtora Maracatu (sent to the ERP as 70412) and to Comercial Surubim (a draft)
- **THEN** each row shows the customer, the creation date, the total, the status with its badge ("Enviado ao ERP", "Rascunho"), and the ERP order number (70412, or nothing for the draft), in the order the API returned them, with the "Atualizado em" badge in the header

#### Scenario: Continuar

- **WHEN** Patrícia activates "Continuar" on her draft
- **THEN** the portal goes to `/pedidos/<id>/editar` and the detail panel does not open

#### Scenario: Só os meus

The owner filter is the API's; in the portal, the risk is showing orders kept
from the previous session (task owner, 2026-12-04).

- **WHEN** Patrícia saw her orders, signs out, and Fernanda signs in and opens `/pedidos`
- **THEN** only Fernanda's orders appear, and none of Patrícia's appears at any moment

#### Scenario: Vazio

- **WHEN** the API returns no order, with no filter or with a filter set
- **THEN** "Você ainda não fez pedidos" appears with "Buscar cliente", which goes to `/clientes`

#### Scenario: Erro na lista

- **WHEN** the list request fails
- **THEN** a notice says the orders could not be loaded, and "Tentar de novo" asks again

#### Scenario: Financeiro

- **WHEN** a `FINANCE` user opens `/pedidos`
- **THEN** the portal shows that the screen is not available for their role, and "Meus pedidos" is not in their menu

### Requirement: Filtering and paging one's own orders

The list SHALL filter by customer (part of the code or legal name, sent to the
API after a 300 ms pause once it has at least 2 characters, as the customer
search) and by one status among the 11, and SHALL page 20 at a time with
"Anterior" and "Próxima" and the current page out of the total. The filters and
the page SHALL be in the address as `cliente`, `status`, and `pagina`, SHALL
survive a reload, and SHALL be kept when the detail opens and closes. Changing a
filter SHALL go back to page 1. The list SHALL never show orders answered for
other filters or another page. One status is chosen at a time (task owner,
2026-12-04).

#### Scenario: Filtros

- **WHEN** Patrícia chooses the status "Rascunho"
- **THEN** the address has `status=DRAFT`, the list asks the API with that status and shows only what it returned for that status, never the rows of the previous filter

#### Scenario: Cliente

- **WHEN** Patrícia types "maraca" in the customer filter
- **THEN** after the pause the address has `cliente=maraca`, the API is asked with `customer=maraca`, and one letter alone filters nothing

#### Scenario: Paginação

- **WHEN** the API reports 25 orders and Patrícia goes to the next page
- **THEN** the address has `pagina=2`, the API is asked for page 2, and the screen says page 2 of 2 with "Próxima" unavailable

#### Scenario: Filtros no endereço

- **WHEN** Patrícia reloads `/pedidos?status=DRAFT&cliente=maraca&pagina=2`
- **THEN** the filters show "Rascunho" and "maraca", and the API is asked for that status, customer, and page

### Requirement: Order detail panel

Activating a row (click or Enter) SHALL open the order's detail in a side panel
at `/pedidos/<id>`, over the list, keeping the filters in the address. The
panel SHALL show the customer, the status, the ERP order number, the portal
total and, when the ERP has a total, "O ERP registrou <ERP total>, <difference>
a mais que o portal" (or "a menos", or "o mesmo total do portal" when equal;
task owner, 2026-12-04);
the items with code, description, unit, quantity, unit price, and subtotal; the
status history, oldest first, each with day/month and time in Recife, who made
it ("sistema" when the system did), the change, and the reason when there is
one; and the receivables the ERP issued for the order with number, installment,
amount, due date, and status, or a line saying there are none yet. The panel
SHALL keep the focus inside while open and SHALL close on its close button, on
Escape, or by going back to `/pedidos`, returning to the list with the same
filters. Opening `/pedidos/<id>` directly, or reloading it, SHALL show the list
with the panel open. When the API answers that the order does not exist for
this person, the panel SHALL show "Pedido não encontrado".

#### Scenario: Detalhe

- **WHEN** Patrícia activates the row of order 70412 with the mouse or with Enter
- **THEN** the address becomes `/pedidos/<id>` with the same filters, and the panel shows the items, the history ("Patrícia" and "sistema" entries with the date and time in Recife and the reason), the receivables 905501 and 905502, and "O ERP registrou R$ 18.210,00, R$ 10,00 a mais que o portal"

#### Scenario: Fecha no Esc

- **WHEN** the panel is open and Patrícia presses Escape, or its close button
- **THEN** the panel closes and the address goes back to `/pedidos` with the same filters

#### Scenario: Foco preso

- **WHEN** the panel is open and Patrícia presses Tab repeatedly
- **THEN** the focus stays inside the panel

#### Scenario: Endereço

- **WHEN** Patrícia reloads `/pedidos/<id>`
- **THEN** the list appears with the panel of that order open

#### Scenario: Sem total do ERP

- **WHEN** the order is a draft
- **THEN** the panel shows no ERP total and no difference, and says no receivable was issued yet

#### Scenario: Erro no detalhe

- **WHEN** the detail request fails for another reason than a missing order
- **THEN** the panel says the order could not be opened, and "Tentar de novo" asks again

#### Scenario: Pedido não encontrado

- **WHEN** Carlos opens `/pedidos/<id of Patrícia's order>`
- **THEN** the panel shows "Pedido não encontrado" and nothing of the order

### Requirement: Layout and accessibility of my orders

At 390 px the list and the panel SHALL have no horizontal scroll, and the
screen with the panel open or closed SHALL have no accessibility violation found
by axe (WCAG 2.1 A and AA).

#### Scenario: Celular

- **WHEN** Patrícia uses the list and opens the panel at 390 px
- **THEN** neither the page nor the panel scrolls sideways

#### Scenario: Acessibilidade

- **WHEN** axe checks the list and the open panel
- **THEN** it finds no violation
