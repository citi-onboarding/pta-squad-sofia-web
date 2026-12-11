## Context

`route-access.ts` is the only map of who opens what; the protection in
`router.tsx` and the menus read it. `/painel` and `/painel/atraso` list
`SALES_MANAGER` with `tab: false`. The dashboard screens have no action and no
role logic. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** finance opens both screens and finds them in its menu.

**Non-Goals:** changing the screens, a finance home, or the tab bar layout.

## Decisions

- **Add `FINANCE` to the roles of both routes.** `router.tsx` needs no code
  change, because it builds the routes from the map. Rejected: a finance-only
  copy of the routes.
- **Keep `tab: false`.** The phone offers both items in the account menu for
  finance too, as for the manager, so the finance tab bar stays "Clientes" and
  "Aprovações". Rejected: two more finance tabs, which change the tab layout
  outside this task.
- **No ADR.** Local and reversible: two role lists.

## Risks / Trade-offs

- [The web ships before the API] → Finance would see the screens' load error;
  merge the API first or both together.
- [A reviewer reads RN-08 as manager-only] → Stop and ask Sofia; reverting is
  two lines.

## Migration Plan

Merge with or after the API change. Rollback: revert.
