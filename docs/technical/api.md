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
- `POST /v1/integrations/wordpress` creates or rotates a workspace WordPress connection.
- `POST /v1/public/integrations/wordpress/leads` accepts a lead from the installed WordPress plugin using its workspace ID and connection key.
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

## Google Drive Integration

- `GET|POST /v1/integrations/google-drive/folder` reads or stores the
  workspace's Centralee root folder ID.
- `GET|POST /v1/integrations/google-drive/files` lists or stores Drive metadata.
  Project records use `projects_root`, `project_folder`, and `deliverable`
  kinds, with `projectId` set for project-scoped items.
- File bytes travel directly from the browser to Google Drive. Centralee stores
  only Drive IDs, links, MIME types, sizes, and project associations.
- Project folders and deliverables receive an `anyone`/`reader` Drive
  permission. The public project portal exposes only deliverables associated
  with that project.
