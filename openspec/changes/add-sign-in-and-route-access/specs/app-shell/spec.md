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
