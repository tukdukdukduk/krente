# Client Feedback Implementation Plan

## Goal

Let freelancers request and collect feedback from clients:

- manually from the Clients page;
- automatically once per month;
- automatically when a linked project is completed.

All three triggers use the same request, email, public form, and response flow.

```text
Manual request ───────────────┐
Monthly automation ──────────┼──> Email with private link ──> Public form ──> Client feedback history
Project completion ──────────┘
```

## Product Decisions

- Automatic feedback is configured per client.
- Monthly and project-completion automation are off by default.
- Manual requests remain available whenever the client has an email address.
- A project-completion request is sent only once per project.
- A monthly request is sent at most once per client per calendar month.
- Public links expire after 90 days and accept only one response.
- Manual sends use the existing client-email allowance.
- Automatic sends use the existing `automatedFollowUps` entitlement and client-email allowance.

## 1. Shared Data Model

Add shared schemas and types for `FeedbackRequest` and `FeedbackResponse`.

### Feedback request

- `id`
- `clientId`
- optional `projectId`
- `trigger`: `manual | monthly | project_completed`
- `status`: `pending | sent | responded | failed`
- secure random public token
- `createdAt`
- optional `sentAt`
- `expiresAt`
- optional `respondedAt`
- optional delivery error

### Feedback response

- overall rating from 1 to 5
- what went well
- what could be improved
- optional testimonial
- permission to use the testimonial publicly

### Client settings

- `monthlyFeedbackEnabled`
- `projectCompletionFeedbackEnabled`

Both settings default to `false` for existing and new clients.

## 2. Storage

Store requests under the owning workspace and client:

```text
workspaces/{workspaceId}/clients/{clientId}/feedbackRequests/{requestId}
```

The request document can contain the response after submission. A separate response collection is unnecessary for the first version because each request accepts one response.

## 3. Authenticated API

Add:

- `GET /v1/clients/:clientId/feedback`
- `POST /v1/clients/:clientId/feedback-requests`
- `PATCH /v1/clients/:clientId/feedback-settings`

The manual request endpoint accepts an optional `projectId`, verifies that the project belongs to the client, creates the request, and sends the email.

The settings endpoint updates only the two feedback automation flags.

## 4. Public API

Add:

- `GET /v1/public/feedback/:workspaceId/:token`
- `POST /v1/public/feedback/:workspaceId/:token`

The public API must:

- validate the random token;
- reject expired links;
- reject duplicate submissions;
- validate all response fields;
- expose only the freelancer name, client name, and optional project name needed by the form;
- never expose other workspace or client data.

## 5. Clients UI

Add a `Feedback` action to each client on the Clients page. It opens a panel containing:

- a `Request feedback` button;
- an optional linked-project selector;
- a monthly feedback toggle;
- a project-completion feedback toggle;
- request and response history;
- delivery states: Pending, Sent, Responded, or Failed.

If the client has no email address, disable sending and show `Add an email address first`.

Keep this on the Clients page for v1. Do not duplicate the controls in CRM or Projects until usage shows that another entry point is needed.

## 6. Public Feedback Form

Add the public route:

```text
/feedback/:workspaceId/:token
```

The form contains:

- a 1–5 satisfaction rating;
- `What went well?`;
- `What could we improve?`;
- an optional testimonial;
- a testimonial-consent checkbox;
- a confirmation state after submission.

The form requires no client account. It must work on mobile, provide visible labels and focus states, and support keyboard submission.

## 7. Email Delivery

Reuse the existing workspace email sender, branded email layout, and email-usage accounting.

The message includes:

- freelancer or business name;
- project name when the request is project-specific;
- a short explanation;
- a button linking to the private feedback form.

Do not add another email provider or delivery abstraction.

## 8. Automation

Extend the existing scheduled workflow processor.

### Monthly

For each eligible client with monthly feedback enabled, claim a dispatch key containing the workspace, client, and calendar month. This prevents more than one request in the same month.

### Project completion

For each completed client-linked project whose client enabled completion feedback, claim a dispatch key containing the workspace and project. This ensures one request per project even if the project is edited or the worker runs again.

Reuse the existing automation-claim and email-quota paths. Failed delivery should remain retryable without producing duplicate successful requests.

## 9. Verification

Add one focused automated check covering:

- manual request creation;
- monthly deduplication;
- one request per completed project;
- disabled automation;
- missing client email;
- expired public token;
- duplicate submission;
- email quota exhaustion.

Then run:

```bash
npm run typecheck
npm run build
npm run check:release
```

## Expected Files

- `packages/shared/src/index.ts`
- `apps/worker/src/growth/growthRoutes.ts`
- `apps/worker/src/growth/firestoreGrowthStore.ts`
- `apps/worker/src/scheduled.ts`
- `apps/worker/src/mail/workspaceEmailTemplates.ts`
- `apps/worker/src/router.ts`
- `apps/web/src/pages/ClientsPage.tsx`
- `apps/web/src/pages/PublicFeedbackPage.tsx`
- `apps/web/src/routes/router.tsx`
- one focused feedback test file

## Deferred

Do not include these in v1:

- custom survey builders;
- custom question sets;
- reminder sequences;
- NPS dashboards;
- CSV exports;
- public testimonial publishing;
- CRM and Projects page duplicates of the same controls.

Add them only after usage demonstrates a real need.
