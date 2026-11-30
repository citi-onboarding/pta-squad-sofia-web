---
title: ADR-0007
status: proposed
date: 2026-11-28
owners: [Luiz Fernando]
tags: [design-system, ui, accessibility, web, app]
supersedes: null
superseded_by: null
---

# 0007: Own design system with the DistriLux identity

## Context

TEC-04 in PRD v2.0 asks for a chosen design system, recorded in an ADR and described in `DESIGN.md`, with base tokens and components in the web and the app, and one prototype screen redone by 30/11.

Earlier decisions that apply:

- **Client identity** (client's technical answers, 25/11): navy `#11243B` as the main color, orange `#F5A623` as the highlight, always with dark text on top, graphite `#334155` for text, and `#F5F7FA` for the background. Manrope for titles and Inter for the interface. The logo goes on sign-in, in the portal header, and in the app.
- **Accessibility** (PRD non-functional requirements): labels, keyboard navigation, and AA contrast in the portal.
- **Mobile** (PRD): customer search and order building at 390px with no horizontal scrolling.
- **Prototype goal** (handoff meeting notes, 28/11): an easy-to-use solution that works and is intuitive, without crowding it with features.

The client's prototype has the features, but it is hard to use and has gaps. The squad is free to redesign the screens.

## Decision

1. **Own design system, described in `DESIGN.md`** (open DESIGN.md format: tokens in YAML and the reasoning in prose). It is the single source of the portal's and the app's visual layer. A new component reaches the screens only after it is in `DESIGN.md`.
2. **Visual direction:** Swiss design principles (12-column grid, left alignment, hierarchy by size, rules instead of boxes) with restraint (one highlight per screen, space as structure, calm controls). Two rhythms: entry and decision screens with a 64px title; work screens with a 40px title and a compact hierarchy.
3. **Orange rule:** never as text on a light background (2.0:1 contrast). It appears on the main action button, once per screen, and on shapes (the circle in the navy field, the count square). A list may repeat the same main action on each row, like "Decidir" on the orders waiting for the finance decision. The fixed "Novo pedido" button in the sidebar uses navy, because it is on every screen.
4. **Status always as dot + word**, with the PRD's 11 names fixed on every screen, in six tones: neutral, in progress, ok, attention, error, and closed. Green only on Faturado, the end of the order.
5. **Implementation:** on the web, the tokens become the Tailwind v4 theme the boilerplate already uses; in the app, the NativeWind theme. No third-party visual library. For accessible dialog, menu, and drawer behavior, an unstyled primitives library may come in, to be decided in T-TEC04.2.
6. **Visual references:** the "DistriLux Design System" page (tokens, guide, and components with live previews) and the navigable prototype use the same CSS. A token change applies to both.
7. The client lists navy for "menus". The portal sidebar is white, with the active item and the "Novo pedido" button in navy, and the app's tab bar is navy. People spend the day in lists and forms, so a white sidebar keeps their attention on the content while navy still marks where they are.
8. The client lists orange for "main actions and alerts". Attention alerts use the cream derived from orange, with navy text, and the orange goes on the status dot. Orange text on a light background has 2.0:1 contrast, below the AA minimum, so in alerts the orange stays in the background and the dot.

## Consequences

### Positive

- One place defines color, type, spacing, and components; new screens come out consistent without depending on one person.
- Contrast, keyboard, and 390px become system rules, checked from the first screen. The prototype passed axe (WCAG 2 A and AA) on every screen and profile and does not scroll horizontally in search and new order at 390px.
- Values that depend on the client (approval validity, contract notice, upload limits) live in configuration, outside the layout.

### Negative

- Own components take more implementation work than a ready-made library; T-TEC04.2 and T-TEC04.3 need time for it.
- `DESIGN.md`, the design system page, and the code have to move together; whoever changes a token changes it in all three.

## Alternatives considered

### Ready-made visual library (Material UI, Ant Design)

Faster to start, but it imposes a look that clashes with the client's identity and the orange rule, and it weighs on the app. Not chosen.

### Following the client prototype's look

It kept the features, but both the client and the PM pointed out that it is hard to use. The prototype serves as the list of what must exist; the visual layer is new.

## References

- `DESIGN.md` (root of this repository)
- PRD v2.0, TEC-04 and non-functional requirements
- Client's technical answers, 25/11/2026, item 1 (visual identity)
- Flow guide for the portal and app, 28/11/2026
- Prototype handoff meeting notes, 28/11/2026
