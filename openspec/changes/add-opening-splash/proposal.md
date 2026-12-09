## Why

`DESIGN.md` plans an opening where the DistriLux logo turns into the sign-in page,
so the portal carries the brand. It stayed out of S2-02 to keep the deadline and
became task S2-X1. The client approved a new sign-in page and opening in
December 2026 (design "Login DistriLux - A6"), so both come in this change.

## What Changes

- New sign-in page: the navy side with a ball of bars, the client's bolt cut out
  in it and rings around it; the light side with "Portal de pedidos", the form,
  and a conductor line from the ball through the fields to the button.
- Each field with something typed fills half of the bolt, moves one family of
  rings, and lights its stretch of the line. The form reports only whether each
  field is empty, never what was typed.
- New `OpeningSplash`: the logo turns into the sign-in page in 2.5 s, with CSS
  only and the S2-01 tokens. It runs once per tab (`sessionStorage` key
  `distrilux.opening-seen`), ends on a click, a key, or "Pular", and never runs
  with reduced motion.
- The field border token gets darker (`#8494A8`), so fields reach 3:1 against
  white. The email label reads "E-mail de trabalho" and the button "Entrar no
  portal".

## Impact

- Affected specs: `auth` (delta).
- Affected code: `src/app/routes/login-page.tsx`, `sign-in-drawing.tsx`,
  `sign-in-geometry.ts`, `sign-in-drawing-data.ts`, `opening-splash.tsx`,
  `opening-geometry.ts`, `use-wide-screen.ts`,
  `src/features/auth/components/login-form.tsx`, `src/shared/ui/bolt-icon.tsx`,
  `src/shared/styles/globals.css`, `DESIGN.md`, `e2e/login.spec.ts`,
  `e2e/support/simulated-api.ts`.
- The messages, the validation, and the session do not change.
