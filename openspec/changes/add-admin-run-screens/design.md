## Context

See `docs/changes/add-admin-run-screens.md` for the screen drawings. The visual
reference is the Luiz prototype; the card removes what is not read only.

## Goals / Non-Goals

**Goals:** two read-only screens and the administrator home, close to the
prototype.

**Non-Goals:** upload, "Rodar de novo", "Sincronizar agora", late-data table,
ERP call counter, users, audit.

## Decisions

- Features `historical-load` and `erp-sync`; the home composes both in the
  application layer, since features do not import each other.
- A 404 of the load is data ("never ran"), not an error.
- Reason and rule dictionaries live in the web, with the received text as
  fallback. Alternative: translate in the API; rejected, the stored text is the
  contract.
- Rows are grouped in the file blocks, as the prototype does, with the two
  filters above them.
- "Failed synchronization" looks at the latest finished run of each data kind:
  the three run one after another, so only the newest run could hide a failure.
- The original row is shown as "column: value": the database does not keep the
  column order.

- Decision of the task owner after the manual test: on a phone the
  administrator screens are tabs ("Carga", "ERP") instead of account menu
  items, and "Início" leads the menu and the tabs of the administrator only.
  The logo links home for every role, as is usual on the web. The route map gets
  two optional fields: a short tab label and the roles a menu item is offered
  to. Other roles keep their menus and tabs.

## Risks / Trade-offs

- [Older runs of a job leave its 20 most recent] → the API cuts per job (review
  of the API pull request, changing the card's "last 50"), so a frequent job no
  longer hides the others.
- [A reason the dictionary does not know] → shown as received.
- [The unfinished load mark is not reachable today] → the load command writes in
  one transaction, so the API only reads successful runs, and a failed one
  leaves the previous report. The mark protects against that changing.
