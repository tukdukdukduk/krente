# Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real dashboard with metrics, urgent items, a month calendar, an upcoming agenda, and manual reminders backed by workspace data.

**Architecture:** Extend the shared schema package with dashboard and reminder contracts, plus project deadline support needed for derived events. Implement dashboard aggregation and reminder CRUD in the existing worker growth store/routes, then replace the placeholder dashboard page with an API-backed operational view that renders normalized events from the backend.

**Tech Stack:** TypeScript, Zod, React, Vitest, Cloudflare Worker, Firestore REST

---

### Task 1: Define shared dashboard and reminder contracts

**Files:**
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/tests/schemas.test.ts`

- [ ] Add Zod schemas and exported types for dashboard events, dashboard metrics, dashboard reminders, dashboard summary payloads, and project `dueDate`.
- [ ] Add schema tests covering project deadlines, dashboard reminders, and normalized dashboard payloads.

### Task 2: Add worker route coverage for dashboard and reminders

**Files:**
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/tests/router.test.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] Write failing route tests for authenticated access to `/v1/dashboard` and reminder routes.
- [ ] Extend the growth store interface and routes for `GET /v1/dashboard`, `GET /v1/dashboard/reminders`, `POST /v1/dashboard/reminders`, and `PATCH /v1/dashboard/reminders/:reminderId`.

### Task 3: Implement dashboard aggregation and reminder persistence

**Files:**
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] Add Firestore mapping helpers for dashboard reminders and normalized dashboard events.
- [ ] Implement dashboard summary aggregation from projects, invoices, pipeline, clients, and reminders.
- [ ] Implement reminder create/update behavior and include reminder events in the dashboard response.

### Task 4: Add project deadline capture

**Files:**
- Modify: `apps/web/src/pages/ProjectsPage.tsx`
- Modify: `apps/web/tests/projects-page.test.tsx`

- [ ] Write a failing project page test for saving a project `dueDate`.
- [ ] Update the project creation form and submission payload to support optional deadlines.

### Task 5: Build the dashboard page

**Files:**
- Modify: `apps/web/src/pages/DashboardPage.tsx`
- Add: `apps/web/tests/dashboard-page.test.tsx`

- [ ] Write a failing dashboard page test covering metrics, upcoming agenda, calendar hover details, reminder creation, and reminder completion.
- [ ] Replace the placeholder page with an API-backed dashboard that renders the normalized backend payload and exposes reminder quick actions.

### Task 6: Verify focused behavior

**Files:**
- None

- [ ] Run `npm run test -w @centralee/shared -- tests/schemas.test.ts`.
- [ ] Run `npm run test -w @centralee/worker -- tests/router.test.ts tests/pipeline.test.ts`.
- [ ] Run `npm run test -w @centralee/web -- tests/dashboard-page.test.tsx tests/projects-page.test.tsx tests/routes.test.tsx`.
- [ ] Run `npm run typecheck`.
