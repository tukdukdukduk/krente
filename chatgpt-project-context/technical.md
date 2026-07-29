# Centralee — Technical Context

## System summary

Centralee is a Node 22+ npm-workspace monorepo. It is a TypeScript product built around React/Vite frontends, a Cloudflare Worker API, Firebase identity/data services, and external transactional providers.

Runtime flow:

```txt
User browser
  ├─ marketing site: landing app
  ├─ app / agency workspace: React apps on Cloudflare Pages
  └─ Firebase client SDK obtains an ID token
             ↓ Authorization: Bearer <token>
Cloudflare Worker API (apifreelancer.centralee.com)
  ├─ verifies Firebase identity and workspace membership
  ├─ validates input with Zod
  ├─ applies billing and feature entitlements
  └─ calls Firestore REST + provider APIs
             ↓
Firebase Auth / Firestore / payment, email, calendar, Drive, ImageKit providers
```

The browser is not the authority for business data. The Worker is the server boundary for authentication, authorization, validation, Firestore access, billing enforcement, provider calls, and scheduled automations.

## Applications

| Location | Purpose |
| --- | --- |
| `apps/web` | Main solo-freelancer workspace frontend. React 18, TypeScript, Vite, Tailwind, Firebase client SDK. |
| `apps/agency` | Agency-mode workspace frontend. It closely mirrors `apps/web` and adds team routes/UI. |
| `apps/landing` | Public marketing/SEO site. Generates SEO pages before its Vite build. |
| `apps/admin` | Small internal admin frontend for operations/commercial settings. |
| `apps/worker` | Cloudflare Worker backend/API and cron jobs. |
| `packages/shared` | Shared Zod schemas and TypeScript types for auth, product entities, billing, and agency permissions. |
| `packages/config` | Shared route registry and product/API route constants. |

The web apps use React Router, React Hook Form, Zod, TanStack Query, Tailwind/shadcn-style UI primitives, Firebase, and browser-side helpers for PDFs, image compression/cropping, IndexedDB/offline mutation snapshots, theme/tours, and Google Drive uploads.

## Backend design

The Worker entry point is `apps/worker/src/index.ts`; the main dispatcher is `apps/worker/src/router.ts`.

- Firebase ID tokens are verified server-side.
- Workspace context/membership and role permissions are checked before protected operations.
- Zod validates untrusted JSON.
- Business data goes through Firestore REST APIs using Google service-account access tokens; no Node-only Firebase Admin SDK is required in the Worker.
- Mutating API calls support an `x-idempotency-key`; successful responses have a five-minute in-memory replay window and can be persisted for replay.
- Normal response shape is `{ "data": ..., "requestId": "..." }`; errors are `{ "error": { "code", "message", "details?" }, "requestId" }`.
- `/health` is the lightweight health endpoint.
- The Worker cron runs every five minutes.

Main backend modules:

| Folder | Responsibility |
| --- | --- |
| `auth/` | Email-link auth, onboarding, Firebase identity verification, profile/workspace persistence, Brevo messages, service-account token creation. |
| `growth/` | Core CRM, leads, pipeline, clients, proposals, invoices, contracts, projects, feedback, public links, meetings, settings, and Firestore data store. |
| `billing/` | Plan entitlements, quotas, subscriptions/checkouts/webhooks, commercial settings, and automation settings. |
| `meetings/` | Calendar/Google Meet creation and meeting-specific emails. |
| `mail/` | Shared email layout, workspace email templates, ZeptoMail transport, and event logging. |
| `integrations/` | Google Drive metadata and WordPress lead-capture endpoints. |
| `admin/`, `agency/`, `team/`, `community/` | Internal admin, agency configuration/storage, invites/team membership, and community APIs. |

## Data model

Firestore is workspace-first. A workspace contains member records and business collections, isolating each freelancer/agency’s data.

```txt
users/{userId}
workspaces/{workspaceId}
workspaces/{workspaceId}/members/{userId}
workspaces/{workspaceId}/clients/{clientId}
workspaces/{workspaceId}/leads/{leadId}
workspaces/{workspaceId}/leadSources/{sourceId}
workspaces/{workspaceId}/proposals/{proposalId}
workspaces/{workspaceId}/contracts/{contractId}
workspaces/{workspaceId}/invoices/{invoiceId}
workspaces/{workspaceId}/projects/{projectId}
workspaces/{workspaceId}/meetings/{meetingId}
workspaces/{workspaceId}/feedbackRequests/{requestId}
workspaces/{workspaceId}/integrations/... 
adminSettings/... 
automationDispatches/{idempotencyKey}
```

Business records generally carry workspace ID, lifecycle status, server-generated creation/update metadata, and actor information. Shared schemas define the exact entity fields and status enums. Public proposal, contract signing, project portal, feedback, and WordPress ingestion routes are intentionally separate from authenticated app routes.

## Core application flows

### Authentication and onboarding

The frontend gets Firebase sign-in state and calls Worker auth endpoints. Email-link sign-up/login/password-help messages are issued by the Worker. On first entry, onboarding collects profile details, freelancer type, username, avatar, then creates/attaches the workspace. Both terms and privacy-policy acceptance/version are validated for signup.

### Business workflow

Users create leads/clients and manage pipeline state; proposals can become connected contracts, invoices, and projects. Contracts expose signing links; invoices track status and payment data; client-linked projects expose a public portal. Billing checks occur on access to paid features and quota-limited sends.

### Files and media

Google Drive file bytes upload directly from the browser to Drive. The Worker stores only Drive file metadata and workspace/project association. ImageKit is designed for the same pattern: the Worker issues short-lived upload authorization and the browser uploads directly, avoiding binary proxying through the Worker.

### Meetings and automation

Public project pages can create a pending meeting request. A freelancer confirms or declines; confirmation creates a Google Calendar event with a Google Meet conference before the meeting becomes confirmed. The Worker cron handles meeting reminders, recurring invoices, due/overdue invoice reminders, proposal/contract follow-ups, and enabled feedback requests. Automation dispatch records prevent duplicate sends.

## Billing and authorization

Billing is not a frontend-only display rule. The Worker’s entitlement module enforces plan capability and usage limits: active clients, client emails, documents, scheduling, portals, signing, automation, recurring invoices, task management, recipes, branding, reports, and collaborators. Plans are Basic, Operational, Pro, Founder, and Agency.

Razorpay and Dodo Payments integrations exist for checkout/subscription handling. Deployment configuration selects live/test modes and product/plan IDs; credentials and webhook secrets are environment secrets, never committed. The admin app and Worker admin routes control commercial settings and operational overrides.

## Security and operational rules

- Treat a Firebase token as identity proof, not authorization; always derive workspace/member permissions server-side.
- Keep all secrets in Wrangler/Cloudflare environment configuration, never in code or client variables.
- Do not globally cache private workspace responses. Static assets and carefully scoped public assets are safe candidates.
- Store metadata rather than file binary in Firestore.
- Use signed/short-lived public links and validate public tokens server-side.
- Keep provider calls behind the Worker, including payment and email credentials.
- Validate every trust-boundary input even if the frontend already validates it.

## Local development and checks

From the repository root:

```sh
npm install
npm run dev                 # web app
npm run dev -w @centralee/worker
npm run typecheck
npm run build
npm run check:release
```

Each app has its own `dev`, `build`, and `typecheck` scripts. The relevant environment variable names are in `.env.example`; it is a template only and must not contain production values.

## Current-state note

Some documents describe an earlier “scaffold” or future API plan. Treat the actual route dispatcher, Worker modules, shared schemas, and app pages as the source of truth for current behaviour. The codebase already implements considerably more than the old scaffold description.

