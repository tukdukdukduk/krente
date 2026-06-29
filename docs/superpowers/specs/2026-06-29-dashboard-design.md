# Dashboard Design

## Goal

Build the first real `Dashboard` page as the freelancer's operational home
screen.

## Scope

This pass covers:

- Business summary metrics
- Urgent action items
- A month calendar with date hover details
- An upcoming agenda
- Lightweight manual reminders created from the dashboard
- Quick actions that route into source workflows

This pass does not turn the dashboard into a full editor for projects or
invoices.

## Product Direction

The dashboard should be a command surface, not just a reporting panel.

It should help the user answer:

- What needs attention now?
- What is due next?
- What is overdue?
- What is happening on a given date?

The page should unify:

- Project deadlines
- Invoice due and overdue states
- Invoice paid markers when available
- Manual reminders
- Meetings later, without redesigning the page shape

## Unified Event Model

The backend should normalize all date-based dashboard items into one event
shape.

Recommended fields:

- `id`
- `type`: `project_deadline | invoice_due | invoice_overdue | invoice_paid | meeting | manual_reminder`
- `title`
- `date`
- `status`: `upcoming | due_today | overdue | done`
- `priority`: `low | medium | high`
- `sourceLabel`
- `sourcePath`
- `sourceId?`
- `description?`

The web page should render the calendar and upcoming agenda from this single
event list rather than recomputing time-based logic client-side.

## Dashboard Data Contract

The dashboard payload should include:

- `metrics`
- `urgentItems`
- `calendarEvents`
- `upcomingEvents`
- `manualReminders`

Recommended metric fields:

- `activeClients`
- `openInvoices`
- `overdueInvoices`
- `pipelineValue`
- `upcomingMeetings`
- `dueThisWeek`

`urgentItems` should be a short actionable slice derived from:

- Overdue invoices
- Items due today
- High-priority manual reminders
- Project deadlines approaching soon
- Meetings happening soon once meetings exist

## Manual Reminders

Manual reminders should be stored as workspace records under:

`workspaces/{workspaceId}/dashboardReminders/{reminderId}`

Recommended fields:

- `id`
- `title`
- `date`
- `notes?`
- `status`
- `priority`
- `createdAt`
- `updatedAt`

Manual reminders must appear in:

- The month calendar
- Hover details for their date
- The upcoming agenda
- The urgent list when due today or overdue

## Supporting Data Changes

Project deadlines require an explicit project date field.

Add optional project date support:

- `dueDate?`

This should live on project records so dashboard events can be derived without
guessing from task data or project status text.

Projects without `dueDate` should remain valid and should not produce deadline
events.

## Backend Behavior

The backend should aggregate from:

- `clients`
- `projects`
- `invoices`
- `leads/pipeline`
- `dashboardReminders`
- `meetings` later if present

Rules:

- Project records with `dueDate` become `project_deadline` events
- Invoice records with `dueDate` become `invoice_due` or `invoice_overdue`
  events depending on status and date
- Paid invoices may emit `invoice_paid` events when `paidAt` exists
- Manual reminders become `manual_reminder` events
- Missing meetings should not break the dashboard

The server should:

- Derive and merge all events
- Sort once
- Return both a month-oriented event list and an upcoming agenda slice
- Keep source references so the UI can link out to `/projects`, `/invoices`,
  and later `/meetings`

## API

V1 should implement:

- `GET /v1/dashboard`
- `GET /v1/dashboard/reminders`
- `POST /v1/dashboard/reminders`
- `PATCH /v1/dashboard/reminders/:reminderId`

`GET /v1/dashboard` should return the normalized summary payload.

Reminder routes should remain lightweight and only support create/update needed
by the dashboard surface.

## Page Structure

The `/dashboard` page should include:

1. Summary metrics row
2. Urgent items panel
3. Calendar panel
4. Upcoming agenda panel
5. Manual reminder quick-create form

The visual tone should match the rest of the product: practical, clear, and
operational.

## Calendar Behavior

The first pass should include a month grid.

Each date cell should:

- Show the day number
- Show small event markers when items exist
- Support hover to reveal the list of events on that date

Hover behavior does not need a complex floating layer. A stable event-detail
panel tied to the hovered date is acceptable and preferred for implementation
clarity.

The calendar must gracefully handle:

- Dates with no events
- Multiple events on one date
- Overdue items
- Future meetings when meeting records are added later

## Upcoming Agenda

The upcoming agenda should show the next relevant events across all types in
chronological order.

Each row should include:

- Title
- Event type or source label
- Date
- Status
- Quick action

Quick actions should be lightweight:

- Open linked invoice
- Open linked project
- Mark manual reminder done

## Guardrails

- The dashboard must stay useful even if meetings are not implemented yet
- Derived events and manual reminders must share one normalized event model
- Overdue invoices must be visible in both urgent items and calendar data
- Projects without deadlines must not create broken event rows
- Manual reminders should support future dates and overdue states
- The page should avoid deep inline editing of source records

## Tests

Cover:

- Dashboard summary payload shape
- Project deadline event derivation
- Invoice due and overdue event derivation
- Manual reminder create/update behavior
- Dashboard page metrics rendering
- Calendar hover detail rendering
- Upcoming agenda rendering
- Reminder quick-create flow
- Reminder completion quick action
