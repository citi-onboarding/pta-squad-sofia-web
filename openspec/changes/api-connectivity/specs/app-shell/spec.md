## Purpose

Gives every page of the web portal the same surrounding layout and a clear
not-found page when the user opens an address that does not exist.

## ADDED Requirements

### Requirement: Shared layout

Every base route SHALL render inside the application layout.

#### Scenario: Home page inside the layout

- **WHEN** the user opens the home page
- **THEN** the page is shown inside the application layout

### Requirement: Not-found page

An unknown route SHALL render the not-found page inside the application layout.

#### Scenario: Unknown route

- **WHEN** the user opens a route that does not exist
- **THEN** the not-found page is shown inside the application layout
