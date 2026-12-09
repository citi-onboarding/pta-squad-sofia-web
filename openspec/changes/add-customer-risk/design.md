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

### Contact only for the manager

The prototype gives "Registrar contato" to the manager; the seller sees the
last contact or "Sem contato registrado". After a contact, the list is asked
again, so the highlight and the last contact come from the API.

### Profile

`risk` is read as optional and nullable, so the profile keeps working while the
API without the field is deployed.

## Risks / Trade-offs

- The list is not paged. With the weekly capacity it stays small; if it grows,
  the API filters already exist.
