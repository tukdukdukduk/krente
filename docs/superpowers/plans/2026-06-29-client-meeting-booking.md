# Client Meeting Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a first meeting-booking slice that adds freelancer availability settings, public project-portal booking requests, freelancer approval notifications, and post-approval Google Meet/calendar orchestration hooks.

**Architecture:** Extend the existing invoice-oriented settings record into a broader workspace settings record that also stores meeting preferences. Add shared Zod schemas first, then implement worker-side public and authenticated meeting routes, then wire the React app with a public project portal, meeting notifications, and settings controls. Keep Google integration behind a dedicated adapter so tests can mock it cleanly and the app still behaves safely when env secrets are missing.

**Tech Stack:** React, TypeScript, React Router, Firebase Auth client SDK, Cloudflare Workers, Firestore REST, Zod, Vitest.

---

### Task 1: Define shared meeting and settings contracts

**Files:**
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/schemas.test.ts`

- [ ] **Step 1: Write the failing schema tests**

```ts
it("accepts meeting availability windows inside workspace settings", () => {
  const settings = invoiceSettingsSchema.parse({
    businessName: "Studio Orbit",
    meetingBookingEnabled: true,
    meetingAvailability: [
      { id: "mon", day: "monday", startTime: "10:00", endTime: "18:00" }
    ]
  });

  expect(settings.meetingBookingEnabled).toBe(true);
  expect(settings.meetingAvailability).toHaveLength(1);
});

it("rejects invalid meeting request durations", () => {
  expect(() =>
    createMeetingRequestSchema.parse({
      clientName: "Client X",
      clientEmail: "client@example.com",
      requestedStartAt: "2026-07-01T10:00:00.000Z",
      requestedEndAt: "2026-07-01T12:30:00.000Z",
      requestedTimezone: "Asia/Kolkata"
    })
  ).toThrow();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/shared -- schemas.test.ts`
Expected: FAIL because the meeting settings and meeting request schemas do not exist yet.

- [ ] **Step 3: Write minimal shared schemas and exports**

```ts
export const meetingAvailabilityDaySchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday"
]);

export const meetingAvailabilityWindowSchema = z.object({
  id: z.string().min(1),
  day: meetingAvailabilityDaySchema,
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/)
});

export const createMeetingRequestSchema = z.object({
  clientName: z.string().trim().min(1),
  clientEmail: z.string().trim().email(),
  requestedStartAt: z.string().datetime(),
  requestedEndAt: z.string().datetime(),
  requestedTimezone: z.string().trim().min(1)
}).superRefine((input, ctx) => {
  // duration validation here
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/shared -- schemas.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/index.ts packages/shared/tests/schemas.test.ts
git commit -m "feat: add meeting booking schemas"
```

### Task 2: Add worker route coverage for public booking and authenticated meeting actions

**Files:**
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Test: `apps/worker/tests/router.test.ts`

- [ ] **Step 1: Write the failing worker route tests**

```ts
it("allows public meeting requests from a project portal route", async () => {
  const response = await routeRequest(
    new Request("https://apifreelancer.centralee.com/v1/public/projects/apoorvdesigns/orbit-site/meetings", {
      method: "POST",
      body: JSON.stringify({
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T11:00:00.000Z",
        requestedTimezone: "Asia/Kolkata"
      })
    }),
    env
  );

  expect(response.status).toBe(200);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/worker -- router.test.ts`
Expected: FAIL because `/v1/public/projects/.../meetings` is not routed yet.

- [ ] **Step 3: Add the public and authenticated meeting route branches**

```ts
if (url.pathname.startsWith("/v1/public/projects/")) {
  return routePublicGrowthRequest(request, env);
}

if (
  url.pathname === "/v1/meetings" ||
  url.pathname.startsWith("/v1/meetings/") ||
  url.pathname === "/v1/notifications" ||
  url.pathname.startsWith("/v1/notifications/")
) {
  return routeGrowthRequest(request, env);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/worker -- router.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/worker/src/router.ts apps/worker/src/growth/growthRoutes.ts apps/worker/tests/router.test.ts
git commit -m "feat: add meeting and public portal routes"
```

### Task 3: Implement Firestore-backed settings, meeting requests, and notifications

**Files:**
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Test: `apps/worker/tests/pipeline.test.ts`

- [ ] **Step 1: Write failing store/route tests for settings and meeting lifecycle**

```ts
it("stores meeting availability inside settings", async () => {
  const saved = await store.updateInvoiceSettings("apoorvdesigns", "uid_1", {
    meetingBookingEnabled: true,
    meetingAvailability: [{ id: "mon", day: "monday", startTime: "10:00", endTime: "18:00" }]
  });

  expect(saved.meetingBookingEnabled).toBe(true);
});

it("confirms one meeting and auto declines overlapping pending requests", async () => {
  // create two overlapping pending requests
  // confirm one
  // expect the loser to be auto_declined
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/worker -- pipeline.test.ts`
Expected: FAIL because meeting persistence and conflict handling do not exist.

- [ ] **Step 3: Implement minimal persistence helpers and lifecycle methods**

```ts
async createMeetingRequest(input) { /* persist pending request */ }
async confirmMeetingRequest(input) { /* mark confirmed + decline overlaps */ }
async declineMeetingRequest(input) { /* mark declined */ }
async listNotifications(workspaceId) { /* derive from pending meetings */ }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/worker -- pipeline.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/worker/src/growth/firestoreGrowthStore.ts apps/worker/src/growth/growthRoutes.ts apps/worker/tests/pipeline.test.ts
git commit -m "feat: persist meeting booking requests"
```

### Task 4: Add Google meeting orchestration adapter and env plumbing

**Files:**
- Create: `apps/worker/src/meetings/googleCalendar.ts`
- Modify: `apps/worker/src/env.ts`
- Modify: `.env.example`
- Test: `apps/worker/tests/router.test.ts`

- [ ] **Step 1: Write the failing integration adapter tests**

```ts
it("returns a safe integration error when Google meeting env is missing", async () => {
  await expect(createCalendarMeeting(envWithoutGoogle, input)).rejects.toThrow("Google meeting integration is not configured");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/worker -- router.test.ts`
Expected: FAIL because the adapter does not exist.

- [ ] **Step 3: Add a small adapter boundary**

```ts
export async function createCalendarMeeting(env: Env, input: CreateCalendarMeetingInput) {
  if (!env.GOOGLE_CALENDAR_CLIENT_ID || !env.GOOGLE_CALENDAR_CLIENT_SECRET) {
    throw new Error("Google meeting integration is not configured.");
  }

  // create Google Calendar event with Meet conference data
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/worker -- router.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/worker/src/meetings/googleCalendar.ts apps/worker/src/env.ts .env.example apps/worker/tests/router.test.ts
git commit -m "feat: scaffold google meeting adapter"
```

### Task 5: Extend settings UI with meeting availability controls

**Files:**
- Modify: `apps/web/src/pages/SettingsPage.tsx`
- Test: `apps/web/tests/settings-page.test.tsx`

- [ ] **Step 1: Write the failing settings page test**

```tsx
it("shows meeting settings and saves contact windows", async () => {
  render(<SettingsPage />);

  expect(await screen.findByText("Meeting availability")).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText("Enable meeting booking"));
  fireEvent.change(screen.getByLabelText("Meeting day"), { target: { value: "monday" } });
  fireEvent.change(screen.getByLabelText("Start time"), { target: { value: "10:00" } });
  fireEvent.change(screen.getByLabelText("End time"), { target: { value: "18:00" } });
  fireEvent.click(screen.getByRole("button", { name: /save settings/i }));

  expect(apiPatch).toHaveBeenCalledWith("/v1/settings", expect.objectContaining({
    meetingBookingEnabled: true
  }), "firebase-token");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/web -- settings-page.test.tsx`
Expected: FAIL because meeting fields are not rendered.

- [ ] **Step 3: Add the minimal meeting settings UI**

```tsx
<section>
  <h3>Meeting availability</h3>
  <input type="checkbox" aria-label="Enable meeting booking" />
  {/* meeting windows inputs */}
</section>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/web -- settings-page.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/pages/SettingsPage.tsx apps/web/tests/settings-page.test.tsx
git commit -m "feat: add meeting settings controls"
```

### Task 6: Build the public project portal meeting request page

**Files:**
- Create: `apps/web/src/pages/PublicProjectPortalPage.tsx`
- Modify: `apps/web/src/routes/router.tsx`
- Test: `apps/web/tests/public-project-portal-page.test.tsx`

- [ ] **Step 1: Write the failing public portal page test**

```tsx
it("submits a meeting request from the public project portal", async () => {
  render(<PublicProjectPortalPage />);

  fireEvent.change(screen.getByLabelText("Client name"), { target: { value: "Client X" } });
  fireEvent.change(screen.getByLabelText("Client email"), { target: { value: "client@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: /request meeting/i }));

  expect(apiPost).toHaveBeenCalled();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/web -- public-project-portal-page.test.tsx`
Expected: FAIL because the page and route do not exist.

- [ ] **Step 3: Implement the public portal booking form**

```tsx
export function PublicProjectPortalPage() {
  // load project by username/slug
  // submit meeting request to public API
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/web -- public-project-portal-page.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/pages/PublicProjectPortalPage.tsx apps/web/src/routes/router.tsx apps/web/tests/public-project-portal-page.test.tsx
git commit -m "feat: add public project meeting booking page"
```

### Task 7: Surface freelancer notifications and meeting approvals

**Files:**
- Modify: `apps/web/src/components/layout/AppLayout.tsx`
- Create: `apps/web/src/pages/MeetingsPage.tsx`
- Test: `apps/web/tests/meetings-page.test.tsx`

- [ ] **Step 1: Write the failing meeting approval test**

```tsx
it("shows pending meeting requests and allows confirmation", async () => {
  render(<MeetingsPage />);

  expect(await screen.findByText("Client X")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
  expect(apiPost).toHaveBeenCalledWith("/v1/meetings/meeting_1/confirm", {}, "firebase-token");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w @centralee/web -- meetings-page.test.tsx`
Expected: FAIL because no meetings UI exists.

- [ ] **Step 3: Add the notification surface and approval actions**

```tsx
// show pending requests in a meetings page or header panel
// wire confirm / decline buttons to API
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -w @centralee/web -- meetings-page.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/layout/AppLayout.tsx apps/web/src/pages/MeetingsPage.tsx apps/web/tests/meetings-page.test.tsx
git commit -m "feat: add meeting approval UI"
```

### Task 8: Verify the full slice and update supporting docs

**Files:**
- Modify: `docs/api.md`
- Modify: `docs/data-model.md`
- Modify: `docs/email-system.md`

- [ ] **Step 1: Add missing docs for public project meetings, settings availability, and Google meeting env**

```md
- `GET /v1/public/projects/:username/:projectSlug`
- `POST /v1/public/projects/:username/:projectSlug/meetings`
- `POST /v1/meetings/:meetingId/confirm`
```

- [ ] **Step 2: Run focused verification**

Run: `npm run test -w @centralee/shared -- schemas.test.ts && npm run test -w @centralee/worker -- router.test.ts pipeline.test.ts && npm run test -w @centralee/web -- settings-page.test.tsx public-project-portal-page.test.tsx meetings-page.test.tsx`
Expected: PASS with 0 failures

- [ ] **Step 3: Commit**

```bash
git add docs/api.md docs/data-model.md docs/email-system.md
git commit -m "docs: add meeting booking docs"
```
