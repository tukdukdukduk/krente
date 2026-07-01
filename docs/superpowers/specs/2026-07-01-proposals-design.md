# Proposals Design

## Goal

Add proposals as a real freelancer workflow between lead qualification and
contracts, invoices, and projects.

The feature should let a freelancer create a proposal from a lead or pipeline
opportunity, send it to the lead, track acceptance, and then intentionally
choose which next-step records to create. Proposal acceptance must not
automatically create a project, contract, or invoice.

## Scope

V1 includes:

- A `Proposals` sidebar module.
- Proposal records stored under the workspace.
- Proposal creation from an existing lead or pipeline opportunity.
- Automatic lead data pull into the proposal draft.
- Editable proposal fields after prefill.
- Proposal statuses: `draft`, `sent`, `accepted`, `declined`, `archived`.
- Manual in-app status updates.
- A public proposal link shape for client review.
- A freelancer notification/task when a proposal becomes accepted from the
  client-facing flow.
- An immediate conversion modal when the freelancer manually marks a proposal
  accepted inside the app.
- A conversion choice with checkboxes for `Project`, `Contract`, and `Invoice`.

V1 does not include:

- Automatic project, contract, or invoice creation without confirmation.
- Payments inside the proposal.
- E-signature inside the proposal.
- Proposal template management.
- PDF generation.
- Email provider sending. The first build can expose a shareable link and keep
  provider email as a later integration.

## Sidebar And Navigation

Add `Proposals` to the authenticated sidebar near the acquisition handoff:

```txt
Dashboard
CRM
Pipeline
Leads
Proposals
Clients
Projects
Invoices
Contracts
Payments
Settings
```

The route should be `/proposals`.

## Proposal Data Model

Proposal records live at:

```txt
workspaces/{workspaceId}/proposals/{proposalId}
```

Fields:

- `id`
- `workspaceId`
- `leadId`
- `clientId`
- `title`
- `status`
- `contactName`
- `contactEmail`
- `contactPhone`
- `sourceName`
- `sourceCostType`
- `currency`
- `value`
- `scope`
- `timeline`
- `terms`
- `lineItems`
- `publicToken`
- `acceptedAt`
- `declinedAt`
- `conversionTaskStatus`
- `conversionSelection`
- `createdAt`
- `updatedAt`
- `createdBy`
- `updatedBy`

`lineItems` should be stored as structured data:

- `id`
- `description`
- `quantity`
- `unitPrice`
- `total`

`conversionSelection` stores the freelancer's selected next-step intent:

- `project`
- `contract`
- `invoice`

This allows the UI to record the decision first. Creating downstream records can
be implemented with the existing module APIs once contract creation is real.

## Creation Flow

The freelancer can create a proposal from `/proposals`.

The page loads available leads and pipeline opportunities from the existing
lead API. When a lead is selected, the draft is prefilled with:

- Lead title as proposal title.
- Lead contact name, email, and phone.
- Lead source name and cost type.
- Lead estimated value and currency.
- Lead notes as initial scope context.

All prefilled values remain editable before saving.

The minimum proposal creation form includes:

- Source lead
- Title
- Contact name
- Contact email
- Scope
- Timeline
- Terms
- One line item description
- Quantity
- Unit price

## Status Behavior

`draft` proposals can be moved to `sent`.

`sent` proposals can be marked `accepted` or `declined`.

When a proposal becomes `accepted`:

- The proposal stores `acceptedAt`.
- The linked lead status becomes `proposal_sent` if it is not already closed,
  lost, or archived.
- `conversionTaskStatus` becomes `open`.

If the freelancer manually marks the proposal accepted inside the app, the UI
opens the conversion modal immediately.

If a client accepts from the public proposal link, the next freelancer app load
should show the accepted proposal as an open task on the Proposals page.

## Conversion Modal

The modal title should be:

`Create next steps from this proposal?`

It should show three checkboxes:

- `Project`
- `Contract`
- `Invoice`

All three should be selected by default. The freelancer can choose any
combination and confirm.

On confirm:

- Store `conversionSelection`.
- Mark `conversionTaskStatus` as `completed`.
- Keep the proposal accepted.

The first implementation can record the selection instead of creating records if
downstream contract creation is not available yet. This keeps acceptance
intentional and avoids creating incomplete business documents.

## Public Proposal Link

The public route shape should be:

```txt
/proposals/{username}/{proposalId}/{publicToken}
```

Public data should be read-only except for accept or decline actions.

The client-facing surface should show:

- Proposal title
- Scope
- Timeline
- Terms
- Price/line item summary
- Accept action
- Decline action

When accepted or declined from this public route, the Worker updates only the
proposal state. It does not create downstream records.

## API

Authenticated endpoints:

- `GET /v1/proposals`
- `POST /v1/proposals`
- `PATCH /v1/proposals/:proposalId`
- `POST /v1/proposals/:proposalId/conversion`

Public endpoints:

- `GET /v1/public/proposals/:username/:proposalId/:publicToken`
- `POST /v1/public/proposals/:username/:proposalId/:publicToken/accept`
- `POST /v1/public/proposals/:username/:proposalId/:publicToken/decline`

## Error Handling

- Creating a proposal with an invalid lead returns validation error.
- Missing public proposals return `404`.
- Public accept/decline with the wrong token returns `404`.
- Conversion confirmation on a non-accepted proposal returns validation error.
- Conversion confirmation with no selected checkbox returns validation error.

## Testing

Cover:

- Shared proposal schema defaults.
- Proposal creation payload validation.
- Listing and creating proposals through authenticated routes.
- Accepting a proposal marks conversion task open.
- Conversion confirmation stores selected next steps.
- Proposals page preloads lead data.
- Manual acceptance opens the conversion modal.
- Confirming the conversion modal calls the conversion endpoint.

## Approval

Approved by the user on 2026-07-01.
