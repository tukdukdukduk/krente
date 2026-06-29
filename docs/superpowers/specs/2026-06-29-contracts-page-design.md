# Contracts Page Design

## Goal

Build the first real `Contracts` page as a standalone workflow that can also
pull data from projects and invoices.

## Scope

The page should support:

- `Standalone`
- `From project`
- `From invoice`
- `From both`

The user picks a template first, then picks one of these creation modes before
opening the editor.

## Main Page

The main `/contracts` page should be an operational index, not a placeholder.

It should include:

- Summary cards for `Draft`, `Ready to send`, and `Sent`
- A `New contract` action
- A contracts table

Recommended table columns:

- `Title`
- `Template`
- `Linked to`
- `Recipient`
- `Status`
- `Updated`
- `Actions`

## Templates

V1 should ship with a small fixed set of templates owned by the app.

Recommended initial templates:

- General service agreement
- Statement of work
- Retainer agreement
- NDA

Custom template management is out of scope for this pass.

## Creation Flow

The `New contract` flow should be:

1. Choose template
2. Choose mode: `Standalone`, `From project`, `From invoice`, `From both`
3. Pick linked records when needed
4. Open the contract editor

This keeps the source choice explicit and avoids hiding major conditional logic
inside the editor itself.

## Editor Behavior

All contracts should use one editor.

The editor should include:

- Contract title
- Template/body content
- Linked record snapshot details
- Recipient name
- Recipient email
- `Save draft`
- `Send`

When the contract is linked to a project and/or invoice, the app should pull the
available data from those records to prefill the editor.

Those pulled fields must remain editable. The contract should not stay bound to
live project or invoice values after creation.

For `Standalone`, the user must provide the recipient email before sending.

## Data Model

Contracts should be stored as real workspace records under:

`workspaces/{workspaceId}/contracts/{contractId}`

In addition to the existing contract fields, the record should support enough
snapshot and linkage data for the page to work cleanly:

- `title`
- `status`
- `templateId`
- `content`
- `clientId`
- `projectId`
- `invoiceId`
- `recipientName`
- `recipientEmail`
- `linkedMode`
- `linkedSnapshot`
- `sentAt`

`linkedSnapshot` should store the pulled data used to prefill the contract so
the contract remains editable and historically stable.

## API

V1 should implement:

- `GET /v1/contracts`
- `POST /v1/contracts`
- `PATCH /v1/contracts/:contractId`
- `POST /v1/contracts/:contractId/send`

`POST /v1/contracts` should accept standalone and linked creation payloads.

`POST /v1/contracts/:contractId/send` should send the contract through
ZeptoMail as a client-facing transactional email.

## Email Behavior

Contract sends should use:

- Provider: Zoho ZeptoMail
- Sender: workspace transactional sender
- Category: `contract`

V1 send behavior is intentionally narrow:

- Send the contract content and/or PDF for review
- No signing flow
- No acceptance flow
- No reminder automation in this pass

Sending should update contract status and store send metadata.

## Guardrails

- Standalone contracts require recipient email before send
- Linked contracts prefill data but stay editable
- Missing linked values should not block editing
- The page should follow the same practical tone as other product pages

## Tests

Cover:

- Creation mode selection
- Linked prefill behavior
- Editable linked fields
- Standalone email requirement
- Send route behavior
