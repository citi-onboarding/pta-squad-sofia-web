## Purpose

Gives every page of the web portal the same surrounding layout, which only
people who signed in reach.

## ADDED Requirements

### Requirement: Sign-in before the application layout

The application layout and the pages inside it, the not-found page included,
SHALL be reached only with a session. Without one, the portal MUST show the
sign-in page first, outside the layout, and the requested page after signing in.

#### Scenario: Home page inside the layout after signing in

- **WHEN** a signed-in person opens the home page
- **THEN** the page is shown inside the application layout

#### Scenario: Sign-in page outside the layout

- **WHEN** a person without a session opens the portal
- **THEN** the sign-in page is shown without the application layout

#### Scenario: Layout not shown without a session

- **WHEN** a page is reloaded and the session is being restored, or could not be
- **THEN** the application layout is not shown

#### Scenario: No access inside the layout

- **WHEN** a role that is not allowed opens a route of the map
- **THEN** the no-access page is shown inside the application layout

#### Scenario: Development showcase

- **WHEN** a person without a session opens `/design-system`
- **THEN** the showcase is shown in development, and the sign-in page in production

#### Scenario: Unknown route with a session

- **WHEN** a signed-in person opens a route that does not exist
- **THEN** the not-found page is shown inside the application layout

#### Scenario: Unknown route without a session

- **WHEN** a person without a session opens a route that does not exist
- **THEN** the sign-in page is shown, and the not-found page after signing in

### Requirement: Portal layout

From 760px the layout SHALL have a sidebar with the logo, "Novo pedido", the
menu of the role, the "Atualizado em" badge, and the name, the profile, and
"Sair" of who is signed in. Below 760px, a thin top strip SHALL have the logo
and an account button, the badge SHALL be in one line right below it, and a tab
bar at the bottom SHALL have only the menu of the role.

#### Scenario: Sidebar

- **WHEN** a signed-in person opens the portal at 760px or more
- **THEN** the sidebar has everything above, and neither the top strip nor the tab bar is shown

#### Scenario: Top strip

- **WHEN** a signed-in person opens the portal below 760px
- **THEN** the sidebar is not shown, the top strip has the logo and the account button with the person's initial, and the badge is in one line right below it

#### Scenario: Account

- **WHEN** the person presses the account button
- **THEN** their name, their profile, and "Sair" are shown, and Esc closes them and returns the focus to the button

#### Scenario: Tab bar

- **WHEN** a signed-in person whose role has menu items opens the portal below 760px
- **THEN** the tab bar has only those items, with "Novo pedido" in the middle for who has it, and the page does not scroll sideways

#### Scenario: Role without menu items

- **WHEN** the role has no menu items
- **THEN** no tab bar is shown

#### Scenario: Current page

- **WHEN** the person is on a page of the menu or inside it
- **THEN** only that item is marked as the current page, and "Meus pedidos" is not marked on "Novo pedido"

#### Scenario: Badge read once

- **WHEN** the layout is shown
- **THEN** the time of the last synchronization is read once for both places

#### Scenario: Time of the synchronization unavailable

- **WHEN** the time cannot be read
- **THEN** the badge says "Atualizado em: sem informação" and the layout keeps working

### Requirement: Home and reserved pages

The portal SHALL have a simple home for each role, and reserved pages for the
dashboard and the contracts.

#### Scenario: Home of each role

- **WHEN** each role opens the home
- **THEN** it shows the profile, a sentence for that role, and the state of the API

#### Scenario: Reserved pages

- **WHEN** an allowed role opens `/painel` or `/contratos`
- **THEN** the reserved page says that its contents are not available yet
