# Data Model Plan

The database is planned as Firebase Firestore.

The model should be workspace-first. Even if the first release targets solo
freelancers, a workspace boundary avoids painful migration later.

## Top-Level Collections

```txt
users/{userId}
workspaces/{workspaceId}
workspaces/{workspaceId}/members/{userId}
workspaces/{workspaceId}/clients/{clientId}
workspaces/{workspaceId}/leads/{leadId}
workspaces/{workspaceId}/invoices/{invoiceId}
workspaces/{workspaceId}/contracts/{contractId}
workspaces/{workspaceId}/moneyEntries/{entryId}
workspaces/{workspaceId}/meetings/{meetingId}
workspaces/{workspaceId}/clientLinks/{linkId}
workspaces/{workspaceId}/emailEvents/{eventId}
workspaces/{workspaceId}/files/{fileId}
workspaces/{workspaceId}/auditLogs/{auditId}
```

## Common Fields

Most records should include:

- `workspaceId`
- `createdAt`
- `updatedAt`
- `createdBy`
- `updatedBy`
- `status`
- `archivedAt`

Use server-side timestamps from the Worker. Do not rely on client-created
timestamps for authoritative records.

## Workspace

Workspace records represent the freelancer business.

Suggested fields:

- `name`
- `slug`
- `ownerUserId`
- `billingEmail`
- `currency`
- `timezone`
- `createdAt`
- `updatedAt`

Current workflow also depends on:

- `billingEmail`
- invoice/settings-backed contact fields such as `contactName`, `businessName`,
  and `email`
- workspace settings for meeting availability

## Billing

Billing state is stored separately from workspace business records:

- `billingSubscriptions/{workspaceId}` stores the current provider, plan, interval, provider references, lifecycle status, renewal boundary, and cancellation flag.
- `billingProviderReferences/{provider_providerId}` maps webhook provider IDs back to a workspace without trusting browser metadata.
- `billingWebhookEvents/{provider_eventId}` is the idempotency ledger written before entitlement mutations.
- `billingTransactions/{provider_paymentId}` is the normalized paid-transaction ledger with minor-unit amounts.
- `billingUsage/{workspaceId_month}` tracks monthly plan quotas.
- `founderSeats/{workspaceId}` and `billingCounters/founderEdition` allocate the fixed Founder Edition inventory transactionally.

## Clients

Client records are the core CRM entity.

Suggested fields:

- `name`
- `companyName`
- `email`
- `phone`
- `website`
- `address`
- `tags`
- `notes`
- `status`

## Leads

Leads should support a pipeline view.

Suggested fields:

- `title`
- `clientId`
- `source`
- `stage`
- `value`
- `currency`
- `expectedCloseDate`
- `probability`
- `notes`

## Invoices

Invoices should be document records first. Payment integrations can come later.

Suggested fields:

- `invoiceNumber`
- `clientId`
- `status`
- `issueDate`
- `dueDate`
- `currency`
- `lineItems`
- `subtotal`
- `taxTotal`
- `discountTotal`
- `total`
- `paymentStatus`
- `publicLinkId`

## Contracts

Contracts can start as generated documents with lifecycle state.

Suggested fields:

- `clientId`
- `title`
- `status`
- `templateId`
- `content`
- `publicLinkId`
- `signedAt`

## Client Links

Client links power the client-side experience.

Suggested fields:

- `resourceType`
- `resourceId`
- `tokenHash`
- `expiresAt`
- `accessCount`
- `lastAccessedAt`
- `status`

Store only a hash of the public token. The raw token should be shown once when
the link is created.

## Meetings

Meeting requests are stored under:

```txt
workspaces/{workspaceId}/meetings/{meetingId}
```

Current fields used by the first slice:

- `projectId`
- `projectName`
- `projectSlug`
- `clientId`
- `clientName`
- `clientEmail`
- `requestedStartAt`
- `requestedEndAt`
- `requestedTimezone`
- `status`
- `googleMeetUrl`
- `createdAt`
- `updatedAt`
- `createdBy`
- `updatedBy`

Meeting behavior also reads from the workspace settings document:

- `meetingBookingEnabled`
- `meetingAvailability[]`

## Files

Files should store metadata returned by ImageKit, not binary content.

Suggested fields:

- `imagekitFileId`
- `url`
- `thumbnailUrl`
- `name`
- `mimeType`
- `size`
- `context`
- `attachedToType`
- `attachedToId`
- `uploadedBy`
