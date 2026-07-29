# Centralee — Email Context

## Purpose

Email is a transactional product channel, not a marketing automation product. It supports account access, onboarding, sending client documents, client portals, meeting coordination, reminders, and feedback. The product does not currently aim to be a bulk newsletter, drip-campaign, or full inbox platform.

## Provider split

| Email type | Provider | Sender | Recipients |
| --- | --- | --- | --- |
| Centralee account and authentication | Brevo | `auth@auth.centralee.com` | Centralee users |
| Freelancer workspace / client transactions | Zoho ZeptoMail | `app@app.centralee.com` | Clients and external contacts |

The split is deliberate. Platform account/security traffic must not be mixed with a freelancer’s client-facing documents and reminders. Do not silently fall back from ZeptoMail to Brevo for a failed client email; retry/diagnose it through the workspace provider instead.

## Account email flow (Brevo)

The Worker route `POST /v1/auth/email-link` validates an email-link request, creates an action link through Firebase identity services, and sends a branded email through Brevo. Supported intents are:

- `signup`
- `login`
- `password_help`
- `welcome`

For signup, the Worker records accepted Terms and Privacy Policy versions before sending the email. For login and password help, it may load profile data to personalize the message. Completing onboarding sends a best-effort welcome message.

Brevo transport is in `apps/worker/src/auth/brevo.ts`; branded account templates are in `apps/worker/src/auth/emailTemplates.ts`. The message uses the `BREVO_API_KEY` secret and `AUTH_EMAIL_FROM` environment value.

## Workspace email flow (ZeptoMail)

All client-facing sends call the Worker’s `sendWorkspaceEmail` transport in `apps/worker/src/mail/zeptomail.ts`. It sends HTML and text bodies through the ZeptoMail API using `ZEPTOMAIL_API_KEY`, `WORKSPACE_EMAIL_FROM`, and an optional `ZEPTOMAIL_API_HOST`.

The Worker checks subscription access and the workspace’s monthly email allowance before a chargeable client send. A successful send increments usage; delivery failure releases/reverts the reserved usage where the calling flow supports it. Workspace email limits are currently:

| Plan | Client emails/month |
| --- | ---: |
| Basic | 50 |
| Operational | 250 |
| Pro / Founder | 1,000 |
| Agency | 2,500 |

ZeptoMail sends are recorded as `sent` or `failed` operational events through the admin store. Provider delivery/open/click webhooks and a full `emailEvents` lifecycle are documented as a future system design, but are not the current implemented webhook flow.

## Implemented email categories

| Trigger | Recipient | Provider | Notes |
| --- | --- | --- | --- |
| Signup/login/password-help/welcome | Freelancer | Brevo | Firebase action link where applicable. |
| Proposal sent | Prospect/client | ZeptoMail | Contains the public proposal link. |
| Contract sent | Client signer | ZeptoMail | Contains the secure signing link. |
| Invoice sent | Client | ZeptoMail | Sent when an invoice moves to `sent`. |
| Project portal invitation | Linked client | ZeptoMail | Only client-linked projects with a client email. |
| Feedback request/form | Client | ZeptoMail | Manual and scheduled flows supported. |
| Meeting request/confirmation/decline | Client and freelancer | ZeptoMail | Confirmation includes the Google Meet result. |
| Automation reminders | Client | ZeptoMail | Invoice, proposal, contract, meeting, and feedback rules. |

## Reminder rules

The Cloudflare Worker cron runs every five minutes. It only processes workspaces with an active billing entitlement and appropriate plan feature.

- Recurring invoices can be created automatically when enabled.
- Invoice reminders run at three days before due date, on due date, and at 1/3/7 days overdue for sent/overdue invoices.
- Proposal and unsigned-contract follow-ups run at two and five days after the relevant send/update state.
- Meeting reminders run within the configured pre-meeting window (with a five-minute buffer) for confirmed meetings.
- Monthly and completed-project feedback requests run only if the client/workspace setting enables them.

Automation uses a Firestore `automationDispatches` claim record so a cron retry does not duplicate a message.

## Templates and branding

Shared email layout code is in `apps/worker/src/mail/emailLayout.ts`. Account templates live under `auth/`; document/client templates live under `mail/`, `contracts/`, and `meetings/`. Email hero assets are served from the app public assets.

Current sender identity is Centralee-branded. Per-workspace custom sender domains are not implemented and should stay deferred: they require DNS verification, SPF/DKIM/DMARC work, deliverability support, and additional customer-support surface.

## Security and reliability expectations

- Validate recipient email addresses server-side.
- Keep API keys in Worker secrets, never client-side.
- Treat a completed Firestore state change as authoritative even when a follow-up email fails; email sends after persistence are best-effort in relevant flows.
- Require subscription and quota checks for client-facing email.
- Do not expose provider credentials or raw public-link secrets in logs.
- Public document/portal links are separate public routes; only send links generated by server-authorized workflow actions.

## Future design (not a claim of current implementation)

The intended mature email system is an internal router with template selection, provider routing, idempotency, provider-webhook verification, delivery status tracking, suppression mirroring, retries, and audit logging. It should keep these categories separate: `account`, `security`, `workspace_invite`, `client_portal`, `invoice`, `contract`, `meeting`, `project`, `file_share`, and `reminder`.

Avoid building bulk marketing automation or a custom deliverability platform unless product requirements actually demand it.

