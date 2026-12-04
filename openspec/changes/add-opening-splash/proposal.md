## Why

`DESIGN.md` plans an opening where the DistriLux logo assembles before the
sign-in page, so the portal carries the brand. It stayed out of S2-02 to keep the
deadline and became task S2-X1.

## What Changes

- New `OpeningSplash` in `src/app/routes`: the logo assembles over navy in 2.5 s,
  with CSS only and the S2-01 tokens.
- The sign-in page shows it in front of the form, which stays on the page behind it.
- It runs once per tab (`sessionStorage` key `distrilux.opening-seen`), ends on a
  click, a key, or "Pular", and never runs with reduced motion.

## Impact

- Affected specs: `auth` (delta).
- Affected code: `src/app/routes/opening-splash.tsx`, `src/app/routes/login-page.tsx`,
  `src/shared/styles/globals.css`, `e2e/login.spec.ts`, `e2e/support/simulated-api.ts`.
- The form, the messages, and the session do not change.
