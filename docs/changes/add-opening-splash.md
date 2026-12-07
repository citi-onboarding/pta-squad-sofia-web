---
change_id: add-opening-splash
date: 2026-12-04
status: in-progress
owners: [Luiz Fernando]
tags: [auth, design-system, motion]
related_adrs: [ADR-0007]
openspec_change: openspec/changes/add-opening-splash/
---

# Opening and new sign-in page

## Objective

Show the DistriLux logo turning into the sign-in page, as `DESIGN.md` plans, and
build the sign-in page the client approved in December 2026.

## Change made

- `SignInDrawing` (`src/app/routes/sign-in-drawing.tsx`): the ball of bars with
  the bolt of the client's logo cut out, sixteen rings and an orange one, and the
  line to the email field. Shapes in `sign-in-geometry.ts`; the bars, taken from
  the approved design, in `sign-in-drawing-data.ts`.
- `LoginPage` lays out the navy side and the light side, and measures where the
  email field is, so the line from the ball always meets it.
- `LoginForm` reports only whether each field is empty, and draws the conductor
  line beside the fields, measured again when a message or an error appears.
  The button has the bolt of the logo, which lights when both fields are filled.
- `OpeningSplash` (`src/app/routes/opening-splash.tsx`): the whole logo in the
  middle; strips of the D become the ball, and lines of the name become the
  rings. It reads where the drawing of the page lands (`opening-geometry.ts`)
  and marks `<html data-opening>` while it runs, so the page plays its part
  with CSS in `globals.css`.
- The field border token is darker (`#8494A8`), for 3:1 against white.

## Resulting behavior

- First visit of the tab: 2.5 s of opening, then the sign-in page with the focus
  in the email field. Click, any key, or "Pular" end it; Enter, Space, Esc, and
  Tab do nothing else, so the form behind is not sent or changed.
- With reduced motion, or after it ran in the tab, the sign-in page shows directly.
- Typing in the email fills the lower half of the bolt and lights the line to it;
  the password fills the upper half. A refused sign-in empties the password and
  its half.

## Impact

- No new dependency. One token changes value (`field-border`), which also
  darkens the other fields of the portal.
- In Safari the lines of the name do not bend into rings; they give way to the
  rings at 1.6 s.
- E2E: `simulateApi` marks the opening as seen unless `{ opening: true }`; three
  S2-02 storage checks accept the mark.

## Validations executed

- `pnpm verify`, `pnpm build`, `pnpm test:e2e`, screenshots at 1440 x 900 and
  390 x 844.

## Related artifacts

- `openspec/changes/add-opening-splash/`
- Approved design: "Login DistriLux - A6" (claude.ai artifact).
- ADR evaluated: not needed, since the change follows ADR-0007 and adds no decision.
