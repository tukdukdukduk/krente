# Centralee — Repository Map and Code Flow

## Root structure

```txt
Freelancer/
├── apps/
│   ├── web/                 Main solo-freelancer React application
│   ├── agency/              Agency-mode React application (adds team support)
│   ├── landing/             Public marketing + SEO React application
│   ├── admin/               Internal admin React application
│   └── worker/              Cloudflare Worker API and scheduled jobs
├── packages/
│   ├── config/              Shared route/API constants
│   └── shared/              Shared Zod schemas and TypeScript types
├── integrations/
│   └── wordpress/           Contact Form 7 lead-capture plugin and setup guide
├── docs/                    Internal product, business, strategy, design, technical, research docs
├── marketing/               Brand assets and source projects for videos/GIFs
├── scripts/                 Repository/release self-check scripts
├── .env.example             Environment-variable template; no real secrets
├── deploy.sh                Release/deployment helper
├── package.json             npm-workspace root scripts
├── PRODUCT.md               Product identity and design principles
├── GEMINI.md, systum.md     Project-specific working notes/instructions
└── chatgpt-project-context/ Portable context files for a ChatGPT Project
```

Generated folders such as `node_modules/`, `dist/`, and `.wrangler/` are build/runtime artifacts, not source-of-truth code.

## Frontend hierarchy

`apps/web` is the main product frontend. `apps/agency` intentionally mirrors much of it but adds agency/team behaviour. Keep both in mind when changing shared product behaviour: a fix applied to only one can create product drift.

```txt
apps/web/src/
├── main.tsx                 React bootstrap
├── app/App.tsx              App composition/providers
├── auth/                    Firebase auth state, actions, session state
├── routes/                  Router, guards, page registry, onboarding order, host mode
├── pages/                   Route-level product pages
│   ├── onboarding/          Profile, freelancer type, username, avatar steps
│   └── tasks/               Project task list/Kanban/Gantt/budget UI
├── billing/                 Billing context, pricing, checkout, entitlement UI/route guards
├── components/              Layout, reusable UI, auth, branding, PDF, tour, billing components
├── lib/                     API client, Firebase, Drive, local-first sync/outbox, templates, validation
└── styles/                  Global CSS
```

The normal frontend flow is:

```txt
main.tsx → App providers → router/guards → page
page/form → shared validation + apiClient → Worker API
Worker response → query/local state → page UI
```

The public route set includes login/signup, proposal viewing, contract signing, project portals, feedback forms, and public booking. Auth guards send unauthenticated users through the auth/onboarding flow before protected workspace pages are available.

`apps/landing` has the same Vite/React shape but is purpose-built for public marketing: its build first runs `scripts/generate-seo-pages.mjs`, then builds the static app. `apps/admin` is a minimal internal React admin surface with its own Firebase/API helpers.

## Worker hierarchy

```txt
apps/worker/
├── src/index.ts             Worker fetch + scheduled entry point
├── src/router.ts            Top-level HTTP router and idempotency wrapper
├── src/env.ts               TypeScript declaration of Worker configuration
├── src/responses.ts         Standard CORS/JSON/error response helpers
├── src/idempotencyStore.ts  Replay persistence for mutating requests
├── src/scheduled.ts         Five-minute reminders and workflow automations
├── src/auth/                Firebase identity, auth routes, profiles, auth email, Google access token
├── src/growth/              Core product routes and Firestore data operations
├── src/billing/             Checkout, webhooks, entitlements, quota, settings
├── src/meetings/            Calendar/Meet integration + meeting email templates
├── src/mail/                ZeptoMail transport and shared client-email layouts/templates
├── src/contracts/           Contract-specific email templates
├── src/integrations/        Google Drive and WordPress routes
├── src/admin/               Admin routes and Firestore admin storage
├── src/agency/              Agency data storage
├── src/team/                Team invite/membership routes
├── src/community/           Community routes
├── scripts/email-preview.ts Email-template preview helper
└── wrangler.toml            Worker deployment/routing/cron configuration
```

Request routing moves as follows:

```txt
HTTP request
  → router.ts
  → route family (auth / growth / billing / integrations / admin / team / community)
  → token + workspace context + entitlement check
  → Zod validation
  → Firestore store and/or external provider
  → standard JSON response
```

`growth/growthRoutes.ts` is the largest product route family. `growth/firestoreGrowthStore.ts` owns the corresponding Firestore record mapping and persistence. Do not add a new frontend-only workflow if it changes protected business data: add or extend the Worker route and store operation instead.

## Shared packages

```txt
packages/config/src/index.ts
  Shared app navigation and reserved API route-group constants.

packages/shared/src/index.ts
  Main domain schemas: clients, leads, pipeline, proposals, projects, invoices,
  contracts, payments/money, feedback, settings, public entities, and API shapes.

packages/shared/src/auth.ts
  Auth, consent, username, onboarding, and session schemas.

packages/shared/src/billing.ts
  Plan IDs, feature entitlements, quotas, billing context/error types.

packages/shared/src/agency.ts
  Agency roles, module permissions, config, invites, and related schemas.
```

When a backend request and frontend form need the same contract, look in `packages/shared` first. It is the intended common language between the applications and Worker.

## Key business-data flow

```txt
Create lead/client
  → Worker validates workspace + plan
  → Firestore workspace collection
  → frontend refreshes workspace data

Send proposal / contract / invoice / portal
  → Worker validates document state + email quota
  → persists state transition in Firestore
  → invokes ZeptoMail (best effort after persistence)
  → records usage / operational email event

Confirm meeting
  → Worker verifies freelancer permission
  → creates Calendar + Meet artifact
  → persists confirmed state
  → sends client/freelancer emails

Scheduled worker every 5 minutes
  → lists eligible workspaces
  → checks billing/automation settings
  → sends due/follow-up/reminder work once using automationDispatches claims
```

## Tests and release checks

- `apps/worker/src/billing/entitlements.test.ts` is the focused entitlement check.
- `scripts/release-self-check.ts` and `scripts/run-release-self-check.mjs` provide release checks.
- App scripts provide `typecheck` and `build`; root commands run them across workspaces.
- `apps/web` and `apps/agency` also have a `check:local-first` script for their local-first data behaviour.

Useful root commands:

```sh
npm run dev
npm run dev -w @centralee/worker
npm run typecheck
npm run build
npm run check:release
```

## Change guide

| If changing… | Start with… |
| --- | --- |
| Product page or interaction | `apps/web/src/pages/`, then check equivalent `apps/agency/src/pages/`. |
| Route visibility/navigation | `packages/config/src/index.ts`, frontend `routes/`, layout/page registry. |
| API/business mutation | `apps/worker/src/router.ts` and the relevant route family/store. |
| Entity shape or validation | `packages/shared/src/`, then callers in frontend and Worker. |
| Paid feature or limit | `packages/shared/src/billing.ts` and Worker `billing/entitlements.ts`. |
| Client email | Worker `mail/`, `meetings/`, `contracts/`, or caller in `growth/`; preserve quota checks. |
| External integration | `apps/worker/src/integrations/` and the relevant frontend `lib/` helper. |
| Public marketing/SEO | `apps/landing/src/` and its generation script. |

## Important repository realities

- The top-level README contains older scaffold wording and does not fully describe current implementation; read source routes and schemas for current truth.
- `apps/web` and `apps/agency` have significant mirrored code. Treat them as coupled product surfaces until/unless the repository explicitly consolidates them.
- There are existing untracked technical planning documents under `docs/technical/`; do not overwrite them when making unrelated changes.
- Never put real keys, product IDs, or service-account content in Markdown, frontend code, commits, or tickets.

