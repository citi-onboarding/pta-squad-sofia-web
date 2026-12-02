## Purpose

Lets people sign in to the DistriLux portal, keeps them signed in only while
they use it, and shows each role only the pages it may open.

## ADDED Requirements

### Requirement: Sign-in

A person with valid credentials SHALL enter the portal and reach the page they
asked for, or the home of their role. Refused credentials MUST be answered
without telling whether the email has an account.

#### Scenario: Right credentials

- **WHEN** a person signs in with valid credentials
- **THEN** the home of their role is shown

#### Scenario: Back to the requested page

- **WHEN** a person without a session opens `/pedidos` and then signs in
- **THEN** they return to `/pedidos`

#### Scenario: Wrong credentials

- **WHEN** the API refuses the credentials with `401`
- **THEN** "E-mail ou senha incorretos." is shown, the password is erased, and the email stays

#### Scenario: Service unavailable

- **WHEN** sign-in fails with `400`, `429`, `500`, no network, or an unexpected response
- **THEN** "Não foi possível entrar agora." with "Tente de novo em instantes." is shown and no attempt is counted

#### Scenario: Invalid email

- **WHEN** the email is not valid
- **THEN** the message is shown in the email field and the API is not called

#### Scenario: Empty password

- **WHEN** the password is empty
- **THEN** "Digite a sua senha." is shown in the password field and the API is not called

#### Scenario: Sign-in page with an open session

- **WHEN** a signed-in person opens `/entrar`
- **THEN** the home of their role is shown

#### Scenario: Password kept while the service is unavailable

- **WHEN** sign-in fails for a reason other than refused credentials
- **THEN** the email and the password stay in the fields

#### Scenario: One sign-in at a time

- **WHEN** the person submits again before the API answers
- **THEN** the API is called once

#### Scenario: New attempt

- **WHEN** the person submits valid fields while a message is shown
- **THEN** that message leaves the page until the result is known

#### Scenario: Focus after an error

- **WHEN** a field is not valid or the credentials are refused
- **THEN** the focus goes to the first field to fix, or to the password when refused

#### Scenario: Back button after signing in

- **WHEN** a person signs in
- **THEN** the sign-in page does not stay in the history

#### Scenario: Requested page outside the portal

- **WHEN** the page kept for after signing in is another site, such as `//example.com`, or the sign-in page
- **THEN** the home is shown

#### Scenario: Nothing typed in the URL

- **WHEN** the form is submitted, even before the portal finishes loading
- **THEN** the email and the password never go to the URL

#### Scenario: Sign-in page while the session is restored

- **WHEN** `/entrar` is reloaded with a stored session
- **THEN** the form is shown only when the renewal is refused, and the home is shown when it is accepted

#### Scenario: Messages of the sign-in page

- **WHEN** the sign-in page shows a message
- **THEN** it is a box with an icon, a title, and a sentence when there is one: the expired session in the information tone with a clock; wrong credentials in the attention tone, with nothing about attempts; too many attempts in the error tone with a clock, no time, and the button still active; an unavailable service in the error tone

#### Scenario: Show the password

- **WHEN** the person presses "Mostrar" inside the password field, with the mouse or the keyboard
- **THEN** the password is shown and the button says "Ocultar"; pressing it again hides it, and neither sends the form

### Requirement: Too many attempts

The portal SHALL count consecutive refusals of the same email in the tab and,
from the fifth, show "Muitas tentativas." with "Aguarde 15 minutos e tente de novo."
for 15 minutes. It MUST store only a SHA-256 hash of the normalized email, the
count, and the time of the fifth refusal.

#### Scenario: Fifth refusal

- **WHEN** the same email is refused five times in a row
- **THEN** the too-many-attempts message is shown, without telling whether the email has an account

#### Scenario: No hint about the email

- **WHEN** a locked account and a wrong password are refused fewer than five times in the tab
- **THEN** both show the same message

#### Scenario: Success clears the count

- **WHEN** two refusals are followed by a successful sign-in
- **THEN** the count is zero

#### Scenario: Fifteen minutes clear the count

- **WHEN** 15 minutes pass after the fifth refusal and the email is refused again
- **THEN** "E-mail ou senha incorretos." is shown and the count is one

#### Scenario: Exactly fifteen minutes

- **WHEN** exactly 15 minutes pass after the fifth refusal and the email is refused again
- **THEN** the count is one

#### Scenario: Message open for fifteen minutes

- **WHEN** the too-many-attempts message is still shown 15 minutes after the fifth refusal
- **THEN** the message leaves the page, without calling the API

#### Scenario: Count after a reload

- **WHEN** the page is reloaded after four refusals and the same email is refused again
- **THEN** the too-many-attempts message is shown

#### Scenario: Corrupted count

- **WHEN** the stored count is malformed and an email is refused
- **THEN** the stored count is ignored and the count is one

#### Scenario: Another email

- **WHEN** a different email is refused
- **THEN** the count restarts for that email

#### Scenario: Same email written differently

- **WHEN** the email is typed with other letter case or surrounding spaces
- **THEN** it counts as the same email

#### Scenario: Attempts during the message

- **WHEN** the person tries again while the message is shown
- **THEN** the API is called, a refusal keeps the message and its time, and a success signs in

#### Scenario: Only the hash is stored

- **WHEN** a refusal is counted
- **THEN** the stored data has only the hash, the count, and the time of the fifth refusal

#### Scenario: Hash unavailable

- **WHEN** the browser cannot compute SHA-256
- **THEN** nothing is counted or stored, and sign-in works

### Requirement: Where the session is kept

The access token MUST exist only in memory. The refresh token and its expiry
SHALL be kept only in the tab's session storage, under `distrilux.session`.

#### Scenario: Storage after signing in

- **WHEN** a person signs in
- **THEN** no browser storage has the access token, only session storage has the refresh token, and local storage and cookies are empty

#### Scenario: Invalid stored session

- **WHEN** the stored session is malformed or its expiry has passed
- **THEN** it is removed and the person is treated as signed out

#### Scenario: Stored token the API would never accept

- **WHEN** the stored refresh token is empty or longer than 512 characters
- **THEN** the stored session is removed and the person is treated as signed out

#### Scenario: Session storage blocked

- **WHEN** the browser does not allow session storage
- **THEN** the person can sign in, the session lasts until the page is reloaded, and refusals are not counted

#### Scenario: Reload

- **WHEN** the page is reloaded with a stored session
- **THEN** the session is renewed and the person stays on the same page

#### Scenario: New tab

- **WHEN** the portal is opened in a new tab
- **THEN** the new tab shows the sign-in page

### Requirement: Renewal on demand

Every API call with a session SHALL carry the access token. The session SHALL be
renewed only when a call or a reload needs it, when the access token has less
than 30 seconds left, and by a single renewal shared by every caller.

#### Scenario: Token on every call

- **WHEN** a signed-in person's page calls the API
- **THEN** the call carries the access token

#### Scenario: Call without a session

- **WHEN** the API is called without a session
- **THEN** the call carries no token and nothing is renewed

#### Scenario: About to expire

- **WHEN** the access token has 20 seconds left and a page calls the API
- **THEN** the session is renewed first and the call carries the new token

#### Scenario: Enough time left

- **WHEN** the access token has 30 seconds or more left
- **THEN** the call does not renew the session

#### Scenario: Simultaneous calls

- **WHEN** three calls need a renewal at the same time
- **THEN** the session is renewed once and the three calls carry the new token

#### Scenario: Clock ahead of the server's

- **WHEN** the computer's clock makes every new token look expired
- **THEN** each call renews the session at most once and uses the renewed token

#### Scenario: Person changed in the renewal

- **WHEN** a renewal answers another role for the person
- **THEN** the cached queries are erased before the new role is used

#### Scenario: Same role in the renewal

- **WHEN** a renewal answers the same role for the person
- **THEN** the cached queries are kept

#### Scenario: Renewal with blocked storage

- **WHEN** the browser does not allow session storage and the access token expires
- **THEN** the session is renewed from memory

#### Scenario: No timer

- **WHEN** the portal stays open for 20 minutes without calls
- **THEN** the session is not renewed

#### Scenario: Connection back

- **WHEN** the connection comes back while a page with old data is open
- **THEN** the page does not call the API by itself, and the session is not renewed

#### Scenario: Renewal unavailable

- **WHEN** a renewal fails with `429`, `500`, no network, or an unexpected response
- **THEN** the session is kept, the failure is reported to the caller, and a new attempt can renew

#### Scenario: Reload while the service is unavailable

- **WHEN** the page is reloaded and the renewal fails for a reason other than `401`
- **THEN** the stored session is kept, and "Tentar de novo" and "Sair" are offered

### Requirement: Session end

A renewal refused with `401` SHALL end the session. A `401` on any other call
SHALL end it only when the current-user route also refuses the current token
and a renewal is then refused too.
Ending a session MUST erase the session and every cached query, and lead to the
sign-in page with "Sua sessão expirou" and "Entre de novo para continuar.", keeping
the page the person was on without personal data in the URL.

#### Scenario: Renewal refused

- **WHEN** the renewal answers `401`
- **THEN** the session and the cached queries are erased and the sign-in page shows the expired-session message

#### Scenario: Revoked session

- **WHEN** a call, the current-user route, and then the renewal answer `401`
- **THEN** the session ends as if the renewal had been refused

#### Scenario: Refused token of a valid session

- **WHEN** a call and the current-user route answer `401` but the renewal is accepted
- **THEN** the session is kept with the new tokens

#### Scenario: Late answer to an old token

- **WHEN** a call answers `401` but the current-user route accepts the current token
- **THEN** the session is kept

#### Scenario: Check unavailable

- **WHEN** a call answers `401` and the current-user route, or the renewal after it, fails for another reason
- **THEN** the session is kept

#### Scenario: Unexpected answer to the check

- **WHEN** the current-user route answers in an unexpected format
- **THEN** the session is kept and the failed call's error carries nothing from that answer

#### Scenario: Several refused calls

- **WHEN** several calls answer `401` at the same time
- **THEN** the current-user route is asked once

#### Scenario: Answer from a previous session

- **WHEN** a renewal or a check started in a session finishes after that session ended
- **THEN** it changes nothing in the session that came next

### Requirement: Sign-out

Signing out SHALL wait for a renewal in progress, revoke the session in the API
with the refresh token, and erase the session and every cached query, even when
the API call fails. The person SHALL reach the sign-in page.

#### Scenario: Sign-out

- **WHEN** a person signs out
- **THEN** the API receives the refresh token, the session and the cached queries are erased, and the sign-in page is shown without the expired-session message

#### Scenario: Sign-out from the layout

- **WHEN** the person presses "Sair" in the sidebar or in the account
- **THEN** everything in "Sign-out" happens

#### Scenario: Page not kept on sign-out

- **WHEN** a person signs out from a page
- **THEN** the next person to sign in is not taken to that page

#### Scenario: Page not kept on sign-out after a failed restore

- **WHEN** a reload could not renew the session and the person signs out
- **THEN** the next person to sign in is not taken to that page

#### Scenario: Sign-out during a renewal

- **WHEN** a person signs out while a renewal is in progress
- **THEN** the session is revoked with the renewed refresh token and stays erased

#### Scenario: Renewal refused during sign-out

- **WHEN** a renewal in progress is refused while the person signs out
- **THEN** the session is erased and the sign-in page has no expired-session message

#### Scenario: Calls during sign-out

- **WHEN** a page calls the API while the person signs out
- **THEN** the call carries no token and nothing is renewed

#### Scenario: Sign-out twice

- **WHEN** the person asks to sign out twice
- **THEN** the API is called once

#### Scenario: Sign-out after a failed restore

- **WHEN** a reload could not renew the session and the person signs out
- **THEN** the stored session is revoked and erased

#### Scenario: Sign-in over another session

- **WHEN** a person signs in where another session was kept
- **THEN** the cached queries are erased before the new person is shown

#### Scenario: Sign-out fails in the API

- **WHEN** the API answers an error or cannot be reached
- **THEN** the session and the cached queries are erased anyway

#### Scenario: Back button

- **WHEN** a person signs out and presses back
- **THEN** the sign-in page is still shown

#### Scenario: Next person

- **WHEN** one person signs out and another signs in
- **THEN** no data from the first person is shown, even from calls still in progress

### Requirement: No tokens in errors

An unexpected response to sign-in or renewal MUST NOT carry its body to whoever
handles or reports the error.

#### Scenario: Unexpected sign-in or renewal response

- **WHEN** the API answers sign-in or renewal with tokens in an unexpected format
- **THEN** the resulting error has no response body and no token

### Requirement: Access by role

Every internal route SHALL declare the roles that may open it in a single map.
Without a session, any internal address MUST lead to sign-in. A role that is not
allowed MUST see "Você não tem acesso a esta página" at the same address.

#### Scenario: No session

- **WHEN** a person without a session opens `/clientes`
- **THEN** the sign-in page is shown

#### Scenario: Roles of each route

- **WHEN** each of the four roles opens each route of the map
- **THEN** `/`, `/sem-acesso` allow every role; `/clientes`, `/clientes/:code` allow seller, sales manager, and finance; `/pedidos/novo`, `/pedidos`, `/pedidos/:id` allow seller and sales manager; `/aprovacoes` allows finance; `/painel` allows sales manager and finance; `/contratos` allows sales manager

#### Scenario: Wrong role

- **WHEN** a seller opens `/painel` or `/contratos`
- **THEN** "Você não tem acesso a esta página" is shown at the same address, with a way back to the home

#### Scenario: Finance does not create orders

- **WHEN** finance opens `/pedidos/novo`
- **THEN** "Você não tem acesso a esta página" is shown

#### Scenario: Route without a screen yet

- **WHEN** an allowed role opens a route of the map whose screen does not exist
- **THEN** "Esta página ainda não está disponível" is shown

#### Scenario: Wrong role on a route without a screen

- **WHEN** a role that is not allowed opens a route of the map whose screen does not exist
- **THEN** "Você não tem acesso a esta página" is shown

#### Scenario: Way back to the home

- **WHEN** the no-access or the not-available page is shown
- **THEN** "Voltar para a tela inicial" leads to the home

#### Scenario: Role changed while on the page

- **WHEN** a renewal answers a role that may not open the current page
- **THEN** "Você não tem acesso a esta página" is shown at once

#### Scenario: Open page when the role changes

- **WHEN** a renewal answers another role that may also open the current page
- **THEN** the page starts again, and nothing read with the previous role stays on it

#### Scenario: Open page when the role is the same

- **WHEN** a renewal answers the same role
- **THEN** the page keeps what the person was doing

#### Scenario: Who is signed in

- **WHEN** a page needs to know who is signed in
- **THEN** it receives the person from the app, without another call to the API

#### Scenario: Whole address kept

- **WHEN** a person without a session opens an address with a search and a hash
- **THEN** the whole address is kept for after signing in, outside the URL of the sign-in page

#### Scenario: Session being restored

- **WHEN** a page is reloaded and the renewal has not finished
- **THEN** neither the page nor the sign-in page is shown yet

### Requirement: Menu by role

The menu SHALL list only the routes of the map that the role may open and whose
screen is ready. Dashboard and Contracts stay out of it until Sprint 3, and the
administrator has no menu items.

#### Scenario: Items of each role

- **WHEN** every screen of the map except Dashboard and Contracts is ready
- **THEN** the seller and the sales manager see Clientes and Meus pedidos, finance sees Clientes and Aprovações, and the administrator sees none

#### Scenario: New order

- **WHEN** the new order screen is ready
- **THEN** only the seller and the sales manager see "Novo pedido"

#### Scenario: Screens not ready

- **WHEN** no screen is ready
- **THEN** the menu is empty for every role

### Requirement: Sign-in accessibility

The sign-in and no-access pages SHALL be usable with the keyboard alone and have
no automatically detectable accessibility violations.

#### Scenario: Accessible pages

- **WHEN** the sign-in and no-access pages are checked
- **THEN** no violation is found and every action works with the keyboard
