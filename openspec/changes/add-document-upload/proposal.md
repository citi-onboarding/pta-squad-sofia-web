## Why

Sellers and sales managers receive orders and contracts as PDFs or photos and read them by hand to find the customer and what to do. S3-02a (US-018) gives them a portal entry point to submit the file, see it being read, and see the original beside the space where the S3-02b triage result will appear.

## What Changes

- Add the protected `/triagem` route and the "Triagem" menu item for `SELLER` and `SALES_MANAGER`. `FINANCE` and `ADMIN` get no menu item and the existing no-access state.
- Show the prototype's triage entry layout with the card's copy: title, short subtitle, dashed upload area, accepted formats and limits, the remaining uploads for today from the API quota, and the data protection line.
- Upload one PDF, JPEG or PNG in multipart field `file`, show "Lendo o documento…" while the synchronous read runs, and show the card's Portuguese message for each refusal, mapped by the API problem `code`.
- Retry a `503 document_reading_unavailable` upload once, automatically, before telling the user to try again.
- Show the authorized original beside the result area: a PDF in an iframe and a photo in an image, both from a `blob:` address released when they leave the screen. Reload the view from `/triagem?documento=<id>`.
- Reserve `resultSlot` on the triage layout, defaulting to "A leitura do documento aparece aqui", for S3-02b.
- Extend the shared API client with multipart bodies, Blob responses, a deadline that covers the response body, and an origin check.

Out of scope: classification, model calls, customer identification and choice (S3-02b), the prototype's "Enviados recentemente" list (not in the PRD), deletion, forwarding, HEIC photos (next improvement), and the mobile app.

## Capabilities

### New Capabilities

- `documents`: upload, reading feedback, refusals, and authorized preview of triage documents in the portal.

### Modified Capabilities

None.

## Impact

- Business: the seller or manager uploads a document once and sees it beside the triage result area, instead of reading the whole file by hand.
- API contract: consumes API PR #27 (`feat/s3-02a-documentos`, commit `9359357`): `POST /api/v1/documents`, `GET /api/v1/documents/quota`, `GET /api/v1/documents/:id`, and `GET /api/v1/documents/:id/file`. Problem details are English with a stable `code`; the Web owns the Portuguese copy. The Web must not depend on the English `detail`.
- Security and privacy: the browser receives only public metadata and the authorized original bytes. Extracted text and the CNPJ map stay on the server. The original is never put in an iframe or image by its API URL, because those requests do not carry the session; it is fetched with the session and shown through a `blob:` address. Credentials are only sent to the configured API origin.
- Shared code: the shared API client gains opt-in multipart and Blob modes. Existing JSON calls keep their behavior.
- Other features: none imported. S3-02b (#17) composes its result block into `resultSlot` in `src/app`.
