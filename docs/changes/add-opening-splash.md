---
change_id: add-opening-splash
date: 2026-12-04
status: in-progress
owners: [Luiz Fernando]
tags: [auth, design-system, motion]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-opening-splash/
---

# Opening of the sign-in page

## Objective

Show the DistriLux logo assembling before the sign-in page, as `DESIGN.md` plans.

## Change made

- `OpeningSplash` (`src/app/routes/opening-splash.tsx`): three cuts of the
  client's logo image (the orange base, the D, the name) and an orange light
  behind the bolt, animated with CSS in `globals.css`.
- `LoginPage` shows it before the form when signed out. The form is unchanged.
- The mark `distrilux.opening-seen` in `sessionStorage` holds only "1".

## Resulting behavior

- First visit of the tab: the base comes in from the left, the D rises, the bolt
  lights orange and goes back to the cutout, the name appears; 2.5 s in all.
- Click, any key, or "Pular" end it. Enter, Space, Esc, and Tab do nothing else,
  so the form behind is not sent or changed.
- With reduced motion, or after it ran in the tab, the sign-in page shows directly.

## Impact

- No new dependency and no new color.
- E2E: `simulateApi` marks the opening as seen unless `{ opening: true }`; three
  S2-02 storage checks now accept the mark.
- `DESIGN.md` says the opening also shows after the session expires. The card
  limits it to once per tab, so after an expiry in the same tab it does not show.

## Validations executed

- `pnpm verify`, `pnpm test:e2e`.

## Related artifacts

- `openspec/changes/add-opening-splash/`
- ADR evaluated: not needed, since the change follows ADR-0007 and adds no decision.
