# Client Meeting Booking Design

## Goal

Let clients request meetings from the project portal using the freelancer's
allowed contact windows, then let the freelancer confirm or decline those
requests before Centralee creates the actual Google Meet and calendar events.

## Scope

This feature includes:

- Freelancer meeting availability settings
- Client-side booking requests from the project portal
- Freelancer approval notifications
- Meeting confirmation and decline flow
- Google Meet and Google Calendar creation after approval
- Reschedule emails for losing requests when a slot is claimed

## Core Rules

- Meeting booking is only available when the freelancer has a Google login
  attached
- If the freelancer only uses email login, settings should prompt them to add a
  Google login to enable meetings
- Clients can request any slot inside the freelancer's allowed contact window
- Minimum meeting length: `15 minutes`
- Maximum meeting length: `2 hours`
- Minimum lead time before start: `1 hour`
- Multiple pending requests may exist for the same time range
- Once the freelancer confirms one overlapping request, the others should be
  auto-declined and sent a reschedule email

## Settings

The existing settings page should gain a meeting section.

It should allow the freelancer to:

- Enable or disable meeting booking
- Set contact windows by day and start/end time
- See whether Google login is attached
- See a prompt to add Google login if it is missing

The contact windows should be optional until booking is enabled.

## Client Portal Behavior

Meeting booking should live in the project portal, not in the authenticated
freelancer app.

The client should:

- Open the project portal URL
- See the freelancer's available contact window rules
- Choose a start time and end time inside those rules
- Submit a booking request tied to the project

The booking form should reject:

- Requests shorter than `15 minutes`
- Requests longer than `2 hours`
- Requests less than `1 hour` in the future
- Requests outside the configured contact window

## Approval Flow

When a client requests a meeting:

- Create a `pending` meeting request
- Email the freelancer
- Show an in-app notification in the freelancer workspace

The freelancer should be able to:

- Confirm the request
- Decline the request

If confirmed:

- Create the Google Calendar event
- Create the Google Meet link
- Email both sides the confirmation and meeting link
- Mark overlapping pending requests as `auto_declined`
- Email those losing requesters with a reschedule prompt

If declined:

- Mark the request as declined
- Email the client that the request was declined

## Backend Integration

This should use a backend integration service, not a browser service worker.

The backend service should:

- Use the freelancer's Google-linked identity as the required integration
  prerequisite
- Create and update Google Calendar events through Centralee's configured Google
  calendar integration
- Request Google Meet conference data on confirmed events
- Treat attendee and calendar delegation as an environment-level capability, not
  as a guaranteed property of every deployment

The freelancer's approval remains authoritative. Centralee should not create the
real meeting before that approval.

## Data Model

Suggested meeting fields:

- `projectId`
- `projectName`
- `clientId`
- `clientName`
- `clientEmail`
- `requestedStartAt`
- `requestedEndAt`
- `requestedTimezone`
- `status`
- `decisionAt`
- `decisionBy`
- `googleEventId`
- `googleMeetUrl`
- `declineReason`
- `createdAt`
- `updatedAt`

Suggested statuses:

- `pending`
- `confirmed`
- `declined`
- `auto_declined`
- `cancelled`
- `completed`

The workspace settings record should also store meeting availability data.

## Notifications

The freelancer app should surface meeting requests in-platform.

At minimum, notifications should show:

- Client name
- Project name
- Requested start and end time
- Current request status
- Action buttons for confirm and decline while pending

## API

This feature needs both authenticated and public endpoints.

Authenticated routes:

- `GET /v1/settings`
- `PATCH /v1/settings`
- `GET /v1/meetings`
- `POST /v1/meetings/:meetingId/confirm`
- `POST /v1/meetings/:meetingId/decline`
- `GET /v1/notifications`

Public project-portal routes:

- `GET /v1/public/projects/:username/:projectSlug`
- `POST /v1/public/projects/:username/:projectSlug/meetings`

## Email Behavior

Meeting emails should use ZeptoMail and the `meeting` category.

Required sends:

- Freelancer request notification
- Client confirmation email
- Freelancer confirmation email
- Client decline email
- Auto-decline and reschedule email for losing overlapping requests

## Guardrails

- Do not enable booking without a Google login
- Do not create the real Meet/calendar event before freelancer confirmation
- Do not allow less than `1 hour` lead time
- Do not auto-confirm based on slot availability alone
- Keep the project portal as the client-facing booking surface

## Tests

Cover:

- Availability rule validation
- Public meeting request validation
- Pending request creation
- Confirming one request auto-declines overlapping pending requests
- No booking enablement without Google login
- In-app notification rendering and approval actions
