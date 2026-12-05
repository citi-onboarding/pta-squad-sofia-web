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
2026-12-04). Below 1024 px the list SHALL keep only the customer, total, and
status columns: the customer column SHALL show the legal name, breaking only
between words, and inside a word only when that word alone does not fit, never
breaking a word that fits, with the code, the creation date, and the ERP order number under
it, and, for a draft, "Continuar" on a line of its own, its word whole on one
line. From 1024 px the list SHALL show every column, as above (task owner,
2026-12-05).

#### Scenario: Lista

- **WHEN** Patrícia opens `/pedidos` and the API returns her orders to Construtora Maracatu (sent to the ERP as 70412) and to Comercial Surubim (a draft)
- **THEN** each row shows the customer, the creation date, the total, the status with its badge ("Enviado ao ERP", "Rascunho"), and the ERP order number (70412, or nothing for the draft), in the order the API returned them, with the "Atualizado em" badge in the header

#### Scenario: Continuar

- **WHEN** Patrícia activates "Continuar" on her draft
- **THEN** the portal goes to `/pedidos/<id>/editar` and the detail panel does not open

#### Scenario: Lista no celular

- **WHEN** Patrícia opens `/pedidos` below 1024 px
- **THEN** the list shows the columns Cliente, Total, and Status; the customer column shows "Supermercado Boa Vista Ltda" broken only between words, the code, the date, and the ERP number under it, and "Continuar" whole on a line of its own for the draft; and from 1024 px the columns Data, Nº do ERP, and Ações are back

#### Scenario: Nome com palavra longa

- **WHEN** Patrícia opens `/pedidos` at 360 px and one of her orders, of R$ 150.000,00, is to "Eletrometalúrgica Nordestina Ltda"
- **THEN** nothing scrolls sideways, "Eletrometalúrgica" may break inside because it does not fit alone, and "Nordestina" and "Ltda" stay whole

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
SHALL cover the whole screen, the portal's top bar and tab bar included, SHALL
take the focus when it opens and keep it inside while open, and SHALL close on
its close button, on Escape, on a click outside it where the screen leaves room
around it, or by going back to `/pedidos`, returning to the list with the same filters and the focus where it
was. Once closed, no part of the page SHALL stay hidden from assistive
technology or blocked, and no focused element SHALL ever be inside a part
hidden from assistive technology (task owner, 2026-12-05). Opening `/pedidos/<id>` directly, or reloading it, SHALL show the list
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

#### Scenario: Painel por cima

On a phone the panel takes the whole screen, so the tab bar is under it. This
follows from the panel covering the bars (task owner, 2026-12-05): on a phone
the panel cannot be closed through the tab bar.

- **WHEN** the panel is open at 390 px and Patrícia taps where the tab bar is, then taps its close button
- **THEN** the first tap neither follows nor focuses the tab and the panel stays open; the close button is not covered by the top bar and closes the panel, and the page stays at `/pedidos` with the same filters

#### Scenario: Página livre depois de fechar

- **WHEN** Patrícia opens the panel at 390 px and closes it with Escape, with its close button, or with the browser's back, or opens it at 1280 px and clicks outside it
- **THEN** the focus entered the panel when it opened and goes back to the row that opened it, no part of the page stays hidden from assistive technology or blocked, and the browser reports no focused element inside a hidden part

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

At 360, 375, and 390 px nothing on the list or in the panel SHALL scroll
sideways: not the page, not any table, not the panel. Below 760 px the panel's
tables SHALL keep only their main columns and show the rest under the first
column, as the list does: the items keep "Produto" (the description, with the
code and the unit, and the quantity times the unit price under it) and
"Subtotal"; the receivables keep "Número" (with the installment and the due
date under it), "Valor", and "Status". At 360, 375, and 390 px each table of
the panel SHALL need at least 16 px less than the width it has, with the fonts
of any system the portal is tested on. On a phone (below 760 px)
the "Atualizado em" badge SHALL appear once, in the portal's top bar, and not in
the list header. The screen with the panel open or closed SHALL have no
accessibility violation found by axe (WCAG 2.1 A and AA).

#### Scenario: Celular

- **WHEN** Patrícia uses the list and opens the panel at 360, 375, and 390 px
- **THEN** neither the page, nor any table, nor the panel scrolls sideways, and each table of the panel needs at least 16 px less than the width it has

#### Scenario: Outras tabelas como antes

The change to the shared table is turned on only in this list (task owner,
2026-12-05), so the S2-05 and S2-06 tables do not change on a phone.

- **WHEN** Patrícia opens a customer's profile and an order she can only read, at 360 and 390 px
- **THEN** the customer's títulos table and the order's items table keep 16 px after their last shown column, as before this change

#### Scenario: Atualizado uma vez

- **WHEN** Patrícia opens `/pedidos` at 390 px
- **THEN** "Atualizado em" appears once, in the top bar; and at 1280 px it appears in the list header

#### Scenario: Acessibilidade

- **WHEN** axe checks the list and the open panel
- **THEN** it finds no violation
