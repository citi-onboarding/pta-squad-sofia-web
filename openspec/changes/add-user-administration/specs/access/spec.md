## ADDED Requirements

### Requirement: User administration screen

An administrator MUST be able to list, create, edit, deactivate, and reactivate user
accounts from the "Usuários" screen. The list MUST show name, email, role, ERP seller,
and whether the account is active. Creating or editing a seller MUST require an ERP
seller picked from the ERP sellers list, which shows each seller's customer count and
the account already using it. The messages of `400` and `409` answers MUST be shown to
the administrator; any other failure shows a generic sentence, never the text of the answer. The screen MUST answer "sem acesso" to any other role.

#### Scenario: List the users

- **WHEN** an administrator opens "Usuários"
- **THEN** every account is listed with name, email, role, ERP seller, and status

#### Scenario: Create a seller with an ERP seller

- **WHEN** the administrator creates a seller, picks an ERP seller, and types a temporary password
- **THEN** the account is created, the list shows it, and the temporary password is no longer on the screen

#### Scenario: Seller without ERP seller

- **WHEN** the administrator tries to create or save a seller without an ERP seller
- **THEN** the field shows that the ERP seller is required and the API is not called

#### Scenario: ERP seller already in use

- **WHEN** the administrator opens the ERP seller list
- **THEN** each seller shows its customer count, and a seller used by another account shows that account and cannot be chosen for a different one

#### Scenario: Refused by the API

- **WHEN** the API answers `400` to a create or an edit
- **THEN** the sentences of the answer are shown and the form keeps what was typed, except the password
- **WHEN** the API answers `409`
- **THEN** a sentence in Portuguese says that an account with this email or ERP seller already exists, since the API sends no code and its text is in English

#### Scenario: Deactivate and reactivate

- **WHEN** the administrator chooses to deactivate an active account
- **THEN** a confirmation says that the sessions of the person end, and the API is called only after the administrator confirms; cancelling calls nothing
- **WHEN** the administrator later reactivates the account
- **THEN** it is reactivated at once, with no confirmation, and the list shows the status of each step

#### Scenario: Other roles

- **WHEN** a seller, a sales manager, or finance opens "Usuários"
- **THEN** "sem acesso" is shown and the menu does not offer it

### Requirement: Own account in the list

The administrator MUST NOT be offered a change of their own role or status, nor a
temporary password for themselves. They MAY edit their own name and email.

#### Scenario: Own row

- **WHEN** the administrator opens the editing of their own account
- **THEN** the role and status cannot be changed and no temporary password is offered, while name and email can

### Requirement: Temporary password

An administrator MUST be able to give an account a new temporary password, typed twice. The password MUST follow the password policy before the API
is called. The password MUST be shown only to be typed or copied by the administrator
and MUST NOT remain on the screen after the answer.

#### Scenario: New temporary password

- **WHEN** the administrator gives a user a new temporary password that follows the policy
- **THEN** the screen confirms it and the password field is empty

#### Scenario: Different confirmations

- **WHEN** the two typed passwords differ
- **THEN** the mismatch is shown and the API is not called

#### Scenario: Password outside the policy

- **WHEN** the typed password breaks the policy
- **THEN** the broken rules are listed and the API is not called

### Requirement: Mandatory password change

When the sign-in or the current-user answer says the account must change its password,
the portal MUST send the person to "Trocar senha" and MUST NOT let them open any other
screen until they change it; other calls MUST NOT be made while the change is pending.
The new password MUST follow the policy, MUST be typed twice, and MUST differ from the
current one. After the change, the person MUST reach the home of their role.

#### Scenario: Redirect after sign-in

- **WHEN** a person signs in and the account must change its password
- **THEN** "Trocar senha" is shown instead of the page asked for or the home

#### Scenario: Redirect after reload

- **WHEN** a person with a pending change reloads any page
- **THEN** "Trocar senha" is shown

#### Scenario: Cannot leave

- **WHEN** the person with a pending change opens another address
- **THEN** "Trocar senha" is shown again and the menu offers only signing out

#### Scenario: Change done

- **WHEN** the person changes the password with the right current password and a valid new one
- **THEN** the home of their role is shown and the menu is complete

#### Scenario: Refused change

- **WHEN** the API refuses the change
- **THEN** its message is shown, the passwords are erased, and the person stays on "Trocar senha"

#### Scenario: Cannot read the person again

- **WHEN** the change is accepted but the person cannot be read again
- **THEN** the portal says the password was changed and asks to sign out and in again, instead of sending the person on

### Requirement: Change password for every role

Every signed-in role MUST find "Trocar senha" in its account area (the foot of the sidebar and the account menu of the phone) and MUST be able to change its
own password by typing the current one and the new one twice. The new password MUST
follow the password policy, shown as rules the typed password meets or breaks.

#### Scenario: Voluntary change

- **WHEN** a signed-in person with no pending change opens "Trocar senha" and sends valid passwords
- **THEN** the change is confirmed and the passwords are erased from the fields

#### Scenario: Policy rules

- **WHEN** the person types a new password
- **THEN** each rule of the policy shows whether it is met

#### Scenario: Different confirmations

- **WHEN** the two new passwords differ
- **THEN** the mismatch is shown and the API is not called

### Requirement: User audit screen

An administrator MUST be able to read the most recent user events on the "Auditoria"
screen, newest first, with who did it, who was affected, what happened, and when. Role
and status events MUST show the old and the new value; profile events MUST show only
which fields changed. The screen MUST answer "sem acesso" to any other role.

#### Scenario: Audit list

- **WHEN** an administrator opens "Auditoria"
- **THEN** the events are listed newest first with actor, target, action, and date

#### Scenario: Role and status events

- **WHEN** an event changed a role or a status
- **THEN** the old and the new value are shown

#### Scenario: Profile events

- **WHEN** an event changed the profile
- **THEN** only the names of the changed fields are shown, never their values

#### Scenario: Other roles

- **WHEN** a seller, a sales manager, or finance opens "Auditoria"
- **THEN** "sem acesso" is shown and the menu does not offer it

### Requirement: Administrator menu

The administrator's menu MUST list "Usuários" first and "Auditoria" last, with the items
of S3-09 ("Carga do histórico", "Sincronização com o ERP") between them when they exist.
"Trocar senha" MUST be offered to every role in the account area, outside the list of the menu.

#### Scenario: Menu order

- **WHEN** an administrator is signed in
- **THEN** the menu shows Usuários before Auditoria and the account area offers "Trocar senha"
