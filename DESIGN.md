---
version: alpha
name: DistriLux Portal
description: Visual system for the DistriLux web portal and manager app. Grid, typography, and restraint come from Swiss design; everything else stays out of the way so the features come first.
colors:
  primary: "#11243B"
  primary-hover: "#1B3352"
  accent: "#F5A623"
  accent-hover: "#E8971A"
  accent-soft: "#FDEBC8"
  accent-tint: "#FFF4E0"
  ink: "#334155"
  muted: "#5B6B80"
  background: "#F5F7FA"
  surface: "#FFFFFF"
  fill: "#E9EDF2"
  fill-subtle: "#F1F4F8"
  rule: "#DCE3EB"
  line: "#E3E8EF"
  field-border: "#8494A8"
  on-primary: "#FFFFFF"
  on-primary-muted: "#C9D4E3"
  on-primary-subtle: "#9FB0C6"
  disabled-ink: "#7A8799"
  document-ink: "#1F2937"
  scrim: "rgba(17, 36, 59, 0.4)"
  status:
    neutral-dot: "#94A3B8"
    neutral-ink: "#475569"
    info-dot: "#1D4ED8"
    info-ink: "#1D4ED8"
    info-soft: "#EEF3FC"
    info-alert-ink: "#1E3A8A"
    ok-dot: "#15803D"
    ok-ink: "#15803D"
    ok-soft: "#E8F6EE"
    ok-alert-ink: "#14532D"
    attention-dot: "#E8971A"
    attention-ink: "#8A4B00"
    error-dot: "#B91C1C"
    error-ink: "#B91C1C"
    error-soft: "#FDECEC"
    error-alert-ink: "#7F1D1D"
    closed-dot: "#CBD5E1"
    closed-ink: "#5B6B80"
typography:
  display:
    fontFamily: Manrope
    fontSize: 64px
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: -0.045em
  display-mobile:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.04em
  title-page:
    fontFamily: Manrope
    fontSize: 40px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.035em
  figure-lg:
    fontFamily: Inter
    fontSize: 56px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: -0.04em
    fontFeature: '"tnum" 1'
  figure:
    fontFamily: Inter
    fontSize: 44px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: -0.035em
    fontFeature: '"tnum" 1'
  title:
    fontFamily: Manrope
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  body-strong:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.5
  label:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
  small:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  eyebrow:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.16em
    textTransform: uppercase
  search:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: -0.02em
  tag:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
  tab-compact:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
  document:
    fontFamily: ui-monospace
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 1.6
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 56px
  4xl: 88px
  gutter: 24px
  page-x: 56px
  page-x-mobile: 20px
  content-max: 1280px
  sidebar: 252px
rounded:
  sm: 6px
  md: 12px
  lg: 16px
  xl: 18px
  2xl: 28px
  pill: 999px
motion:
  press:
    duration: 80ms
    timingFunction: ease-out
  quick:
    duration: 120ms
    timingFunction: ease-out
  base:
    duration: 180ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  toast-duration: 2600ms
focus:
  outline: "2px solid {colors.primary}"
  offset: 2px
focus-ring: 0 0 0 4px rgba(17, 36, 59, 0.12)
shadow:
  float: 0 1px 2px rgba(17, 36, 59, 0.06), 0 24px 48px -16px rgba(17, 36, 59, 0.25)
breakpoints:
  tablet: 760px
  desktop-sm: 1024px
  desktop: 1200px
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0 20px
  button-primary-large:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 56px
    padding: 0 28px
  button-navy:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0 20px
  button-secondary:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0 20px
  button-danger:
    backgroundColor: transparent
    textColor: "{colors.status.error-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 50px
    padding: 0 16px
  search-hero:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    typography: "{typography.search}"
    height: 64px
  chip:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 36px
    padding: 0 16px
  chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 36px
    padding: 0 16px
  alert-warn:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: 16px 18px
  alert-bad:
    backgroundColor: "{colors.status.error-soft}"
    textColor: "{colors.status.error-alert-ink}"
    rounded: "{rounded.lg}"
    padding: 16px 18px
  alert-ok:
    backgroundColor: "{colors.status.ok-soft}"
    textColor: "{colors.status.ok-alert-ink}"
    rounded: "{rounded.lg}"
    padding: 16px 18px
  alert-info:
    backgroundColor: "{colors.status.info-soft}"
    textColor: "{colors.status.info-alert-ink}"
    rounded: "{rounded.lg}"
    padding: 16px 18px
  status-badge:
    typography: "{typography.label}"
    dotSize: 8px
    gap: "{spacing.sm}"
  empty-state:
    textColor: "{colors.muted}"
    borderTop: "1px solid {colors.rule}"
    padding: 24px 0
  skeleton:
    backgroundColor: "{colors.fill-subtle}"
    rounded: "{rounded.sm}"
  section:
    textColor: "{colors.primary}"
    typography: "{typography.title}"
    borderTop: "2px solid {colors.primary}"
  last-sync-badge:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  toast-success:
    backgroundColor: "{colors.status.ok-soft}"
    textColor: "{colors.primary}"
    borderColor: "{colors.status.ok-dot}"
    rounded: "{rounded.xl}"
  toast-failure:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.xl}"
  color-field:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.xl}"
    padding: 32px
  icon-tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    size: 44px
  sidebar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    width: 252px
  sidebar-item-active:
    backgroundColor: "{colors.fill-subtle}"
    textColor: "{colors.primary}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    height: 42px
  button-primary-disabled:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.disabled-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0 20px
  page-header:
    textColor: "{colors.primary}"
    typography: "{typography.title-page}"
  page-header-entry:
    textColor: "{colors.primary}"
    typography: "{typography.display}"
  table-header:
    textColor: "{colors.muted}"
    typography: "{typography.eyebrow}"
    padding: 0 0 10px
  table-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: 16px 0
  tag:
    backgroundColor: "{colors.fill-subtle}"
    textColor: "{colors.ink}"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: 4px 10px
  document-preview:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.document-ink}"
    typography: "{typography.document}"
    rounded: "{rounded.lg}"
    padding: 26px
  tab-bar-mobile:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary-subtle}"
    height: 64px
  order-bar-mobile:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.2xl}"
    padding: 18px 20px 16px
---

# DistriLux · Order Portal and manager app

## Overview

The portal is a work tool. Sales reps use it during a phone call; finance decides on an order while the customer waits; the manager wants to know in seconds how sales are going. So the visual layer has one job: show the right information at the right moment and stay out of the way.

The goal is an interface that is easy to use, works, and makes sense without explanation. The structure builds trust; a few visual gestures, always the same ones, give DistriLux its face. Colors and fonts follow the client's brand guide, with no exceptions.

**Principles**

1. Content drives the layout. A screen starts from the task.
2. Every element guides, informs, or identifies. Anything that does none of the three goes.
3. People see what they can do first. The main action comes before the explanation.
4. Complexity shows up gradually, when asked for. The breakdown of a number, the history of an order, and the rules of a screen are one click away.
5. White space organizes, and its amount serves the use: more on entry screens, less on work screens.
6. Personality lives in small, repeated choices: the orange circle, the blue rule that opens a section, the big number.

The direction comes from two sources, applied as rules.

**From Swiss design**, the order:

1. **One grid.** Twelve columns, 24px gutter, everything left-aligned. Nothing is centered except the sign-in screen. When two things line up, they belong to the same idea.
2. **Hierarchy by size.** The most important thing on the screen is the largest. Size, weight, and position say what matters.
3. **Rules instead of boxes.** A section starts with a 2px blue rule on top and ends in white space. Thin 1px rules separate list rows. A card with border and shadow only when something floats (menu, drawer, dialog).
4. **Label on the left, content on the right.** In detail pages and summaries, a section uses 3 columns for the label and 9 for the content. The eye reads the label column top to bottom, like an index.
5. **Strong scale contrast.** Large title (64px) and small text (15px), with almost nothing in between. Few sizes, far apart, make the page readable at a glance.

**From the restraint of good consumer products**, the behavior:

1. **One highlight per screen.** Orange appears once: on the main action button. If two buttons compete for attention, one of them is wrong. The exception is a row action that repeats the same main action, like "Decidir" on each order waiting for the finance decision.
2. **Space is structure.** The gap between sections (48px) separates better than any extra rule. Before adding a divider, try adding space.
3. **Calm controls.** Pill buttons, fields with 12px corners, few icons and only when they help recognize something. Nothing blinks, bounces, or glows.
4. **The number is the hero.** Available credit, order total, billing: large numbers in Inter 600 with tabular figures. The text around them is small and gray.
5. **Each screen answers one question.** "Esse cliente pode comprar?", "Aprovo ou não?", "Como estamos vendendo?". If a screen tries to answer three, it becomes two screens.

**One organic counterpoint.** The structure is all straight lines: grid, rules, columns. The only curved, free element is the orange circle, which sits half outside the navy block. It is the brand's visual signature. On the sign-in screen it becomes the **opening composition**. Everywhere else, the structure keeps to straight shapes and the circle.

### Two screen rhythms

Not every screen asks for the same tone. The same identity is used in two rhythms.

**Entry and decision.** Screens where a person arrives, chooses, or closes something: Sign in, the manager's Dashboard, file upload in document triage, order sent confirmation, Home in the manager app.

- Title in `display` (64px), navy color field with the orange circle, more breathing room.
- One clear main action per step.

**Work and focus.** Screens where a person stays doing a task: New order, customer and order lists, Approvals, customer detail, Contracts, admin screens.

- Title in `title-page` (40px), neutral surfaces, quiet controls, a more compact hierarchy.
- Color appears only where it informs: customer name, selected item, status, and the main action.
- No welcome messages once work has started.

## Colors

The palette is the client's: navy `#11243B`, orange `#F5A623`, graphite `#334155`, and background `#F5F7FA`. Everything else is a supporting tone derived from them.

- **Navy (`primary`)** is the brand's voice: titles, numbers, rules that open sections, the strong secondary action button, and the color fields (blue blocks with the order total or available credit).
- **Orange (`accent`)** is the highlight. It goes on the main action button and on shapes (a circle behind a number, a small square before a count, the selection bar of a row).
- **Graphite (`ink`)** is body text. **`muted`** is supporting text: dates, codes, captions.
- **Background (`background`)** is the page's light blue-gray. **`surface`** (white) is the sidebar, the fields, and anything that floats. **`line`** is the border of the sidebar and of icon tiles, and the track of progress bars and timelines; **`rule`** separates list rows.

On work screens, color is sparing: names, selection, status indicators, and the relevant action. The rest is navy, graphite, and gray.

### Orange rule

**Orange is never text on a light background.** `#F5A623` on white has a contrast of 2.0:1, well below the 4.5:1 minimum. This is both a client rule and an accessibility rule. On orange, text is always navy (7.7:1). When a number needs an orange highlight, it stays blue and gets an orange shape next to it.

### Status

The status of anything is shown as a **colored dot + word**, never by color alone. Six tones cover the whole system:

| Tone      | Dot       | Text      | When                                        |
| --------- | --------- | --------- | ------------------------------------------- |
| neutral   | `#94A3B8` | `#475569` | not started yet, or paused with no problem  |
| info      | `#1D4ED8` | `#1D4ED8` | in progress, the system is handling it      |
| ok        | `#15803D` | `#15803D` | finished well                               |
| attention | `#E8971A` | `#8A4B00` | needs someone, but is not an error          |
| error     | `#B91C1C` | `#B91C1C` | went wrong and someone needs to act         |
| closed    | `#CBD5E1` | `#5B6B80` | left the flow and stays only in the history |

The 11 order statuses always use these names and these tones, on every screen:

| Status                   | Tone      |
| ------------------------ | --------- |
| Rascunho                 | neutral   |
| Enviando                 | info      |
| Enviado ao ERP           | info      |
| Faturado                 | ok        |
| Erro de envio            | error     |
| Recusado pelo ERP        | error     |
| Bloqueado por crédito    | attention |
| Aguardando financeiro    | attention |
| Aprovado                 | info      |
| Recusado pelo financeiro | error     |
| Cancelado                | closed    |

A status outside this list appears with its raw name, in the neutral tone, and the error is recorded.

The 5 contract situations (S3-03) use the API's words and these tones:

| Situation                | Tone      |
| ------------------------ | --------- |
| Em dia                   | neutral   |
| Avisar até dd/mm/aaaa    | attention |
| Prazo de aviso vencido   | error     |
| Vencido                  | error     |
| Renovado automaticamente | info      |

A situation outside this list appears with the API's words, in the neutral tone, and the error is recorded.

Green only on Faturado, the end of the order. Aprovado is blue because the order still goes to the ERP and the approval can expire.

Block alerts (`alert-*`) use the tone's soft background and the same tone's dark text. Attention alerts use the orange cream (`accent-tint`) with navy text.

## Typography

Two families, from the client's brand guide: **Manrope** for titles and **Inter** for everything else, including large numbers.

- **`display`** (Manrope 800, 64px, letter spacing −0.045em): the title of entry and decision screens, one per screen. Large and tight to mark where the person is. On mobile it drops to 36px.
- **`title-page`** (Manrope 800, 40px): the title of work screens. Same design, less space.
- **`figure-lg` / `figure`** (Inter 600, 56px / 44px): the numbers that decide something. Always with tabular figures (`tnum`) so value columns line up.
- **`title`** (Manrope 700, 17px): the name of a section or block.
- **`body`** (Inter 400, 15px): working text. Running text lines at 62 characters at most.
- **`label`** (Inter 600, 13px, navy): a field name.
- **`eyebrow`** (Inter 600, 11px, uppercase, 0.16em letter spacing, gray): the small label above a number or section. Use sparingly: two or three words at most, only where it labels a number or opens a block.
- **`tag`** (Inter 600, 12px): tag text, such as "fonte: planilha" and "Provisório".
- **`tab-compact`** (Inter 600, 11px): the tab bar labels when there are five tabs. One to three tabs use `small` and four use `tag`.
- **`document`** (monospace, 12.5px): only for showing the text read from a document in triage, as it came.

**Weight ladder.** Few weights, each with a role: 400 for text, 600 for emphasis, labels, and numbers, 700 for section titles (Manrope), and 800 for page titles (Manrope). Weight 500 appears only in the large search field. For more emphasis, increase the size before increasing the weight.

**Letter spacing.** Negative only at large sizes (titles and numbers from 28px up), positive only on the uppercase `eyebrow`. Text at 15px or smaller keeps Inter's natural spacing.

**Fields on mobile.** Typed text at 16px minimum; below that, iPhone zooms the screen when the field is tapped.

Manrope at weight 800 is the brand's voice and stays in titles. All working text (lists, fields, tables, alerts) is Inter. Running text, such as long alerts and explanations, uses 1.5 line height and at most 62 characters per line.

Currency always as `R$ 12.480,00`, with no line break between the symbol and the number. Dates as `19/11/2026` and times as `14:32`.

## Layout

**Portal (≥ 1024px)**

- White 252px sidebar on the left, fixed. Logo, "Novo pedido" button (for sales reps and the manager), the profile menu, and at the bottom the ERP sync status and who is signed in, with the sign-out button.
- Content with a 56px margin, 1280px max width, 12-column grid with a 24px gutter.
- Page order: large title → short supporting sentence (optional) → stacked sections with 48px between them.
- Decision screens use **two columns**: the work on the left (flexible) and the deciding summary on the right (380px, sticky on scroll). Example: in New order, the items on the left and the total with the credit limit on the right.
- Lists use rows. Each row has the same columns as the row above.
- Width is used through columns; running text stays at 62 characters per line at most. Grouping comes from proximity and space; thin rules only when they help reading.
- Asymmetry only on purpose and only on entry screens (for example, the navy block of Sign in taking more than half the screen). Work screens follow the grid without exception.

**Narrow portal (< 760px)**

The sidebar becomes a bottom tab bar with up to 5 items. 20px margins. The two decision columns become one, with the summary pinned to the bottom of the screen.

**Manager app**

Three tabs: Início, Clientes em risco, and Avisos. Touch targets at 44px minimum. Same tokens as the portal; titles in `display-mobile`. Sign-in uses the phone version of the opening composition. No field takes the focus by itself, so the keyboard stays closed until the person taps a field.

**Breakpoints**

| Width       | Name          | What changes                                                                                                                                |
| ----------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1200px    | Desktop       | Full layout: sidebar, 12-column grid, decision screens in two columns.                                                                      |
| 1024–1199px | Small desktop | Margin drops to 40px. The summary column becomes 340px.                                                                                     |
| 760–1023px  | Tablet        | Sidebar stays. Decision screens become one column, with the summary right below the title. Lists hide secondary columns (city, item count). |
| < 760px     | Mobile        | Sidebar becomes a bottom tab bar. One column. 20px margin. Titles in `display-mobile`. The order summary becomes the sticky order bar.      |

**How screens collapse**

- Lists never shrink columns until they become unreadable: they drop secondary columns and keep name, status, and value.
- Grids of 3 become 2 and then 1. Large numbers shrink in size but never wrap to two lines.
- The main action stays visible at any width: on mobile, it moves to the sticky bar at the bottom.

**Touch targets**

- On mobile and in the app, nothing tappable is smaller than 44 × 44px.
- On desktop, small 38px buttons are fine for precision actions (filters, "Abrir"), since a mouse click is more precise.

**Spacing**

4px base. The steps in use are 4, 8, 16, 24, 32, 48, 56, and 88. Inside a block, 8 to 16; between blocks, 24; between sections, 48.

## Elevation & Depth

The page is flat. Depth exists only for what sits **on top** of something else:

- Search dropdown, menu, and popover: white, 18px corners, a soft two-layer shadow (`0 1px 2px` and `0 24px 48px -16px`, navy at low opacity).
- Order detail drawer and confirmation dialogs: the same white, over a navy scrim at 40%.

Nothing that sits on the page has a shadow. If it seems to need one, it probably needs space.

Depth comes from **surface change**: the navy color field on the light background already separates what closes the screen from the rest. On mobile, the sticky bars (header on top, order bar and tabs at the bottom) sit above the scrolling content. The header can use white at 85% with background blur, so people notice content passing underneath; the navy bars stay solid.

## Shapes

- Buttons and filters as **pills** (999px).
- Text fields at **12px**.
- Block alerts at **16px**.
- Color fields (blue blocks) and floating items at **18px**.
- Icons inside a 44px white **tile** with 12px corners, for customers (with their initials) and shortcuts.
- Brand shapes: the **orange circle** behind a large number, in a blue field, and the **12px orange square** before a count. One shape per screen at most.

**Opening composition.** Only on the sign-in screen, approved by the client in December 2026. Vector drawing in token colors, with no image or texture:

- a navy ball made of vertical bars: orange (`accent`) on the top half and thin light lines (`on-primary-muted`) below, with the **bolt of the client's logo** cut out in the middle, in the logo's exact shape;
- sixteen thin rings around it (`on-primary-subtle`), slightly wider than tall, with one orange ring among them. Odd and even rings follow two waves out of phase, so they cross each other like a weave;
- a **conductor line** that leaves the ball, crosses to the form, and runs down beside the fields to the button, ending in a dot.

The ball is the light DistriLux carries, the Lux in the name; the rings and the line are its wires. The form answers the person: typing in the email lights the line to the email field, moves one family of rings, and fills the lower half of the bolt in orange; the password moves the other family and fills the upper half. With both, the rings line up, the whole line is orange, and the bolt on the button lights up.

On a computer the ball sits in the navy side (60% of the width) and the form in the light side, with "Portal de pedidos" in large type above "Entrar". On mobile the ball is cropped into a navy band at the top, and the conductor line starts at the top of the fields.

The general rule: **what people touch is rounded** (buttons, filters, fields, alerts), **what structures is straight** (section rules, grid, list columns).

## Motion & Micro-interactions

Motion confirms an action. The exception is the opening, when arriving at the portal or the app. The screen responds instantly to each click, shows progress while something is running, and never loses what the person did.

- 120ms for color and focus changes; 180ms to open a drawer, menu, or dropdown.
- **Opening.** The first time a tab opens the sign-in screen, before the form: the DistriLux logo turns into the sign-in screen in 2.5 seconds. The whole logo shows in the middle over navy; the D is sliced into the bars of the ball around its bolt, which stays still; the name is drawn out into lines that close into the rings, and the orange base into the orange ring; then the ball grows into its place, the navy pulls back from the form, and the form comes in. The form is on the page from the start, with the cursor in the email field. A click, any key, or the "Pular" button end it immediately. It runs once per tab, so it does not appear after signing out and back in, after a wrong password, or for people who asked for reduced motion.
- **Opening in the manager app.** The same sequence, once per launch of the app when there is no valid session. It does not appear when a saved session is renewed, when the app comes back from the background, after signing out or a wrong password, or with the phone's reduced motion or a screen reader on. It starts from the native splash screen, which shows the same whole logo over navy, and ends on the phone version of the sign-in screen, with the ball cropped into the navy band at the top. A tap anywhere or the "Pular" button end it. At the end no field takes the focus, so the keyboard stays closed.
- **Press:** every button shrinks to 97% for 80ms when pressed. The same gesture across the system, confirming the tap, especially on mobile.
- No animation on numbers, no charts that grow, no sliding screens.
- With `prefers-reduced-motion`, everything is instant.
- Short waits (Enviando, document reading by AI): the button says in words what is happening ("Enviando ao ERP…"). In document reading, a list of steps marks the current step.
- Loading lists, customer detail, and the dashboard: gray blocks (`fill-subtle`) in the shape of the final content, with no shimmer.

**Control states**

There are four documented states: default, focus, pressed, and disabled.

- **Hover** only darkens the tone slightly. Size, color, and content stay the same, and every action works without it, since it does not exist on mobile.
- **Focus** on fields: navy border plus a soft ring around it (navy at 12%, 4px). On buttons and links: 2px navy outline, offset 2px.
- **Disabled:** `fill` background and gray text (`button-primary-disabled`). When possible, a sentence near the button says why it is disabled ("Revise 2 linhas para liberar").

**Context and error recovery**

- An error never takes the person to another screen or erases what they typed. The order being built is saved as a draft on every change.
- When something fails, the action to fix it sits inside the alert itself ("Tentar de novo", "Editar e reenviar").
- Closing a drawer or dialog returns the person exactly where they were, with filters and scroll kept.

**Keyboard and accessibility**

- Everything works by keyboard: Tab follows reading order, Enter confirms, Esc closes drawers and dialogs, arrow keys move through search results.
- Focus is always visible: 2px navy outline.
- AA contrast on all text; status never by color alone; `prefers-reduced-motion` respected.

## Voice & Content Strategy

Interface text is part of the design. It follows the way the people who use the system talk. Interface copy is in Brazilian Portuguese.

- **Clear, close, and precise.** Short sentences, concrete verbs, the exact number.
- **Simple and direct.** "Passa do limite em R$ 3.200,00". The exact number and the fact, in few words.
- **Technical terms only when they help decide.** "Tentar de novo não duplica o pedido" tells the sales rep what matters to them: the effect. Keys, queues, and other mechanisms stay off the screen.
- **A verb on every button.** "Enviar ao ERP", "Encaminhar ao financeiro", "Aprovar", "Recusar". Never a bare "OK" or "Confirmar".
- **Errors say what happened and what to do.** "O ERP não respondeu. Tente de novo; o pedido não será duplicado."
- **No catchphrases.** Nothing like "Tudo pronto!", "Vamos lá", "Seu assistente inteligente", "Mágica". AI is named by what it does: "a leitura do documento".
- **Names are fixed.** The 11 order statuses, "Limite disponível", "Faturamento" and "Pedidos" (never swapped), "Atualizado em". The same name on every screen.
- **Gender-neutral** system messages.
- **"Atualizado em" badge.** Every number that comes from the ERP carries the date and time of the last copy next to it, in gray `small`: "Atualizado em 19/11/2026, 14:32". The time is always shown in Recife time. Without a time, it shows "Atualizado em: sem informação".
- **ERP not responding.** The alert says: "Não foi possível atualizar agora. Mostrando dados de [data e hora]". The screen keeps working with the latest data.
- **Password rules.** When creating or changing a password, the rules are visible before the person makes a mistake and are checked off as they are met: 10 characters or more, upper- and lowercase letters, at least one number, and one special character.
- **Provisional values stay out of the layout.** Deadlines and limits that still depend on the client (approval valid for 3 business days, contract notice 30 days ahead, 5 attempts and a 15-minute lockout, maximum file size) come from configuration and enter the text as variables. Changing a number must never require touching a screen.

## Components

Each component has a single role. A new component is defined before it goes to any screen.

**Page header.** Optional `eyebrow` label on top (context, such as "Pedidos acima do limite"), the title, and, when there is one, a supporting sentence in gray. Page actions sit on the right, aligned to the title's baseline. The title uses `page-header-entry` (64px) on entry screens and `page-header` (40px) on work screens.

**Table.** The system's lists are tables without boxes: `eyebrow` header with a 2px blue rule below (`table-header`) and rows separated by a 1px rule (`table-row`).

- Text left-aligned; currency and quantities right-aligned, with tabular figures.
- The main column (customer, order) is the widest and the only bold one.
- The whole row is clickable when it opens a detail.
- More than 50 rows: show the first 50 and ask to refine the search, with no pagination.

**Tag.** Light gray pill with 12px text (`tag`) for information about a value's source or type: "fonte: planilha", "Provisório", "Aditivo". Status remains dot + word.

**Tab bar (mobile).** Navy, up to 5 items with icon and short name, each name on one line. Up to four items share the width equally; with five, each tab takes its name's width plus an equal share of the rest, with the names in `tab-compact`. The active item is white with an orange icon. In the sales rep portal, "Novo pedido" sits in the middle as a white circle with a navy icon; orange is kept for the screen's main action.

**Fixed "Novo pedido" button.** In the sidebar, as `button-navy`. It appears on every screen, so it does not use orange.

**Drawer.** Detail that opens from the right, over the list: the order, with items and history, or the user, with the change log (who did what, from → to, when). For an order: white header pinned on top with status, number, customer, and actions; in the body, the status alert, the items, and the history. Closing it returns the person to where they were.

**History.** The order's statuses from newest to oldest, with date and time, who did it, and the note (justification, rejection reason).

**Quantity stepper.** Pill with minus, number, and plus. Accepts whole numbers from 1 to 9,999; outside that, a red border and the error sentence below. Enter goes back to the product search.

**Search dropdown.** Up to 8 results with tile, name, code, and, on the right, what helps decide (available credit, price, "Já no pedido"). Arrow keys, Enter, and Esc work. On mobile, the value moves below the name.

**Upload area.** In document triage: dashed border, size and daily upload limits visible before uploading, and one discreet line saying the data is protected.

**Indicator.** A dashboard number opened by a blue rule: name in `eyebrow`, number in `figure`, context in `small`. At most two next to the color field.

**Task row.** Something that needs action ("Precisa de você"), with an icon in the status tone, what happened, the value, and the button that resolves it.

**Sticky order bar (mobile).** Navy, pinned above the tab bar, with 28px top corners. Shows the total, how much credit is left, and the main action. It is the desktop order summary in mobile form.

**Document preview.** In triage, the text that was read appears on a white sheet in `document` (monospace), as it came. An illegible photo appears blurred, to show why it could not be read.

**Buttons.** `button-primary` (orange) is the screen's main action, only one (a list may repeat it on each row, as in "Decidir"). `button-navy` is a strong action that is not the main one (for example "Tentar de novo"). `button-secondary` (gray) is everything else. `button-danger` is red text with no background, for cancelling and rejecting; a destructive action always asks for confirmation.

**Available credit.** The most important number for the sales rep. Shows the available amount in `figure`, with "Limite de crédito − títulos em aberto − pedidos em andamento" one click away, and the "Atualizado em" badge. While building an order it becomes a bar: the used part, the current order, and a mark at the limit. When the order goes over, the excess shows after the mark and the text says by how much.

**Color field.** Navy block with the number that closes the screen (order total, available credit on the customer detail, billing on the dashboard). White text, `eyebrow` label in `on-primary-subtle`, an orange circle partly outside the block. One per screen.

**Status.** Dot + word, in the status tones. Never inside a colored pill.

**Section.** 2px blue rule on top, `title` heading and, when there is one, a link or filter right-aligned on the same line.

**List row.** Fixed columns per list type, thin rule below, name in navy `body-strong`, code and city in gray `small`, value right-aligned. The selected row gets a 3px orange bar on the left.

**Main search.** In New order, the product search is the largest element: a field with no box, just a 2px blue rule below, 28px text. Dropdown with up to 8 results.

**Filters.** Pills (`chip`) for filters that combine; a segmented control to switch between exclusive views (for example, the dashboard tabs).

**Alerts.** Block with the tone's soft background, icon on the left, title in `body-strong`, and one sentence. When there is an action, the buttons sit inside the alert.

**Messages.** Short feedback after an action, over the screen. Success: centered card with the `alert-ok` background, a check, and one sentence; it closes by itself after 2.6s and waits while the mouse moves over it. Failure: navy bar at the bottom that stays until the person closes it. Both have an X and close with Esc.

**Empty state.** Thin rule on top, a short `title` saying what is missing, one sentence saying when something will appear and, when it makes sense, the action that resolves it ("Novo pedido"). No illustration. Proportional to the space: in a small section, one line is enough.

**Card.** Only when there is a real unit of content that reads on its own (a customer at risk, an alert in the app). Lists of similar things use rows.

**Action menu.** The "⋯" button at the end of a row opens the secondary actions (edit, change role, deactivate). An action the person cannot take appears disabled, with the reason on hover. When a row has a single action, it sits in one discreet button per row.

**Detail on demand.** Whatever explains a number or shows history opens when the person asks: a drawer, "Como chegamos neste número", "Ver itens e histórico".

**Reading steps.** In triage, a vertical list with the four steps (reading, identifying the type, finding the customer, building the draft). A finished step has a green dot, the current one a blue dot, the next ones a gray dot.

**Uncertain field.** In a draft created by the AI, an item that needs review gets an `accent-tint` background and a sentence saying why ("vendido em rolo; confira a quantidade em metros").

**Offline (app).** Navy strip at the top: "Sem conexão · mostrando dados de 19/11, 14:02".

## Do's and Don'ts

**Do**

- Start each screen from the question it answers and make the answer larger than the rest.
- Use space before using a rule, and a rule before using a box.
- Keep orange on a single button per screen, except when the same main action repeats on each row of a list ("Decidir").
- Show the "Atualizado em" badge next to every number that comes from the ERP.
- Use the fixed status names and show each one as dot + word.
- Keep the breakdown of a number one click away.
- Keep AA contrast (4.5:1 for normal text) in every combination.

**Don't**

- Don't use orange as a text color, or for thin icons, on a light background.
- Don't center work content.
- Don't put a shadow on something that does not float.
- Don't use a decorative icon next to every title.
- Don't create a new order status or a synonym for an existing one.
- Don't let AI text become an order or contract without a clear confirm button.
- Don't write provisional deadlines and limits directly into the layout.
- Don't use catchphrases or text that sounds like an ad.
- Don't use colors, fonts, illustrations, or textures outside the client's brand guide.
- Don't crowd the screen with features. A new feature comes in only after it is agreed with the PM.
- Don't show the technical mechanism when stating the effect is enough.

### Review checklist

Before calling a screen done, answer:

1. Is the next action clear within 3 seconds?
2. Can it be read without effort, numbers included?
3. Does the identity show without competing with the task?
4. Does it work with little content (empty list, loading) and with a lot (50 items, a long name)?
5. Does it stay coherent on mobile?
6. Does every ERP number have the "Atualizado em" badge?
7. Does whatever came from the AI appear as a draft, with a clear confirm button?

## Evolving the system

1. Change one piece at a time and name the token or component (`{components.tag}`, `{colors.accent}`).
2. Component variants become their own entries in `components` (`-disabled`, `-entry`).
3. In screens, always use the token, never a raw color code or size.
4. Before creating a component, look for an existing one that solves it. If there is none, it is defined first and only then goes to the screen.
5. Color or font changes must respect the client's brand guide; when in doubt, ask the PM.

## Open points

- Values that depend on the client: approval validity (3 business days), contract notice (30 days ahead), region split (by state), meters per cable roll, and the first-access and "esqueci minha senha" flows. All of them live in configuration, outside the layout.
- Dark mode: out of scope.
- Native mobile components (date picker, share, system notifications) follow the Android and iPhone defaults and are not redesigned.
- Dashboard charts: chart colors and drawing are not yet fixed as tokens; for now, navy bars with the current month in orange.
