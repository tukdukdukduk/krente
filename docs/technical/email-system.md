# Email System Plan

Centralee should use email as a core product channel, not as scattered API calls
inside individual modules. The system should have one internal email layer with
clear routing rules, provider-specific adapters, delivery tracking, and a simple
security model for client portal access.

## Goals

- Send reliable account, security, and product emails.
- Keep provider responsibilities clear.
- Support client portal magic links without permanent client credentials.
- Track delivery state for operational visibility.
- Add reminders for invoices, contracts, meetings, and client actions.
- Keep suppression handling lightweight by relying mostly on provider tools.
- Avoid building a full inbox, email marketing system, or CRM automation engine in
  the first version.

## Provider Split

Use two providers with strict routing.

| Provider | Sender | Purpose | Primary Recipients |
| --- | --- | --- | --- |
| Brevo | `auth@auth.centralee.com` | Centralee account, auth, and security emails | Centralee users |
| Zoho ZeptoMail | `app@app.centralee.com` | Freelancer workspace and client transactional emails | Clients and external contacts |

Provider quotas should be stored as configuration assumptions, not hardcoded
truths. If the account plan changes, the limits should be adjusted in environment
or database configuration without code changes.

## Email Categories

### Account And Security Emails

These emails are sent by Centralee to platform users through Brevo.

Examples:

- Signup welcome email.
- Email verification.
- Password reset.
- New login detected.
- Suspicious login or location warning.
- Workspace invitation for a freelancer/team member.
- Account email changed.
- Password changed.
- Important platform notice.

These are high-importance user emails. They should not be mixed with
client-facing workspace emails.

### Workspace Transactional Emails

These emails are sent through ZeptoMail because they belong to freelancer
workflows and client collaboration.

Examples:

- Project created.
- Client portal access link sent.
- Invoice created.
- Invoice due soon.
- Invoice overdue.
- Invoice paid.
- Contract sent.
- Contract signed.
- Contract reminder.
- Meeting created.
- Meeting rescheduled.
- Meeting cancelled.
- Upcoming meeting reminder.
- File shared.
- Client note or update shared.
- Proposal or quote sent.
- Client link regenerated.

The first version should focus on these as transactional emails. It should not
include bulk newsletters, drip campaigns, or marketing automation.

## Internal Architecture

All product modules should talk to one internal email service instead of calling
Brevo or ZeptoMail directly.

```txt
Product module
  -> Email service
  -> Email router
  -> Provider adapter
  -> Brevo or ZeptoMail
  -> Provider webhook
  -> Email event store
```

The email service owns:

- Template selection.
- Provider routing.
- Recipient validation.
- Sender identity selection.
- Idempotency.
- Event creation.
- Retry scheduling.
- Delivery status updates.
- Audit logging for sensitive sends.

The provider adapters own:

- Provider API payload shape.
- Authentication headers.
- Provider response parsing.
- Webhook signature verification.
- Provider-specific error normalization.

## Routing Rules

Routing should be based on email category, not on whichever module calls it.

| Category | Provider | Reason |
| --- | --- | --- |
| `account` | Brevo | Platform user lifecycle emails |
| `security` | Brevo | Auth and risk notifications |
| `workspace_invite` | Brevo | User access to Centralee itself |
| `client_portal` | ZeptoMail | Client-facing workspace access |
| `invoice` | ZeptoMail | Freelancer-to-client transaction |
| `contract` | ZeptoMail | Freelancer-to-client transaction |
| `meeting` | ZeptoMail | Freelancer-to-client transaction |
| `project` | ZeptoMail | Freelancer-to-client transaction |
| `file_share` | ZeptoMail | Freelancer-to-client transaction |
| `reminder` | ZeptoMail | Client/workspace follow-up |

Do not automatically fail over client-facing ZeptoMail messages to Brevo in the
first version. A failed send should be retried through the same provider unless
an explicit operational override is added in a future reliability pass.

## Sender Domains

Initial sender identities:

- `auth@auth.centralee.com` for Brevo account and security emails.
- `app@app.centralee.com` for ZeptoMail transactional workspace emails.

Later, Centralee may support workspace-branded sender identities, but that should
wait until the core email system is stable. Custom sender domains require DNS
verification, SPF/DKIM/DMARC checks, deliverability support, and more customer
support surface.

## Client Portal Magic Links

Client portal access should use secure links, not permanent client passwords.

### Email Contents

The portal email should include:

- A short-lived access link.
- A separate human-readable secret code or secret word.
- The client/project/invoice/contract context.
- A short explanation that the secret is needed if the client's network changes.

Example concept:

```txt
Access link: https://app.centralee.com/client-links/...
Secret word: chair
```

For production, avoid a single common dictionary word as the only secret. Use a
human-friendly but higher-entropy code such as two random words, a short phrase,
or an 8-character code.

### First Access

When the link is opened for the first time:

1. Validate the raw link token.
2. Compare it with the stored token hash.
3. Check link status and expiry.
4. Capture the request IP address.
5. Store a hash of the IP address, not the raw IP unless raw IP storage is
   explicitly needed for audit or abuse review.
6. Store first access time and basic access metadata.
7. Allow the client into the portal resource.

### IP Change

When the same link is opened from a different IP:

1. Show a verification prompt.
2. Ask for the secret code or secret word from the original email.
3. Rate-limit failed attempts.
4. On success, allow access and add the new IP hash as trusted.
5. On repeated failure, temporarily lock verification for that link.

This is a lightweight access-control layer. IP addresses can change naturally, so
the flow should be forgiving while still preventing casual link forwarding.

### Secret Storage

Never store the secret in plaintext.

Store:

- `secretHash`
- `secretCreatedAt`
- `secretExpiresAt`
- `failedSecretAttempts`
- `lockedUntil`

The raw secret is shown only in the original email. If the client loses it, the
freelancer should regenerate the client link, which creates a new token and a new
secret.

## Delivery Tracking

Every email send should create an `emailEvents` record before the provider API is
called. Provider webhooks should update the event lifecycle.

Recommended statuses:

- `queued`
- `sending`
- `sent`
- `delivered`
- `opened`
- `clicked`
- `deferred`
- `bounced`
- `complained`
- `suppressed`
- `failed`

Provider webhook events should be verified before being accepted. Each webhook
event should be idempotent so retries from Brevo or ZeptoMail do not duplicate
state changes.

## Suppression Handling

Do less in-house for the first version.

Use provider-level suppression, bounce, and complaint handling as the source of
truth where possible. Centralee should keep a minimal local mirror only for
operational safety:

- Email address.
- Provider.
- Reason.
- First seen time.
- Last seen time.
- Whether the suppression blocks non-critical sends.

Security emails such as password reset and login alerts should be treated
separately from optional product reminders. If an address hard-bounces, the user
or freelancer should be shown that email delivery is failing.

## Reminders

Reminders should be generated by scheduled backend jobs, not by the frontend.

Initial reminder types:

- Invoice due soon.
- Invoice overdue.
- Contract unsigned.
- Meeting starts soon.
- Project/client portal invitation not opened.

Each reminder rule should include:

- Resource type.
- Trigger condition.
- Delay or schedule.
- Maximum send count.
- Cooldown period.
- Template key.

Examples:

| Reminder | Trigger | Suggested Limit |
| --- | --- | --- |
| Invoice due soon | Due date is approaching and invoice is unpaid | 1 send |
| Invoice overdue | Due date passed and invoice is unpaid | Every few days, capped |
| Contract unsigned | Contract sent but not signed | Capped reminders |
| Meeting reminder | Meeting starts soon | 1 send |
| Client link unopened | Link sent but never opened | 1 resend prompt |

## Data Model Additions

The existing data model already reserves:

```txt
workspaces/{workspaceId}/emailEvents/{eventId}
```

Recommended fields:

- `workspaceId`
- `category`
- `provider`
- `from`
- `to`
- `cc`
- `bcc`
- `replyTo`
- `subject`
- `templateKey`
- `templateVersion`
- `templateData`
- `status`
- `providerMessageId`
- `relatedResourceType`
- `relatedResourceId`
- `idempotencyKey`
- `createdBy`
- `createdAt`
- `updatedAt`
- `sentAt`
- `deliveredAt`
- `openedAt`
- `clickedAt`
- `failedAt`
- `failureCode`
- `failureMessage`

Optional subcollection for webhook history:

```txt
workspaces/{workspaceId}/emailEvents/{eventId}/providerEvents/{providerEventId}
```

Recommended fields:

- `provider`
- `providerEventId`
- `eventType`
- `payload`
- `receivedAt`
- `processedAt`

## Current Meeting Workflow

The implemented meeting slice sends these ZeptoMail emails:

- Freelancer request notification when a public meeting request is created
- Client confirmation email after freelancer approval
- Freelancer confirmation email after freelancer approval
- Client decline email after manual decline
- Client auto-decline email when an overlapping request loses the slot

Current config:

- `WORKSPACE_EMAIL_FROM`
- `ZEPTOMAIL_API_KEY`

## Google Meet Notes

Confirmed meetings create Google Calendar events through the Worker and request
Google Meet conference data.

Current config:

- `GOOGLE_CALENDAR_ID`
- optional `GOOGLE_CALENDAR_DELEGATED_USER`

Operational note:

- Centralee can create the Meet-backed event on the configured calendar and
  email both parties the link, but full attendee ownership and automatic
  cross-calendar control still depend on Google Calendar permissions configured
  outside the app.

Recommended client link fields:

- `tokenHash`
- `secretHash`
- `secretCreatedAt`
- `secretExpiresAt`
- `trustedIpHashes`
- `firstAccessedAt`
- `lastAccessedAt`
- `failedSecretAttempts`
- `lockedUntil`
- `accessCount`
- `status`

## API Additions

The existing API plan reserves:

```txt
/v1/email
```

Recommended endpoints:

```txt
GET  /v1/email/events
GET  /v1/email/events/:eventId
POST /v1/email/test
POST /v1/email/webhooks/brevo
POST /v1/email/webhooks/zeptomail
```

Most product email sends should not be exposed as a generic public `send email`
endpoint. Instead, product routes should trigger emails through controlled
actions:

```txt
POST /v1/invoices/:invoiceId/send
POST /v1/contracts/:contractId/send
POST /v1/meetings/:meetingId/notify
POST /v1/client-links
POST /v1/client-links/:linkId/regenerate
```

This keeps permissions and business rules close to the resource being emailed.

## Template Rules

Templates should be versioned by key.

Example keys:

- `account.welcome.v1`
- `account.password_reset.v1`
- `security.new_login.v1`
- `client_portal.magic_link.v1`
- `invoice.created.v1`
- `invoice.due_soon.v1`
- `invoice.overdue.v1`
- `invoice.paid.v1`
- `contract.sent.v1`
- `contract.reminder.v1`
- `meeting.created.v1`
- `meeting.rescheduled.v1`
- `meeting.cancelled.v1`

Template rendering should validate required variables before sending. Missing
template data should fail before calling a provider.

## Reliability Rules

- Use idempotency keys for sends tied to a resource action.
- Store an email event before calling the provider.
- Retry temporary provider failures.
- Do not retry permanent failures such as invalid recipient address.
- Avoid duplicate sends when a user refreshes or retries a request.
- Keep provider API keys only in Worker secrets.
- Verify provider webhooks with their signing mechanism.

## Non-Goals For First Version

- Inbound email inbox.
- Two-way email threading.
- Full marketing email campaigns.
- Workspace custom sender domains.
- Advanced automation builder.
- In-house full suppression management.
- Cross-provider automatic fallback.

## Open Decisions

- Exact Brevo and ZeptoMail account limits should be confirmed when provider
  accounts are created.
- Decide whether raw IP addresses are ever stored for audit. The default should
  be hashed IP storage.
- Decide the exact format of the client secret: two-word phrase, short phrase, or
  8-character code.
