## Purpose

Gives every portal screen the DistriLux identity and the same accessible
interface pieces and order status names, so screens look and behave alike.

## ADDED Requirements

### Requirement: DistriLux identity

The portal SHALL use the colors, fonts, text sizes, spacing, corners, shadow,
focus ring, screen widths, and motion times defined in `DESIGN.md`.

#### Scenario: Values match the design document

- **WHEN** a token value in the code is compared with `DESIGN.md`
- **THEN** both have the same name and value

#### Scenario: Fonts from the project

- **WHEN** a page is opened
- **THEN** titles use Manrope, the rest uses Inter, and no request goes to another server for fonts

#### Scenario: System in dark mode

- **WHEN** the operating system prefers dark mode
- **THEN** the background stays `#F5F7FA` and the text stays readable on every page

#### Scenario: Reduced motion

- **WHEN** the person asked the system for reduced motion
- **THEN** interface changes are instant

#### Scenario: Screen widths

- **WHEN** a piece changes with the width of the screen
- **THEN** it changes only at 760, 1024, or 1200px

#### Scenario: Small label above a number or section

- **WHEN** a text uses the `eyebrow` style
- **THEN** it is in uppercase

#### Scenario: Page width names

- **WHEN** an existing page is opened after the spacing tokens are added
- **THEN** its content keeps a readable width

### Requirement: Button

The portal SHALL offer the primary, navy, secondary, and danger buttons and the
large size, with default, focus, pressed, disabled, and loading states.

#### Scenario: Variants

- **WHEN** a primary, navy, secondary, or danger button is shown
- **THEN** its background and text are the ones in `DESIGN.md`

#### Scenario: Primary contrast

- **WHEN** a primary button is shown
- **THEN** its text is navy `#11243B`, never orange

#### Scenario: Pressed

- **WHEN** the person presses a button
- **THEN** it shrinks to 97%

#### Scenario: Loading

- **WHEN** a button is loading
- **THEN** activating it does nothing and its text says what is happening

#### Scenario: Disabled with a reason

- **WHEN** a button is disabled with a reason
- **THEN** the reason is shown near it, is announced by screen readers, and activating it does nothing

### Requirement: Text field

The portal SHALL offer a text field with an always visible label, help text,
and error message.

#### Scenario: Visible label

- **WHEN** a field is shown
- **THEN** its visible label is linked to it

#### Scenario: Accessible descriptions

- **WHEN** a field has help text and an error
- **THEN** both are announced with the field and the field is announced as invalid

#### Scenario: Error appearance

- **WHEN** a field has an error
- **THEN** it has a red border and the error sentence

#### Scenario: Disabled field

- **WHEN** a field is disabled
- **THEN** it has the `fill` background and gray text

#### Scenario: Typed text on mobile

- **WHEN** the screen is 390px wide
- **THEN** the typed text is at least 16px

### Requirement: Data table

The portal SHALL offer a table without a box, with text on the left and values
on the right, that shows at most 50 rows.

#### Scenario: Value column

- **WHEN** a column holds values
- **THEN** it is right-aligned with figures of the same width

#### Scenario: More than 50 rows

- **WHEN** the table receives 51 rows
- **THEN** it shows the first 50 and asks the person to refine the search

#### Scenario: Secondary columns

- **WHEN** the screen is narrower than 1024px
- **THEN** the secondary columns are hidden

#### Scenario: Row that opens a detail

- **WHEN** the person clicks anywhere on the row or presses Enter on it
- **THEN** the screen is told once which row was chosen

#### Scenario: Row chosen twice by accident

- **WHEN** the person double-clicks the row or holds Enter on it
- **THEN** the screen is told once

#### Scenario: Control inside a row

- **WHEN** the person uses a button, link, expandable part, or other focusable element inside a row
- **THEN** only that element acts, and the row does not open

#### Scenario: Main column

- **WHEN** the first column is marked as secondary
- **THEN** it stays visible at every width, so the row can still be opened by keyboard

#### Scenario: Value on a narrow screen

- **WHEN** the table is shown at 320 or 390px
- **THEN** each value stays on one line

#### Scenario: Table wider than the screen

- **WHEN** the main column, the status, and the value do not fit, as at 320px
- **THEN** the main column keeps at least 96px and the table scrolls sideways inside its own area, while the page does not

#### Scenario: Table that fits

- **WHEN** the table fits the screen, as at 390px
- **THEN** it does not scroll sideways

#### Scenario: Loading

- **WHEN** the data is loading
- **THEN** the table shows gray blocks in the shape of the rows

#### Scenario: Empty

- **WHEN** there are no rows
- **THEN** the table shows the empty state with the given text

### Requirement: Fixed name and tone per status

The portal SHALL show each order status as a colored dot and a word, never by
color alone, with the name and tone below.

| Status             | Name                     | Tone      |
| ------------------ | ------------------------ | --------- |
| `DRAFT`            | Rascunho                 | neutral   |
| `SENDING`          | Enviando                 | info      |
| `SENT_TO_ERP`      | Enviado ao ERP           | info      |
| `INVOICED`         | Faturado                 | ok        |
| `SEND_ERROR`       | Erro de envio            | error     |
| `REJECTED_BY_ERP`  | Recusado pelo ERP        | error     |
| `CREDIT_BLOCKED`   | Bloqueado por crédito    | attention |
| `AWAITING_FINANCE` | Aguardando financeiro    | attention |
| `APPROVED`         | Aprovado                 | info      |
| `REFUSED`          | Recusado pelo financeiro | error     |
| `CANCELLED`        | Cancelado                | closed    |

#### Scenario: Each known status

- **WHEN** a screen shows any of the 11 statuses
- **THEN** it shows the dot in the tone and the name from the table

#### Scenario: Refused by finance

- **WHEN** a screen shows `REFUSED`
- **THEN** the word is "Recusado pelo financeiro"

#### Scenario: Attention text is not orange

- **WHEN** a screen shows `CREDIT_BLOCKED` or `AWAITING_FINANCE`
- **THEN** the dot is orange and the word is in the dark attention text color

### Requirement: Unknown status does not break the screen

The portal SHALL keep the screen working when it receives a status outside the
11, and SHALL record the problem.

#### Scenario: New status sent by the API

- **WHEN** a screen receives the status `ON_HOLD`
- **THEN** it shows `ON_HOLD` in the neutral tone, the screen keeps working, and the error is recorded once

#### Scenario: Same unknown status on many rows

- **WHEN** a list shows 50 orders with the same unknown status
- **THEN** the error is recorded once for that status

#### Scenario: Name the language already uses

- **WHEN** a screen receives `toString`, `constructor`, or `__proto__` as the status
- **THEN** it is treated as an unknown status

#### Scenario: Empty status

- **WHEN** a screen receives an empty status
- **THEN** it shows "Sem status" in the neutral tone

#### Scenario: Text that is not a code

- **WHEN** the unknown status is not made of up to 40 capital letters and underscores
- **THEN** the record says `invalid`, without the text received

### Requirement: Alert and empty state

The portal SHALL offer a block alert in the attention, error, ok, and
information tones, and an empty state without illustration.

#### Scenario: Alert with an action

- **WHEN** an alert has an action
- **THEN** it shows the icon, the title, one sentence, and the button inside the alert

#### Scenario: Alert text contrast

- **WHEN** an alert is shown in any tone
- **THEN** its background and text are the ones in `DESIGN.md`, and its text has at least 4.5:1 contrast

#### Scenario: Empty state

- **WHEN** a list has nothing to show
- **THEN** it shows a thin rule, a short title, one sentence, and the action when there is one

### Requirement: Page structure

The portal SHALL offer a page header, a section, a tag, and a color field.

#### Scenario: Page header rhythms

- **WHEN** a page header is shown
- **THEN** its title is the page's main heading, in the entry size (64px) or the work size (40px), with the actions on the right

#### Scenario: Optional parts

- **WHEN** a page header or a section has no eyebrow, supporting sentence, or actions
- **THEN** no empty space or element is left for them

#### Scenario: Section

- **WHEN** a section is shown
- **THEN** it opens with a 2px navy rule and the title

#### Scenario: Color field

- **WHEN** a color field is shown
- **THEN** it shows the label and the number in white on navy, and the orange circle is hidden from screen readers

#### Scenario: Long value on a narrow screen

- **WHEN** a color field shows a value up to `R$ 9.999.999,99` at 320px
- **THEN** the number stays whole on one line, inside the block, and out of the orange circle

#### Scenario: Tag

- **WHEN** a value comes from the spreadsheets
- **THEN** a gray tag shows "fonte: planilha"

### Requirement: Message after an action

The portal SHALL show one message at a time after an action, announced to
screen readers.

#### Scenario: Success

- **WHEN** an action succeeds
- **THEN** a centered card appears and closes by itself after 2.6 seconds

#### Scenario: Message over the screen

- **WHEN** a success or failure message is open
- **THEN** it has the shadow of what floats

#### Scenario: Mouse over the success message

- **WHEN** the mouse is over the success message
- **THEN** it does not close, and the time it had left continues when the mouse leaves

#### Scenario: Keyboard on the success message

- **WHEN** the close button of the success message has focus
- **THEN** it does not close, and the time it had left continues when the focus leaves

#### Scenario: Another window

- **WHEN** the browser window loses focus while a success message is open
- **THEN** it does not close until the person returns

#### Scenario: Focus after closing

- **WHEN** the person reaches the message by keyboard and closes it
- **THEN** the focus goes back to where it was

#### Scenario: Name of the message region

- **WHEN** a screen reader lists the regions of the page
- **THEN** the message region is called "Mensagens"

#### Scenario: Announcement

- **WHEN** a message appears, even with the same text as the previous one
- **THEN** screen readers announce success without interrupting and failure immediately

#### Scenario: Another screen

- **WHEN** a message is open and the person changes screens
- **THEN** the message stays open

#### Scenario: Blank message

- **WHEN** a blank text is sent as a message
- **THEN** nothing new is shown and an open message stays as it is

#### Scenario: Appearance

- **WHEN** a message is open
- **THEN** it stays over the page, success in the center on soft green with navy text and failure at the bottom on navy with white text

#### Scenario: Message on a narrow screen

- **WHEN** a message with a long text is open at 390px
- **THEN** it fits the screen and its close button is at least 44 by 44px

#### Scenario: Message with enlarged text

- **WHEN** the text is twice as large on a 320px screen
- **THEN** the start of the message and its close button stay on the screen, and the rest can be scrolled

#### Scenario: Esc held down

- **WHEN** the person keeps Esc pressed after it closes a message
- **THEN** the repeated key presses have no effect on the page until the key is released

#### Scenario: Esc while composing text

- **WHEN** Esc is used to cancel a text composition in a field
- **THEN** the message stays open

#### Scenario: Focus on the close button

- **WHEN** the close button has keyboard focus
- **THEN** it shows a 2px outline, navy on the success card and white on the failure bar

#### Scenario: Esc with something else open

- **WHEN** Esc closes a message while a drawer or dialog is open
- **THEN** that key press is marked as used, so that only the message closes

#### Scenario: Failure

- **WHEN** an action fails
- **THEN** a navy bar appears at the bottom and stays until the person closes it

#### Scenario: Closing

- **WHEN** the person uses the X or Esc
- **THEN** the message closes

#### Scenario: New message

- **WHEN** a message is open and another is shown
- **THEN** the new one replaces it and has its own time

### Requirement: Loading blocks

The portal SHALL show loading content as gray blocks in the shape of the final
content, without shimmer.

#### Scenario: Loading content

- **WHEN** content is loading
- **THEN** gray blocks without animation are shown and are hidden from screen readers

### Requirement: Accessible pieces

Every shared piece SHALL work by keyboard, show focus, meet AA contrast, and
fit a 390px screen.

#### Scenario: Automatic accessibility check

- **WHEN** all pieces and states are checked by axe (WCAG 2 A and AA)
- **THEN** no violation is found

#### Scenario: Visible focus

- **WHEN** the person moves through the pieces with Tab
- **THEN** each one shows a 2px navy outline or the field focus ring

#### Scenario: Narrow screen

- **WHEN** all pieces are shown at 390px
- **THEN** the page has no horizontal scroll

### Requirement: Showcase in development

The portal SHALL offer a page with every piece and state in development, and
SHALL NOT offer it in production.

#### Scenario: Development

- **WHEN** `/design-system` is opened in development
- **THEN** every piece is shown in all its states

#### Scenario: Long text without spaces

- **WHEN** a piece receives a long text without spaces, such as an email address, at 320px
- **THEN** the text wraps and the page has no horizontal scroll

#### Scenario: Production

- **WHEN** `/design-system` is opened in the production build
- **THEN** the not-found page is shown
