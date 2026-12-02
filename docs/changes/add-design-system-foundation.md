---
change_id: add-design-system-foundation
date: 2026-12-01
status: in-progress
owners: [lfernascimento]
tags: [web, design-system, sprint-2]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-design-system-foundation/
---

# Design system in the web

## Objective

Give every Sprint 2 screen the DistriLux look and the same pieces, built once from
`DESIGN.md` (task S2-01).

## Change made

- Tokens of `DESIGN.md` in `globals.css`, local Manrope and Inter, no dark mode.
- 13 shared components in `src/shared/ui/` and the map of the 11 order statuses.
- One shared request for the last synchronization time in
  `src/shared/lib/sync-status/`.
- Message behavior from Base UI, with our rules around it.
- Showcase at `/design-system`, development only.

## Resulting behavior

- Unknown statuses and unreadable times do not break a screen and are recorded.
- The time is fetched on return to the tab and when a screen opens with a time from
  5 minutes ago. There is no timer.

## Impact

Unblocks S2-02, S2-05, S2-06, S2-07, S2-08, and S2-09. No API change. Depends on
pull request #7 (`DESIGN.md`).

## Validations executed

`pnpm verify`, `pnpm test:e2e`, and `openspec validate add-design-system-foundation
--strict`: results in the pull request.

## Related artifacts

Proposal, specifications, design, and tasks in
`openspec/changes/add-design-system-foundation/`. ADR-0007. No new ADR: the other
decisions are local and easy to revert.

## Usage

See "Design system" in `README.md`.

## Implementation notes

- The spacing tokens change Tailwind widths such as `max-w-2xl`; a test forbids
  them.
- Screen widths are only `tablet` (760px), `desktop-sm` (1024px), and `desktop`
  (1200px). Tailwind's `sm:`, `md:`, `lg:`, and `xl:` no longer exist and would do
  nothing, so a test forbids them.
- Secondary table columns hide below 1024px, following `DESIGN.md`.
- Drawers and dialogs must respect an Esc already used by a message.
