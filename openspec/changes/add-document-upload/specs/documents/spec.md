## ADDED Requirements

### Requirement: Document HTTP transport

The shared API client SHALL send a FormData body as is, letting the browser generate the multipart boundary. A request in Blob mode SHALL return a successful response body as a Blob of any media type, without text conversion and without asking for JSON. Errors in Blob mode SHALL keep their parsed Problem Details and the existing 401 session callback. A per-request deadline and the caller's cancellation SHALL cover the response body as well as the headers. The client SHALL refuse, before sending anything, a path that resolves outside the configured API origin. JSON requests SHALL keep their existing behavior.

#### Scenario: Authenticated multipart upload

- **WHEN** the portal sends an authenticated FormData upload
- **THEN** the request carries field `file` with the original bytes and a generated multipart boundary

#### Scenario: Original returned as a Blob

- **WHEN** the portal requests an authorized PDF or photo in Blob mode
- **THEN** it receives the exact bytes with their media type, and the request does not ask for JSON

#### Scenario: Errors in Blob mode remain JSON problems

- **WHEN** a Blob request returns a Problem Details error
- **THEN** the client exposes the parsed error body and invokes the session callback for a 401

#### Scenario: Deadline, cancellation and origin

- **WHEN** a request's own deadline passes or the caller cancels while the body is still arriving, or a path resolves to another origin
- **THEN** the request fails with the timeout or the caller's reason, and a foreign path is refused before fetch

#### Scenario: Existing JSON requests

- **WHEN** existing portal screens issue JSON requests or receive a 401
- **THEN** payloads, validated responses and session handling behave as before

### Requirement: Triage entry

The portal SHALL offer `/triagem` and a "Triagem" menu item to `SELLER` and `SALES_MANAGER`. Other roles SHALL NOT see the item and SHALL get the existing no-access state on `/triagem`; a signed-out user SHALL get the existing sign-in flow. The screen SHALL show the title "Triagem de documentos", the subtitle "Envie o pedido ou o contrato que chegou em PDF ou foto.", a dashed upload area reading "Arraste o documento aqui ou clique para escolher" with "PDF, JPG ou PNG · até 10 MB e 10 páginas", "Você pode enviar mais N hoje" with N equal to the API quota limit minus used uploads (never below zero), and the protection line "Os dados do documento ficam protegidos: CNPJ, endereço, CPF e RG são escondidos antes da análise." The prototype's list of recent uploads SHALL NOT be shown.

#### Scenario: Limits before upload

- **WHEN** an allowed user opens the triage screen and the quota reports limit 30 with 2 used
- **THEN** the screen shows the title, subtitle, accepted formats and limits, "Você pode enviar mais 28 hoje", and the protection line

#### Scenario: Quota unavailable

- **WHEN** the quota request fails
- **THEN** the remaining-uploads line is not shown and the upload area stays usable

#### Scenario: Restricted roles and no session

- **WHEN** a finance or administrator user uses the portal, or a signed-out user opens `/triagem`
- **THEN** "Triagem" is absent from the menu and `/triagem` shows the existing no-access state, or the sign-in flow protects the page

### Requirement: Upload by keyboard, pointer and drag-and-drop

The upload area SHALL accept one file chosen with the pointer, with the keyboard (Enter or Space on the focused area opens the file chooser), or dropped on the area. It SHALL hint PDF, JPEG and PNG without refusing other files itself; the API decides. The chosen file SHALL be sent once, in multipart field `file`, while no other upload of the screen is running.

#### Scenario: Keyboard opens the chooser

- **WHEN** a user focuses the upload area and presses Enter or Space
- **THEN** the file chooser opens

#### Scenario: Choose or drop a file

- **WHEN** a user chooses or drops a PDF, JPEG or PNG
- **THEN** that file is uploaded once in field `file`

### Requirement: Reading and refusal feedback

While an upload and its synchronous read run, the screen SHALL show "Lendo o documento…". A refusal SHALL be shown in an error notice titled "Não foi possível enviar o documento", with the card's message chosen by the problem `code`, never by the English `detail`:

| Status | code                         | Message                                                                                                 |
| ------ | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| 429    | daily_upload_limit           | Você atingiu o limite de envios de hoje.                                                                |
| 413    | file_too_large               | O arquivo passa de 10 MB.                                                                               |
| 415    | unsupported_media_type       | Só aceitamos PDF, JPG ou PNG.                                                                           |
| 422    | pdf_cannot_open              | Não conseguimos abrir este PDF. Ele pode estar corrompido ou protegido por senha.                       |
| 422    | pdf_page_limit_exceeded      | O PDF passa de 10 páginas.                                                                              |
| 422    | image_cannot_open            | Não conseguimos abrir esta imagem. Ela pode estar corrompida ou em um formato de imagem não compatível. |
| 422    | image_dimensions_exceeded    | A imagem excede o limite de dimensões ou de pixels.                                                     |
| 409    | document_reading_in_progress | A leitura deste documento está em andamento ou bloqueada. Tente novamente mais tarde.                   |
| 503    | document_reading_unavailable | A leitura do documento está temporariamente indisponível. Reenvie o mesmo arquivo.                      |

Any other failure (network, deadline, an unknown code, 400, 500) SHALL show "Tente de novo.". A 401 SHALL follow the existing session flow and a 403 SHALL show the existing no-access state, both decided by status. After an upload or a refusal the remaining count SHALL be refreshed from the API.

#### Scenario: Reading in progress

- **WHEN** the upload is running, including beyond the default request deadline
- **THEN** "Lendo o documento…" is shown and the upload keeps its own 90-second deadline

#### Scenario: Refusals by code

- **WHEN** the API refuses the upload with one of the codes in the table
- **THEN** the notice shows the matching message, also when the English detail changes

#### Scenario: Unknown failure

- **WHEN** the upload fails for a reason without a mapped code
- **THEN** the notice shows "Tente de novo."

#### Scenario: Automatic retry after a temporary failure

- **WHEN** the API answers 503 with `document_reading_unavailable`
- **THEN** the screen keeps "Lendo o documento…", sends the same file once more after 3 seconds, and shows the result of that second attempt, including the 503 message if it fails again

#### Scenario: Unreadable document

- **WHEN** the completed upload has `readable` false
- **THEN** the screen shows "Não foi possível ler este arquivo" with the original beside the result area

#### Scenario: Quota refresh

- **WHEN** an upload completes or is refused
- **THEN** the remaining count is read again from the API

### Requirement: Authorized original beside the result area

After a completed upload the address SHALL become `/triagem?documento=<id>`. The screen SHALL show the original, fetched with the session, on the left of the result area: a PDF in a titled iframe and a photo in an image with alternative text, each through a `blob:` address that is released when the original is replaced or leaves the screen. The file name from the API SHALL be shown and SHALL wrap without widening the screen. The result area SHALL show "A leitura do documento aparece aqui" unless content is supplied for it. Opening `/triagem?documento=<id>` SHALL rebuild the view from the API; a 404 SHALL show "Documento não encontrado." and another failure "Não foi possível abrir o documento. Tente de novo.". A view SHALL never show a previous session's document.

#### Scenario: PDF beside the result area

- **WHEN** an authorized seller completes a PDF upload
- **THEN** the file request carries the session, the iframe uses a `blob:` address, and the result area shows "A leitura do documento aparece aqui"

#### Scenario: Photo beside the result area

- **WHEN** the completed document is a JPEG or PNG
- **THEN** the photo is shown in an image with a `blob:` address and alternative text naming the file

#### Scenario: Reload

- **WHEN** an authorized user opens `/triagem?documento=<id>` of a completed document
- **THEN** the screen fetches its metadata and original and shows the same view

#### Scenario: Missing or foreign document

- **WHEN** the metadata request answers 404, or another error
- **THEN** the screen shows "Documento não encontrado." or "Não foi possível abrir o documento. Tente de novo."

#### Scenario: Release and session change

- **WHEN** the viewer switches documents, leaves the route, or signs out
- **THEN** the obsolete `blob:` address is released and the next session never sees the previous preview

#### Scenario: Result content supplied

- **WHEN** the page supplies content for the result area
- **THEN** that content appears beside the original in place of the default text

### Requirement: Accessible and narrow screens

The triage screen SHALL have no axe violations in its entry, reading, refusal and preview states. At 320, 344, 360, 375, 390, 393, 412, 414 and 430 pixels wide the page, the upload area, the original and the result area SHALL NOT scroll sideways and SHALL keep at least 16 pixels from each screen edge. Button labels SHALL stay on one line and long file names SHALL wrap; the upload area's call is a drop-zone sentence and MAY take two lines, as in the prototype.

The triage tab makes the phone tab bar four tabs wide. With four tabs the bar SHALL show its labels in the 12-pixel tag type, so every label stays on one line from 344 pixels wide; at 320 pixels a tab is 78 pixels and "Meus pedidos" MAY take two lines (owner's decision, 2026-12-08). With three tabs or fewer the bar SHALL keep its Sprint 2 type.

#### Scenario: Axe

- **WHEN** the screen is checked with axe in its entry, refusal and preview states
- **THEN** no violation is reported

#### Scenario: Narrow phone screens

- **WHEN** the screen with a long file name is shown at each of those widths
- **THEN** nothing scrolls sideways, every block keeps at least 16 pixels from the edges, and button labels stay on one line

#### Scenario: Four tabs on a phone

- **WHEN** a seller sees the tab bar with "Clientes", "Meus pedidos", "Novo pedido" and "Triagem" at 344 to 430 pixels wide
- **THEN** the labels use the 12-pixel tag type and each stays on one line

#### Scenario: Four tabs at 320 pixels

- **WHEN** the same tab bar is shown at 320 pixels wide
- **THEN** only "Meus pedidos" may take two lines, and nothing scrolls sideways

#### Scenario: Fewer tabs keep their type

- **WHEN** the tab bar has three tabs or fewer
- **THEN** the labels keep the Sprint 2 type (13-pixel small text)
