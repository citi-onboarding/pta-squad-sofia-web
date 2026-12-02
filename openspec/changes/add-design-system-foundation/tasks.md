## 1. SDD

- [x] 1.1 Get the proposal, specs, and design reviewed before writing code
- [x] 1.2 Run `pnpm exec openspec validate add-design-system-foundation --strict`
- [x] 1.3 Keep the branch on `develop`, without the commits of pull request #7
- [ ] 1.4 When pull request #7 is in `develop`, update the branch, use its `DESIGN.md`, and adapt the token names
- [x] 1.5 Get approval to install the two font packages and install them
- [x] 1.6 Confirm that `pnpm verify` and `pnpm test:e2e` are green before starting

Sections 2 to 9 are one Red, Green, and Refactor cycle each, with a pause and
confirmation between phases. In Red, the developer writes the tests for every
scenario of the named requirements and confirms that they fail for the expected
reason. Each new component enters the showcase in the same section.

## 2. Tokens, fonts, and showcase base

- [x] 2.1 Red: "DistriLux identity" and "Showcase in development"
- [x] 2.2 Green: tokens in `globals.css`, local fonts, no dark mode, with the names of `DESIGN.md`
- [x] 2.3 Green: remove `dark:` classes and colliding widths from the existing pages
- [x] 2.4 Green: development route and the second Playwright server
- [x] 2.5 Refactor with the tests green

## 3. Order status

- [x] 3.1 Red: "Fixed name and tone per status" and "Unknown status does not break the screen"
- [x] 3.2 Green: `order-status.ts` and StatusBadge
- [x] 3.3 Refactor with the tests green
- [x] 3.4 Dot and word colors per tone, after the tokens ("Attention text is not orange")

## 4. Base components

- [x] 4.1 Red: "Button", "Text field", "Alert and empty state", and "Loading blocks"
- [x] 4.2 Green: Button, TextField, Alert, EmptyState, and Skeleton
- [x] 4.3 Refactor with the tests green

## 5. Data table

- [x] 5.1 Red: "Data table"
- [x] 5.2 Green: DataTable
- [x] 5.3 Refactor with the tests green

## 6. Page structure

- [x] 6.1 Red: "Page structure"
- [x] 6.2 Green: PageHeader, Section, Tag, and ColorField
- [x] 6.3 Refactor with the tests green

## 7. Messages

- [x] 7.1 Red: "Message after an action", with a fake clock
- [x] 7.2 Green: Toast provider, `useToast`, and its place in `providers.tsx`
- [x] 7.3 Refactor with the tests green
- [x] 7.4 Success card and failure bar appearance, after the tokens
- [x] 7.5 Red: the message scenarios with Base UI behavior
- [x] 7.6 Green: message on `@base-ui/react`, keeping `useToast` and the appearance
- [x] 7.7 Refactor with the tests green
- [x] 7.8 Red: "Message with enlarged text", "Esc held down", and "Esc while composing text"
- [x] 7.9 Green: hardening of the message

## 8. Synchronization time

- [x] 8.1 Red: every scenario of `sync-status`, with MSW, a fake clock, and another time zone
- [x] 8.2 Green: `get-last-sync.ts`, `last-sync-query.ts`, `use-last-sync.ts`, and LastSyncBadge
- [x] 8.3 Refactor with the tests green
- [x] 8.4 Red: "Time the portal cannot read", "Offline", "New attempt after a first failure", "Text written by the API", and "Request cancelled on sign-out"
- [x] 8.5 Green: hardening of the time request
- [x] 8.6 Refactor with the tests green
- [x] 8.7 Badge appearance (gray `small`), with the tokens

## 9. Complete showcase

- [x] 9.1 Red: "Accessible pieces" with every piece and state
- [x] 9.2 Green: complete the showcase and fix what axe, the keyboard, and 390px show
- [x] 9.3 Refactor with the tests green

- [x] 9.4 Red: shadow, focus ring, screen widths, message duration, and eyebrow of `DESIGN.md`
- [x] 9.5 Green: the tokens above and the pieces that use them
- [x] 9.6 Refactor with the tests green

- [x] 9.7 Red: the seven points of the third hardening (table, color field, disabled field, long text)
- [x] 9.8 Green: the seven points
- [x] 9.9 Refactor with the tests green

## 10. Consolidation

- [x] 10.1 Compare the showcase with the prototype on desktop and at 390px, and take screenshots side by side
- [x] 10.2 Confirm that no color or size code is outside `globals.css`
- [x] 10.3 Update `README.md` with the showcase and the two end-to-end servers
- [ ] 10.4 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, specs, skills), `pnpm test:coverage`, `pnpm build`, `pnpm test:datetime-timezones`, and `pnpm test:e2e`
- [x] 10.5 Run `pnpm exec openspec validate add-design-system-foundation --strict`
- [x] 10.6 Write `docs/changes/add-design-system-foundation.md` and evaluate an ADR
- [ ] 10.7 Open the pull request to `develop` with `[task:S2-01]` in the title
