## Context

See proposal.md - Why. The visual rules are in `DESIGN.md` and ADR-0007 (pull
request #7). The repository has no interface components yet. Constraints found
in the code:

- The query client uses `staleTime: 60_000`, `retry: 1`, and
  `refetchOnWindowFocus: false`.
- Playwright runs against the production build.
- `app-layout`, `home-page`, `not-found-page`, and `route-error-page` use
  `dark:` classes, and the last two use `max-w-2xl`.
- The API client throws on failure and calls `onUnauthorized` on 401.
- `src/shared` is where code used by several features goes (`AGENTS.md`,
  Conventions); `CONTRIBUTING.md` (Architecture) keeps it for
  domain-independent code.

## Goals / Non-Goals

**Goals:**

- One place for tokens, components, status names, and the synchronization time.
- Names agreed with the other tasks stay as they are in the card.
- Every scenario is testable without the API.

**Non-Goals:**

- Dialog, menu, drawer, popover, and combobox. Base UI provides their behavior
  (PM decision of 2026-12-01, ADR-0007 item 5), and the first screen that needs
  one adds it.
- Redesign of the existing pages: they only lose dark mode and keep their width.

## Decisions

### Tokens in `@theme`, with the `DESIGN.md` names

`globals.css` declares the tokens in Tailwind's `@theme`. `status.ok` becomes
`status-ok`, and `rounded` becomes `radius`. A unit test reads `DESIGN.md` and
`globals.css` and fails when a value differs, because ADR-0007 asks them to move
together. Media queries and visual results are tested in the browser, since
jsdom does not apply the stylesheet.

- Rejected: a TypeScript token file. Two sources for the same value.

### Keep the spacing names and stop using the colliding widths

In Tailwind 4, `--spacing-2xl` also changes `max-w-2xl` (48px), and the same
happens to `xs` through `4xl`. The names stay as in `DESIGN.md`; the existing
pages move to other widths, and a test fails if code uses a width class with one
of these names.

- Rejected: renaming the spacing tokens. The code would differ from `DESIGN.md`.
- Rejected: leaving the spacing tokens out of the theme. Screens would go back
  to loose values.

### Fonts with Fontsource variable packages

Their family names are "Manrope Variable" and "Inter Variable"; the theme lists
these names first. The browser downloads only the character sets it needs.

- Rejected: Google Fonts. It is a request to another server.
- Rejected: font files copied by hand. License and updates become manual work.

### Business pieces in `src/shared`

`order-status.ts` and `sync-status` know the business, but several features use
them and a feature cannot import another. They stay in `src/shared`, without
importing features or app code. The map repeats the names agreed with S2-00 and
imports nothing from the API.

- Rejected: one copy per feature. It is what this task exists to avoid.

### `useLastSync` connects the request to the badge

- `get-last-sync.ts`: calls the endpoint with a Zod schema that accepts a date
  and time with time zone, or `null`.
- `last-sync-query.ts`: `lastSyncQueryOptions(apiClient)`, fixed key, no retry,
  `refetchOnWindowFocus: "always"`, a five-minute `staleTime`, and no interval. The query function records the error and throws it
  again, so it is not swallowed.
- `use-last-sync.ts`: returns `undefined` while loading for the first time,
  `null` on failure, and the time otherwise. A failed refetch also returns
  `null`, although the query still holds the previous time.
- `LastSyncBadge` receives a time or `null` and does not fetch. With
  `undefined`, the screen renders no badge.

The response does not depend on who is signed in, so the fixed key is enough.
S2-02 clears the query cache on sign-out.

- Rejected: the badge fetching by itself. It would mix rendering and request.
- Rejected: turning failures into `null` in the request. It would hide the 401.

### Unknown order status

`findOrderStatus` looks only at the map's own keys. The badge records each
unknown status once until the page is reloaded, and the record holds the status
only when it looks like a code, because another system wrote it.

- Rejected: one record per badge. A list of 50 orders would record 50 times.

### Hardening of the time request

Found by probing the first version:

- **Offline:** `networkMode: "always"`. The default pauses the request, which
  hides the badge or leaves an old time with no record.
- **One date rule:** the schema accepts what `parseAbsolute` accepts. With two
  rules, a time with microseconds passed the first and failed the second in
  silence.
- **New attempt:** `useLastSync` returns `null` while trying again after a first
  failure, so the badge does not blink.
- **Record:** only the error type and the status code, with our own text. The
  API client's errors carry the response message and body, which another system
  wrote.
- **Cancel:** the request receives the query's signal, and a cancelled request is
  not recorded. S2-02 cancels the queries before clearing the cache.

- Rejected: changing the API client or `report-error.ts`. They serve every
  feature and are outside this task.

### No timer for the time

The card asked for a refresh every 5 minutes. With the tab visible, it renews the
session without anyone using the portal and breaks the 8-hour idle limit of
S2-02. In a simulation, the session was still open after 14 hours without use. It
would also show a newer time next to data that was not fetched again. The PM
approved the removal on 2026-12-01.

- Rejected: refreshing on clicks and keys. It needs a listener for the whole
  portal.
- Rejected: a timer that does not renew the session. It changes the API client
  and S2-02.
- Rejected: the timer plus an idle limit in the web. It is a second rule for the
  same 8 hours.

### Toast with Base UI behavior and our rules

`@base-ui/react` (decided by the PM for toast, review of pull request #7) handles
the timer, the pause on hover, focus, and window blur, the announcement, and the
focus return. It has no style of its own; the appearance uses our tokens. Screens
keep `useToast()` with `showSuccess` and `showFailure`, so the library stays
inside `src/shared/ui`.

Added around it, because the card and the specs ask for it:

- Esc closes the message from anywhere, before the page, and marks the event as
  used. Base UI closes it only with the focus inside.
- An Esc that closed a message stays used while the key is held, so that the
  repetition does not close what is behind. Esc during text composition is left
  to the field.
- A message never grows beyond the screen: its root scrolls and can be focused.
- One message at a time: the open one is removed before the new one is added.
- With an error message open, the first Esc closes the message, even with a
  dialog or drawer on top. The S2-09 drawer must take this into account.
- The region is called "Mensagens"; the default name is in English.
- The close button is never hidden from screen readers. By default, Base UI hides
  it until hover or focus.
- A failure is an alert with no time limit. Its text is exposed to screen readers
  once: the high priority of Base UI adds a hidden copy of it.

The hook and the component are in separate files because of the fast-refresh lint
rule. The version is fixed at 1.9.0.

- Rejected: our own toast, which was ready. The PM chose one library for every
  accessible behavior.

### Table row as a real control

With `onRowClick`, the main cell holds a button with the accessible name, which
receives the keyboard focus of the row and calls it on Enter. A click anywhere
else on the row does the same. The table stays a real `<table>`.

- Rejected: `role="button"` or focus on the row itself. It removes the table
  semantics or leaves a focus stop that screen readers do not announce as an
  action.

### Disabled with a reason stays focusable

A button with `disabledReason` uses `aria-disabled` and ignores activation, so keyboard
users reach the reason. Without a reason it uses `disabled`.

### Showcase as a separate development route

`/design-system` is a top-level route loaded on demand and registered only when
`import.meta.env.DEV`. It stays outside the portal layout and the route map of
S2-02, uses fixed data, and calls no API.

### Two servers in Playwright

The showcase does not exist in the production build, so Playwright also starts
the development server on its own port, used only by
`e2e/design-system.spec.ts`. The other tests stay on the production build, and
one of them checks that the showcase is absent. axe looks only at the page
content, because the query devtools also render in development.

- Rejected: including the showcase in production.
- Rejected: an environment variable that includes it in a test build. The tested
  build would not be the delivered one.

### ADR

ADR-0007 covers the design system. The shared status map and time request are local to the web and easy to revert; a new ADR is evaluated at consolidation
and probably not needed.

## Risks / Trade-offs

- [A person who stays on one screen without leaving the tab sees an old time] →
  Accepted: the ERP is synchronized at least every hour, and the other data on
  that screen is as old as the badge.
- [On return to the tab, the badge is fetched and the other data may not be] →
  Agree with S2-05, S2-06, and S2-09 that a new time refreshes their ERP data.
- [Pull request #7 changes before merge] → The token test shows any difference.
- [S2-00 changes the endpoint] → The schema and one mock are the only places.
- [S2-02 also changes `router.tsx` and `app-layout.tsx`] → Small edits here;
  whoever merges last adjusts.
- [CI does not run end-to-end tests] → Run them locally and record the result in
  the pull request.
- [Visual differences that tests do not catch] → Compare the showcase with the
  prototype side by side and attach screenshots.

## Migration Plan

No data or deployment migration. Rollback is reverting the pull request.
