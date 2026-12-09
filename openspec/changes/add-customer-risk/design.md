## Context

The API returns the whole list of the latest run in one response (about 2% of
the customers in `MEDIUM` plus those in `HIGH`), already restricted to the
seller's portfolio.

## Decisions

### Filter in the portal

The screen asks for the list once and filters by seller, segment, and need of
contact in the portal. The options of the seller and segment filters come from
the list itself, so a filter never offers an empty choice. The filters live in
the address (`?vendedor=&segmento=&contato=pendente`).

### Contact for sellers and managers

The prototype gives "Registrar contato" to the manager only. The rest of the
portal lets both roles act on a portfolio customer ("Novo pedido", orders, the
triage), and the API spec lets a seller record a contact for their own
portfolio. The seller is the one who calls, so both see the button. After a
contact, the list is asked again, so the highlight and the last contact come
from the API.

### Phone tab bar

The phone tab bar fits four tabs with one-line labels (measured in S3-02a). A
fifth tab broke "Novo pedido" and "Clientes em risco" into two lines from 320
to 430 px. A menu item can now say `tab: false`: it stays in the sidebar, and
on the phone the account menu offers it above "Sair". "Clientes em risco" is
the first such item; Painel and Contratos (S3-04) can follow the same rule.

### Profile

`risk` is read as optional and nullable, so the profile keeps working while the
API without the field is deployed.

## Risks / Trade-offs

- The list is not paged. With the weekly capacity it stays small; if it grows,
  the API filters already exist.
