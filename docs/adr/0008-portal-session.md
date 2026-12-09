---
title: ADR-0008
status: proposed
date: 2026-12-01
owners: [giovannareis7]
tags: [security, authentication, session, routing]
supersedes: null
superseded_by: null
---

# 0008: Portal session in memory and session storage, renewed on demand

## Context

The portal needs to keep people signed in across pages and reloads, and to end
the session after 8 hours without use (RN-26). The API issues an access token of
15 minutes and a refresh token, replaces both on every renewal, and measures use
by the renewals (API ADR-0003). Every screen of the portal depends on how the
session is kept, renewed, and ended.

## Decision

- The access token exists only in memory. The refresh token and its expiry stay
  in the tab's `sessionStorage` (`distrilux.session`). No token goes to
  `localStorage`, a cookie created by the portal, a URL, a log, or an error
  report.
- The session is renewed only when a call or a reload needs it, never on a
  timer, and by one renewal shared by every caller. Screens must not poll.
- Getting the window's focus back is real use, so a query may read again then. The
  connection coming back is not: the query client never reads again because of it
  (`refetchOnReconnect: false`).
- Sign-in, renewal, logout, and the current-user check use a client without the
  session hooks, created only for the session. Every screen receives the one
  session-aware client.
- A `401` from the renewal ends the session. A `401` from another call ends it
  only when `/me` also refuses the current token and a renewal is then refused.
  Network errors, `429`, and `500` keep it. The card asked to end the session on
  a `401` from any call; this difference was approved by Sofia (PM) on
  2026-12-02.
- Sign-out waits for a renewal in progress and clears the session and the query
  cache even when the API call fails. The query client lives where ending a
  session can reach it.
- Sign-in does not use a mutation cache, and unexpected sign-in and renewal
  responses become errors without a body.
- Refused sign-ins are counted in `sessionStorage` (`distrilux.login-attempts`)
  with only a SHA-256 of the normalized email, the count, and the time of the
  fifth refusal. Without SHA-256, nothing is counted or stored. The API is what
  locks.
- One map declares the roles of every route; the route protection and the menu
  read it. The API checks every call again.
- CI runs the end-to-end tests with the API simulated in the browser. The real
  integration is checked locally.

## Consequences

### Positive

- Closing the tab normally ends the session on that device, and an idle portal
  cannot keep itself signed in.
- A late `401` does not sign out a valid session.
- The next person never sees the previous person's data.

### Negative

- A duplicated or reopened tab copies `sessionStorage`; the tabs share a refresh
  token and can sign each other out.
- A reload or a timeout during a renewal can lose the new tokens, and the person
  signs in again.
- With a computer clock far behind the server's, calls in progress can fail once
  before the session is renewed.
- The session can end up to about 15 minutes before 8 hours without calls.
- The fifth refusal counted by the portal may not be the one that locks in the
  API.
- A refused call costs one extra request to `/me`, and a renewal when it is
  refused too.
- The simulated API in CI does not notice a change in the real one.
- Where the browser blocks `sessionStorage`, a reload asks to sign in again and
  refusals are not counted.

## Alternatives considered

### Refresh token in localStorage

Survives closing the browser and is shared by every tab, so a session stays
behind on a shared computer.

### Session cookie

The API uses bearer tokens for the web and the mobile app (API ADR-0003).

### Renewal on a timer

Simpler for the screens, but keeps an abandoned portal signed in forever.

### Ending the session on any 401

Simpler, but a late answer to the previous token signs out a valid session.

## References

- PRD v2.0: US-001, RN-26
- API ADR-0003: opaque access and refresh tokens stored as hashes
- OpenSpec change: `openspec/changes/add-sign-in-and-route-access/`
