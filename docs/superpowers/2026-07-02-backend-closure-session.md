# Backend Closure Session - 2026-07-02

## Objective

Close the backend/auth/Firestore/Firebase/Cloudflare Worker surface so frontend
work can proceed with fewer backend unknowns.

## Operating Notes

- Work is confined to the existing Centralee monorepo at `/home/primal/Centralee/Freelancer`.
- Cloudflare Worker account target in `apps/worker/wrangler.toml` is `0a1e625512a626bda2876ba8f7d9073c`.
- Deployment must use the existing `deploy.sh` / Wrangler configuration path.
- The default shell PATH does not expose `npm`; verification uses `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH`.

## Current Backend Surface

- Worker entrypoint: `apps/worker/src/index.ts`.
- Top-level router: `apps/worker/src/router.ts`.
- Shared response format: `apps/worker/src/responses.ts`.
- Auth routes: `apps/worker/src/auth/authRoutes.ts`.
- Auth Firestore store: `apps/worker/src/auth/firestoreAuthStore.ts`.
- Firebase identity helpers: `apps/worker/src/auth/firebaseIdentity.ts`.
- Google service-account token helper: `apps/worker/src/auth/googleAccessToken.ts`.
- Growth/workspace routes: `apps/worker/src/growth/growthRoutes.ts`.
- Growth Firestore store: `apps/worker/src/growth/firestoreGrowthStore.ts`.
- Meeting integrations: `apps/worker/src/meetings/googleCalendar.ts`, `apps/worker/src/meetings/zeptomail.ts`.

## Major Route Groups Observed

- Public and health:
  - `GET /health`
  - `OPTIONS *`
  - `GET /v1/public/projects/:workspaceId/:projectSlug`
  - `POST /v1/public/projects/:workspaceId/:projectSlug/meetings`
  - `GET /v1/public/proposals/:workspaceId/:proposalId/:token`
  - `POST /v1/public/proposals/:workspaceId/:proposalId/:token/accept`
  - `POST /v1/public/proposals/:workspaceId/:proposalId/:token/decline`
  - `GET /v1/public/contracts/:signingToken`
  - `POST /v1/public/contracts/:signingToken/sign`
- Auth:
  - `POST /v1/auth/email-link`
  - `GET /v1/auth/session`
  - `POST /v1/auth/onboarding/profile`
  - `POST /v1/auth/onboarding/freelancer-type`
  - `GET /v1/auth/usernames/:username`
  - `POST /v1/auth/onboarding/username`
  - `POST /v1/auth/onboarding/complete`
  - `GET /v1/auth/imagekit-auth` (frontend currently uses this for avatar upload)
- Workspace routes:
  - `GET /v1/notifications`
  - `GET /v1/meetings`
  - `POST /v1/meetings/:meetingId/confirm`
  - `POST /v1/meetings/:meetingId/decline`
  - `GET|POST /v1/projects`
  - `PATCH|DELETE /v1/projects/:projectId`
  - `GET /v1/dashboard`
  - `GET|POST /v1/dashboard/reminders`
  - `PATCH /v1/dashboard/reminders/:reminderId`
  - `GET|PATCH /v1/settings`
  - `GET|POST /v1/invoices`
  - `PATCH /v1/invoices/:invoiceId`
  - `GET|POST /v1/contracts`
  - `PATCH /v1/contracts/:contractId`
  - `POST /v1/contracts/:contractId/send`
  - `GET /v1/money`
  - `GET|POST /v1/money/entries`
  - `GET|POST /v1/money/accounts`
  - `GET|POST /v1/money/journal-entries`
  - `GET|POST /v1/lead-sources`
  - `PATCH|DELETE /v1/lead-sources/:sourceId`
  - `GET|POST /v1/lead-sources/:sourceId/spend-plans`
  - `PATCH|DELETE /v1/lead-sources/:sourceId/spend-plans/:planId`
  - `GET /v1/clients`
  - `POST /v1/clients`
  - `GET /v1/crm`
  - `GET|POST /v1/proposals`
  - `PATCH /v1/proposals/:proposalId`
  - `POST /v1/proposals/:proposalId/conversion`
  - `GET|POST /v1/leads`
  - `PATCH|DELETE /v1/leads/:leadId`
  - `POST /v1/leads/:leadId/pipeline`
  - `GET /v1/pipeline`
  - `GET /v1/pipeline/performance`
  - `GET /v1/pipeline/spend-summary`
  - `PATCH /v1/pipeline/:leadId`
  - `POST /v1/pipeline/:leadId/convert-to-client`

## Initial Issues Found

- `GET /debug/firestore-ping` is publicly reachable, reads/writes Firestore, and returns a partial Google access token. This should not be deployable as-is.
- `GET /v1/auth/imagekit-auth` signs ImageKit uploads with a hard-coded private key. The route is also under auth instead of the documented `/v1/uploads/imagekit-signature`.
- `deploy.sh` exports a Cloudflare API token inline. This is part of the current repo setup, but it is a deployment/security risk to keep visible in the repository.
- Worker tests could not be started with plain `npm` because `npm` is not on PATH in this shell; use the local Node v24 bin path.
- Growth routes wrap many store failures as `provider_error`, which is coherent but sometimes hides not-found/idempotency distinctions. Store-level audit is still in progress.

## Decisions

- Keep the current architecture and Firestore REST approach.
- Prefer small, test-backed route/store fixes over broad refactors.
- Keep frontend compatibility for the avatar upload route while adding the documented upload signature endpoint.
- Remove or disable unsafe debug behavior rather than protecting it with another secret.

## Changes Implemented

- Removed the unauthenticated `/debug/firestore-ping` handler from the Worker router.
- Routed `POST /v1/uploads/imagekit-signature` into authenticated backend handling.
- Kept legacy `GET /v1/auth/imagekit-auth` for frontend avatar compatibility, but removed the hard-coded ImageKit private key.
- Added `IMAGEKIT_PRIVATE_KEY` as an optional Worker env binding and return a structured `provider_error` when it is missing.
- Added pending-state guards for meeting confirmation before Google Calendar work starts.
- Added pending-state and existence guards for meeting decline before Firestore mutation and email delivery.
- Added store-level meeting status guards in `confirmMeeting` and `declineMeeting`.
- Made username onboarding idempotent when the same username is submitted again, and rejected username changes before creating more workspace/username records.
- Added 405 method mismatch handling for known authenticated onboarding routes.
- Made public proposal accept/decline decisions idempotent for repeated same-state actions and rejected opposite-state transitions before Firestore writes.
- Added Firestore pagination support to the shared growth-store `listDocuments` helper so list endpoints no longer silently stop at 100 documents.
- Optimized public project portal lookup to avoid private contract/invoice link-count aggregation.
- Added default `cache-control: no-store` headers for JSON success and error responses.
- Fixed top-level router async error catching by awaiting delegated route handlers inside the router try/catch.
- Added `internal_error` for unexpected 500s instead of returning a misleading `not_found` code.

## Performance Notes

- Existing warm-isolate caches:
  - Google OAuth access tokens by scope/subject.
  - Firebase token lookup results by ID token until token expiry or 10 minutes.
  - Auth profiles by project/user for 5 minutes.
- Growth store list calls now follow Firestore `nextPageToken` across pages instead of stopping at the first 100 documents.
- Public project portal lookup now reads project/settings/workspace metadata only, avoiding unrelated contracts and invoices.
- API JSON responses default to `no-store`, keeping private workspace data and tokenized public-link responses out of shared HTTP caches.

## Edge Cases To Harden

- Missing or invalid auth token.
- Missing or incomplete Firestore auth profile.
- Username collision and duplicate onboarding username submission. Duplicate same-username submission implemented as idempotent; username changes after workspace creation are rejected.
- Missing ImageKit configuration. Implemented.
- Public duplicate proposal accept/decline. Same-state repeats are idempotent; opposite-state transitions are rejected.
- Public duplicate contract signing.
- Duplicate meeting confirmation/decline. Implemented at route level before side effects and at store level.
- Missing Firestore documents.
- Malformed JSON bodies.
- Method mismatch and unknown routes.
- Provider failures from Firebase, Firestore, ZeptoMail, Google Calendar, and ImageKit.

## Tests / Verification Log

- Initial `npm run test -w @centralee/worker` failed before running tests because `npm` was not on PATH.
- Baseline `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker`: 6 files, 55 tests passed.
- Red test run for router/auth security changes failed as expected: debug route returned 200, upload signature route returned 501, and ImageKit missing config still returned 200.
- Green test run `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- router.test.ts auth.test.ts`: 2 files, 20 tests passed.
- Red test run for duplicate meeting decisions failed as expected: duplicate confirm reached calendar handling and decline failures surfaced as `provider_error`.
- Green test run `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`: 1 file, 39 tests passed.
- Red auth test run for username idempotency failed as expected: existing username still attempted mutation.
- Green auth test run `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- auth.test.ts`: 1 file, 9 tests passed.
- Red store test run for proposal duplicate decisions failed as expected: accepted proposals still wrote and could be declined.
- Red store test run for Firestore pagination failed as expected: only the first page was returned.
- Red store test run for public project lookup failed as expected: the path still listed contracts and invoices.
- Green store test run `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- firestoreGrowthStore.test.ts`: 1 file, 4 tests passed.
- Red router cache-control test failed as expected: JSON responses did not include cache headers.
- Red router async-error test exposed that delegated async route failures escaped the top-level catch.
- Green router test run `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- router.test.ts`: 1 file, 15 tests passed.
- Full worker suite `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker`: 7 files, 70 tests passed.
- Root typecheck `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run typecheck`: landing, web, worker, config, and shared passed.
- Root tests `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm test`: web 19 files / 36 tests, worker 7 files / 70 tests, config 1 file / 3 tests, shared 2 files / 27 tests passed.
- Root build `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run build`: landing, web, and worker built successfully. Vite reported an existing large web chunk warning for the main app bundle.
- `git diff --check`: passed with no whitespace errors.

## Deployment Notes

- `apps/worker/wrangler.toml` uses account `0a1e625512a626bda2876ba8f7d9073c`.
- `deploy.sh` runs root build, Worker deploy, web Pages deploy, landing Pages deploy, then commits all changes.
- Plain Wrangler OAuth auth points at account `43e6ae40ad32692aa2e438884147e7aa`; repo deploy operations must use the `deploy.sh` token for the configured account.
- Remote Worker secrets confirmed with the deploy token: `BREVO_API_KEY`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_WEB_API_KEY`, `IMAGEKIT_PRIVATE_KEY`.
- Uploaded `IMAGEKIT_PRIVATE_KEY` to the configured Worker secret store after removing the hard-coded runtime key from source.
- `ZEPTOMAIL_API_KEY` is not currently present in the configured Worker secret list, so meeting notification emails will fail safely until that secret is added.
- Added `WORKSPACE_EMAIL_FROM = "app@app.centralee.com"` to `apps/worker/wrangler.toml`.
- Deployment has not been attempted yet.

## Remaining Risks / Follow-Ups

- Store-level state transition/idempotency audit still pending.
- Public token expiry/hash behavior needs closer review.
- Full verification, secret check, and deployment still pending.
- `ZEPTOMAIL_API_KEY` is missing remotely; meeting email side effects are best-effort in route code, but this should be configured before relying on production meeting emails.
- Full test/typecheck/build/deploy still pending.

## Final Summary

Pending. This section will be updated at the end of the session.
