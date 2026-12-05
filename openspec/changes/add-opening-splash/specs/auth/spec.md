## ADDED Requirements

### Requirement: Opening before the sign-in page

The first time a tab opens the sign-in page, the portal SHALL show the DistriLux
logo turning into the sign-in page for at most 2.5 seconds and then the sign-in
page with the focus in the email field. A click, Enter, Space, Esc, or "Pular"
SHALL end it at once. It SHALL NOT run again in the same tab, and SHALL NOT run
with `prefers-reduced-motion: reduce`. The form SHALL stay on the page behind it,
and the opening MUST NOT hold the focus.

#### Scenario: First time

- **WHEN** a new tab opens `/entrar`
- **THEN** the opening appears and, within 2.5 s, the sign-in page appears with the focus in the email field

#### Scenario: Skip

- **WHEN** the opening is running and the person clicks or presses Enter, Space, or Esc
- **THEN** the sign-in page appears at once

#### Scenario: Once per tab

- **WHEN** the opening already ran and the person reloads or returns to `/entrar`
- **THEN** the sign-in page appears directly

#### Scenario: Reduced motion

- **WHEN** the system asks for reduced motion
- **THEN** the sign-in page appears directly

#### Scenario: Accessibility

- **WHEN** the opening is on screen
- **THEN** axe finds no violation and the focus stays in the email field

### Requirement: Sign-in drawing answers the fields

The sign-in page SHALL show the bolt of the client's logo inside the ball. A field
with something typed SHALL fill half of the bolt and light its stretch of the
conductor line, whatever was typed. The page MUST NOT keep the password in any
state; the form SHALL report only whether each field is empty.

#### Scenario: Email typed

- **WHEN** the person types in the email field
- **THEN** the lower half of the bolt fills and the line to the email field turns orange

#### Scenario: Both fields typed

- **WHEN** both fields have something typed
- **THEN** the bolt is full and the whole line, down to the button, is orange

#### Scenario: Refused password

- **WHEN** the sign-in is refused and the password field is emptied
- **THEN** the password's half of the bolt empties
