## Purpose

Defines who sees which orders on the orders screens of the portal: the seller's
own orders, the all-sellers view of the sales manager and finance with its
filters, and the read-only access to another seller's order.

## ADDED Requirements

### Requirement: Orders routes and menu by role

The portal SHALL open `/pedidos` and `/pedidos/:id` to `SELLER`,
`SALES_MANAGER`, and `FINANCE`, and `/pedidos/novo` and `/pedidos/:id/editar`
to `SELLER` and `SALES_MANAGER` only. `ADMIN` MUST NOT open any of them. The
menu MUST offer the screen as "Meus pedidos" to the seller and as "Pedidos" to
the manager and finance, in the same place among the other items, and MUST NOT
offer "Novo pedido" to finance.

#### Scenario: Finance opens the orders list

- **WHEN** a person with the `FINANCE` role opens `/pedidos`
- **THEN** the orders screen is shown and the menu offers "Pedidos" between
  "Clientes" and "Aprovações"

#### Scenario: Finance cannot create or edit an order

- **WHEN** a person with the `FINANCE` role opens `/pedidos/novo` or
  `/pedidos/<id>/editar`
- **THEN** the portal shows that the person has no access, and the menu offers
  no "Novo pedido"

#### Scenario: The administrator has no orders screen

- **WHEN** a person with the `ADMIN` role opens `/pedidos` or `/pedidos/<id>`
- **THEN** the portal shows that the person has no access, and the menu offers
  no orders item

#### Scenario: The seller keeps "Meus pedidos"

- **WHEN** a person with the `SELLER` role looks at the menu
- **THEN** it offers "Meus pedidos" and "Novo pedido", in the same order as
  before

### Requirement: All-sellers view for the manager and finance

For `SALES_MANAGER` and `FINANCE`, `/pedidos` SHALL list the orders of every
seller by default ("Todos os vendedores"), with the seller of each order in a
"Vendedor" column. The sales manager MAY switch to their own orders ("Os
meus"); finance MUST NOT be offered that switch. The scope is decided by the API from the role (RN-08); the
portal MUST NOT show a seller filter or the "Vendedor" column to `SELLER`.

#### Scenario: The manager opens on every seller

- **WHEN** a sales manager opens `/pedidos` with no filter in the address
- **THEN** the list asks the API for every seller's orders, the seller filter
  reads "Todos os vendedores", and each row shows the seller's name

#### Scenario: The manager switches to their own orders

- **WHEN** the sales manager chooses "Os meus" instead of "Todos os
  vendedores"
- **THEN** the address carries `visao=meus`, the list asks the API for the
  manager's own orders, and the "Vendedor" column, the seller filter, and the
  period filter are not shown

#### Scenario: Finance opens on every seller

- **WHEN** a person with the `FINANCE` role opens `/pedidos`
- **THEN** the list shows every seller's orders with the "Vendedor" column and
  offers no "Os meus", because finance creates no order

#### Scenario: The seller sees only their own orders

- **WHEN** a seller opens `/pedidos`
- **THEN** the list shows only the seller's orders, without a seller filter
  and without a "Vendedor" column

### Requirement: Seller and period filters

On the all-sellers view the portal SHALL filter the list by one seller and by
a period of creation days (from, to, both inclusive, in Recife's calendar).
The filters MUST be kept in the address (`?vendedor=&de=&ate=`), MUST combine
with the customer and status filters, and MUST start again from page 1 when
they change. A filter value the API would refuse MUST be ignored instead of
sent.

#### Scenario: Filtering by one seller

- **WHEN** the manager chooses a seller in the seller filter
- **THEN** the address carries `vendedor=<id>`, the list shows only that
  seller's orders, and choosing "Todos os vendedores" again removes it

#### Scenario: Filtering by a period

- **WHEN** the manager sets the period from 2026-12-01 to 2026-12-02
- **THEN** the address carries `de=2026-12-01&ate=2026-12-02` and the list
  shows only the orders created on those days

#### Scenario: Reloading keeps the filters

- **WHEN** the manager reloads `/pedidos?vendedor=<id>&de=2026-12-01`
- **THEN** the same seller and start day are selected and the list is the
  same

### Requirement: Another seller's order is read only

The manager and finance SHALL open the detail of any order listed to them,
with the seller's name, and the portal MUST NOT offer any action that changes
an order that is not the signed-in person's own: no "Continuar" in the list
and no edit, send, forward, or cancel on its pages.

#### Scenario: The manager opens another seller's order

- **WHEN** the manager opens the detail of an order another seller created
- **THEN** the detail shows the order and its seller, and offers no action
  that changes it

#### Scenario: Another seller's draft has no "Continuar"

- **WHEN** the all-sellers list shows a draft of another seller
- **THEN** its row offers no "Continuar"

#### Scenario: The edit address of another seller's order

- **WHEN** the manager opens `/pedidos/<id>/editar` for an order another
  seller created
- **THEN** the portal does not offer the editor and points to the order's
  detail instead

### Requirement: The orders screen stays usable on a phone

The all-sellers view MUST pass the WCAG 2.1 AA automated checks and MUST NOT
scroll sideways at a width of 390 px.

#### Scenario: All-sellers view at 390 px

- **WHEN** the manager opens `/pedidos` on a 390 px wide screen
- **THEN** nothing on the page scrolls sideways and the automated
  accessibility check finds no violation
