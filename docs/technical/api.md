# API Plan

The public API host is planned as `apifreelancer.centralee.com`.

All business data requests should use this API rather than direct Firestore calls
from the web app.

## API Principles

- JSON over HTTPS.
- Firebase ID token in `Authorization: Bearer <token>`.
- Zod schemas shared between web and Worker.
- Workspace-scoped routes where business data is involved.
- Stable route groups by product module.
- Server-generated timestamps and audit fields.

## Route Groups

```txt
/v1/auth/session
/v1/workspaces
/v1/clients
/v1/leads
/v1/invoices
/v1/contracts
/v1/money
/v1/meetings
/v1/client-links
/v1/email
/v1/uploads/imagekit-signature
/v1/settings
/v1/billing
```

## Initial MVP Endpoints

The first implementation should be narrow even though the scaffold is
platform-first.

Recommended first endpoints:

- `GET /v1/auth/session`
- `GET /v1/workspaces/current`
- `GET /v1/clients`
- `POST /v1/clients`
- `GET /v1/leads`
- `POST /v1/leads`
- `PATCH /v1/leads/:leadId`
- `GET /v1/invoices`
- `POST /v1/invoices`
- `POST /v1/uploads/imagekit-signature`

## Implemented Meeting Endpoints

The meeting-booking slice currently exposes:

- `GET /v1/public/projects/:username/:projectSlug`
- `POST /v1/public/projects/:username/:projectSlug/meetings`
- `GET /v1/notifications`
- `GET /v1/meetings`
- `POST /v1/meetings/:meetingId/confirm`
- `POST /v1/meetings/:meetingId/decline`
- `GET /v1/settings`
- `PATCH /v1/settings`

Behavior notes:

- Public requests create a `pending` meeting request.
- Freelancer request emails go out through ZeptoMail when a workspace recipient
  email is configured.
- Confirmation creates the Google Calendar and Google Meet artifact before the
  meeting is marked `confirmed`.
- Overlapping pending requests are marked `auto_declined` after one request wins
  the slot.
- Email sends after persistence are best-effort so the stored meeting state
  remains authoritative even if the provider send fails.

## Implemented Billing Endpoints

- `POST /v1/billing/checkout`
- `POST /v1/billing/verify-cashfree`
- `POST /v1/billing/webhooks/cashfree`
- `POST /v1/billing/webhooks/dodo`
- `GET /v1/billing/context`
- `GET /v1/billing/subscription`
- `GET /v1/billing/transactions`
- `POST /v1/billing/cancel`
- `POST /v1/billing/resume`
- `POST /v1/billing/change-plan`
- `GET /v1/billing/founder-availability`
- `GET /v1/public/billing/founder-availability`
- `GET /v1/public/billing/pricing-context`

Cashfree and Dodo webhook routes authenticate with provider signatures rather than Firebase. Every other billing mutation requires a Firebase bearer token. Browser return parameters never activate access by themselves; the Worker re-fetches the matching Cashfree order or subscription first.

## Request Flow

```txt
React app
  -> gets Firebase ID token
  -> calls Worker with Authorization header
Worker
  -> verifies token
  -> loads user/workspace membership
  -> validates input schema
  -> performs Firestore operation
  -> returns normalized JSON
```

## Response Shape

Use consistent response shapes so frontend request handling stays simple.

```json
{
  "data": {},
  "requestId": "req_..."
}
```

Errors should use:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Human-readable summary",
    "details": {}
  },
  "requestId": "req_..."
}
```

## ImageKit Signature Endpoint

`POST /v1/uploads/imagekit-signature`

Responsibilities:

- Verify the user.
- Check workspace access.
- Accept intended upload context, such as `client-logo`, `invoice-attachment`, or
  `contract-attachment`.
- Return short-lived ImageKit auth values.
- Avoid receiving the actual file body.

The browser uploads directly to ImageKit after receiving the signature.
