# Complete System Architecture & File-by-File Audit (`systum.md`)

This document provides a complete, exhaustive, in-depth architectural breakdown and audit of every file and directory within the **Centralee** monorepo repository (`/home/primal/Sandilyapoorv/Freelancer`).

---

## 1. Monorepo Overview & High-Level Architecture

Centralee is an all-in-one business management platform designed for freelancers and small agencies. The codebase is organized as a monorepo containing front-end applications, a backend API worker, shared libraries, marketing media generation engines, prospect scraping pipelines, and documentation.

```
/home/primal/Sandilyapoorv/Freelancer
├── apps/
│   ├── admin/            # Internal Admin Portal (React + Vite + Firebase)
│   ├── landing/          # Public Marketing Site & SEO Engine (React + Vite + SSG)
│   ├── web/              # Primary SaaS Web App (React + Vite + Local-First IDB + Hono Sync)
│   └── worker/           # Serverless Backend API (Cloudflare Worker + Hono + Firestore)
├── packages/
│   ├── config/           # Shared TSConfig & tooling standards
│   └── shared/           # Shared TypeScript types, auth helpers, billing limits
├── docs/                 # Product, Business, Design, Technical, & Operations Documentation
├── freelance-users/      # Prospect scrapers, lead databases (1,500+ files), outreach Python scripts
├── integrations/         # WordPress plugin for embeddable lead capture
├── marketing/            # Remotion dynamic video & GIF rendering suites + Brand assets
├── newdesign/            # Standalone design static bundle export
└── scripts/              # Pre-release self-check & validation automation
```

---

## 2. Root-Level Files & Workspace Configurations

| File Path | Description | Status & Assessment |
| :--- | :--- | :--- |
| [package.json](file:///home/primal/Sandilyapoorv/Freelancer/package.json) | Root workspace manifest defining monorepo packages (`apps/*`, `packages/*`) and global scripts (`dev`, `build`, `typecheck`). | **Active / Essential** |
| [package-lock.json](file:///home/primal/Sandilyapoorv/Freelancer/package-lock.json) | Primary npm dependency lockfile for the monorepo root. | **Active / Essential** |
| [pnpm-lock.yaml](file:///home/primal/Sandilyapoorv/Freelancer/pnpm-lock.yaml) | Redundant pnpm lockfile. | ⚠️ **Obsolete**: Monorepo uses npm workspace scripts; pnpm lockfile creates dependency confusion. |
| [tsconfig.base.json](file:///home/primal/Sandilyapoorv/Freelancer/tsconfig.base.json) | Base TypeScript configuration extended by all packages and web applications. | **Active / Essential** |
| [.env.example](file:///home/primal/Sandilyapoorv/Freelancer/.env.example) | Example environment variables file defining Firebase, Brevo, ZeptoMail, and Razorpay keys for dev. | **Active / Essential** |
| [.env.deploy](file:///home/primal/Sandilyapoorv/Freelancer/.env.deploy) | Cloudflare Worker and Pages deployment environment configuration template. | **Active / Essential** |
| [.gitignore](file:///home/primal/Sandilyapoorv/Freelancer/.gitignore) | Git ignore patterns for `node_modules`, `.env`, build dists, and `.wrangler` state. | **Active** (Needs update for `.pyc` and `dist/`) |
| [.nvmrc](file:///home/primal/Sandilyapoorv/Freelancer/.nvmrc) | Pins Node.js runtime version for local and CI environments. | **Active** |
| [deploy.sh](file:///home/primal/Sandilyapoorv/Freelancer/deploy.sh) | Automated bash deployment script for Cloudflare Workers & Pages builds. | **Active / Operations** |
| [PRODUCT.md](file:///home/primal/Sandilyapoorv/Freelancer/PRODUCT.md) | High-level product thesis, vision statement, target audience personas, and feature milestone roadmap. | **Active Documentation** |
| [README.md](file:///home/primal/Sandilyapoorv/Freelancer/README.md) | Primary project setup guide, monorepo architecture diagram, and run instructions. | **Active Documentation** |
| [Pricing_Plans_and_Features.csv](file:///home/primal/Sandilyapoorv/Freelancer/Pricing_Plans_and_Features.csv) | CSV export of pricing matrix (Starter, Professional, Agency features). | ⚠️ **Misplaced**: Move to `docs/business/` |
| [Pricing_Plans_and_Features.xlsx](file:///home/primal/Sandilyapoorv/Freelancer/Pricing_Plans_and_Features.xlsx) | Excel version of pricing plan feature matrix. | ⚠️ **Misplaced**: Move to `docs/business/` |
| [sample-leads-import.csv](file:///home/primal/Sandilyapoorv/Freelancer/sample-leads-import.csv) | Test lead data file for verifying CRM CSV import functionality. | ⚠️ **Development Artifact**: Move to test fixtures |
| [screencapture-hellobonsai-pricing-2026-07-21-12_59_10.png](file:///home/primal/Sandilyapoorv/Freelancer/screencapture-hellobonsai-pricing-2026-07-21-12_59_10.png) | 3.3MB raw binary screenshot of HelloBonsai competitor pricing page. | ⚠️ **Misplaced / Obsolete**: Move to `docs/research/` or remove |
| [verified_agencies_1000.xlsx](file:///home/primal/Sandilyapoorv/Freelancer/verified_agencies_1000.xlsx) | 201KB dataset of 1,000 verified agencies. | ⚠️ **Misplaced**: Move to `freelance-users/` |

---

## 3. Primary Applications (`apps/`)

### 3.1 Backend Worker API (`apps/worker`)

Cloudflare Worker API built with Hono and Cloudfirestore, delivering high-speed serverless endpoints for authentication, CRM data persistence, automated emails, subscription billing, and meeting management.

#### Top-level Worker Files
- [apps/worker/wrangler.toml](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/wrangler.toml): Cloudflare Worker config binding routes, environment variables, and cron triggers.
- [apps/worker/package.json](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/package.json): Dependencies for Hono, Firebase Admin, Brevo, ZeptoMail, and Razorpay SDKs.
- [apps/worker/tsconfig.json](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/tsconfig.json): Worker TypeScript configuration.
- [apps/worker/src/index.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/index.ts): Main Worker entry point exporting Hono fetch router and cron scheduled handler.
- [apps/worker/src/router.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/router.ts): Primary HTTP router mounting domain sub-routers (`/api/auth`, `/api/growth`, `/api/billing`, etc.).
- [apps/worker/src/env.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/env.ts): Strongly typed environment variable bindings helper.
- [apps/worker/src/responses.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/responses.ts): Standardized HTTP API response helpers (JSON error, success wrappers).
- [apps/worker/src/scheduled.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/scheduled.ts): Cron execution handler for recurring invoices, payment reminders, and trial expiration checks.
- [apps/worker/src/idempotencyStore.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/idempotencyStore.ts): Idempotency key storage handler to prevent double-charging or duplicate API executions.

#### Domain Submodules (`apps/worker/src/`)
- **Admin**:
  - [apps/worker/src/admin/adminRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/admin/adminRoutes.ts): Internal endpoints for managing system users and metrics.
  - [apps/worker/src/admin/adminStore.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/admin/adminStore.ts): Firestore access layer for platform admin telemetry.
- **Auth**:
  - [apps/worker/src/auth/authRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/authRoutes.ts): User login, signup, session verification, and password reset API.
  - [apps/worker/src/auth/firebaseIdentity.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/firebaseIdentity.ts): Verifies Firebase Auth JWT tokens and extracts user claims.
  - [apps/worker/src/auth/firestoreAuthStore.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/firestoreAuthStore.ts): User profile database mutations in Cloud Firestore.
  - [apps/worker/src/auth/brevo.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/brevo.ts): Brevo API integration for authentication email delivery.
  - [apps/worker/src/auth/googleAccessToken.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/googleAccessToken.ts): OAuth token refresh helper for Google API access.
  - [apps/worker/src/auth/emailTemplates.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/auth/emailTemplates.ts): Transactional HTML templates for authentication emails.
- **Billing**:
  - [apps/worker/src/billing/billingRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/billing/billingRoutes.ts): Subscription management, Razorpay webhooks, order creation, and signature validation.
  - [apps/worker/src/billing/entitlements.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/billing/entitlements.ts): Tier enforcement rules (Starter vs Pro vs Agency feature access).
  - [apps/worker/src/billing/commercialSettings.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/billing/commercialSettings.ts): Commercial pricing parameters and feature thresholds.
  - [apps/worker/src/billing/automationSettingsRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/billing/automationSettingsRoutes.ts): Configurable automation rules endpoints.
  - [apps/worker/src/billing/entitlements.test.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/billing/entitlements.test.ts): Unit tests for entitlement calculations.
- **Growth (CRM Core)**:
  - [apps/worker/src/growth/growthRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/growth/growthRoutes.ts): CRM endpoints for clients, leads, proposals, contracts, invoices, and public portal view.
  - [apps/worker/src/growth/firestoreGrowthStore.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/growth/firestoreGrowthStore.ts): Master database engine managing workspace entities in Cloud Firestore.
  - [apps/worker/src/growth/workflowRules.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/growth/workflowRules.ts): Lead state transition and workflow automation trigger logic.
- **Mail & Communication**:
  - [apps/worker/src/mail/zeptomail.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/mail/zeptomail.ts): ZeptoMail API client for high-deliverability workspace transactional emails.
  - [apps/worker/src/mail/workspaceEmailTemplates.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/mail/workspaceEmailTemplates.ts): Dynamic email templates for proposals, invoices, and client notifications.
  - [apps/worker/src/mail/emailLayout.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/mail/emailLayout.ts): Responsive email HTML wrapper with branded styling.
- **Meetings**:
  - [apps/worker/src/meetings/googleCalendar.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/meetings/googleCalendar.ts): Syncs client bookings with Google Calendar via OAuth API.
  - [apps/worker/src/meetings/emailTemplates.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/meetings/emailTemplates.ts): Calendar invite confirmation and reminder email templates.
  - [apps/worker/src/meetings/zeptomail.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/meetings/zeptomail.ts): Email dispatch wrapper for calendar bookings.
- **Integrations**:
  - [apps/worker/src/integrations/googleDrive.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/integrations/googleDrive.ts): Google Drive file upload and folder creation endpoints.
  - [apps/worker/src/integrations/wordpress.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/integrations/wordpress.ts): API receiver for WordPress plugin lead submissions.
- **Community**:
  - [apps/worker/src/community/communityRoutes.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/src/community/communityRoutes.ts): Freelancer community post feeds and discussion threads API.
- **Scripts**:
  - [apps/worker/scripts/email-preview.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/worker/scripts/email-preview.ts): CLI utility for previewing compiled HTML email templates locally.

---

### 3.2 SaaS Web Application (`apps/web`)

The main web application built with React, Vite, Tailwind CSS, Lucide icons, and an IndexedDB local-first storage layer with background mutation syncing.

#### Top-level Application Setup
- [apps/web/vite.config.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/vite.config.ts): Vite build configuration with path aliases and dev server proxies.
- [apps/web/tsconfig.json](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/tsconfig.json): TypeScript setup for React app.
- [apps/web/package.json](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/package.json): Frontend dependencies (React, Lucide, Tailwind, Sonner, IDB, PDF renderer).
- [apps/web/index.html](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/index.html): SPA HTML shell.
- [apps/web/src/main.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/main.tsx): DOM root initialization.
- [apps/web/src/app/App.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/app/App.tsx): Root component mounting AuthProvider, BillingProvider, and Router.

#### Routing & State Management (`apps/web/src/routes/` & `auth/` & `billing/`)
- [apps/web/src/routes/router.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/routes/router.tsx): Client-side router handling public, authenticated, onboarding, and public client portal routes.
- [apps/web/src/routes/pageRegistry.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/routes/pageRegistry.tsx): Route metadata definitions and navigation menu mappings.
- [apps/web/src/routes/AuthGuards.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/routes/AuthGuards.tsx): Protects private routes based on user login state.
- [apps/web/src/routes/onboardingOrder.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/routes/onboardingOrder.ts): Multi-step onboarding navigation sequence.
- [apps/web/src/routes/hostMode.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/routes/hostMode.ts): Detects domain/subdomain context (e.g. public portal vs app).
- [apps/web/src/auth/AuthProvider.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/auth/AuthProvider.tsx): Authentication context provider handling Firebase sign-in and token state.
- [apps/web/src/auth/authActions.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/auth/authActions.ts): Login, register, logout, and password reset actions.
- [apps/web/src/auth/sessionActivity.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/auth/sessionActivity.ts): User activity listener for idle timeouts.
- [apps/web/src/auth/sessionSnapshot.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/auth/sessionSnapshot.ts): Caches session tokens and workspace context locally.
- [apps/web/src/billing/BillingProvider.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/billing/BillingProvider.tsx): Subscription state provider exposing current tier and entitlements.
- [apps/web/src/billing/checkout.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/billing/checkout.ts): Razorpay Checkout SDK loader and signature callback verifier.
- [apps/web/src/billing/pricing.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/billing/pricing.ts): Pricing plan definitions and currency conversion logic.
- [apps/web/src/billing/entitlementUi.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/billing/entitlementUi.ts): Maps user feature access to UI lock states.
- [apps/web/src/billing/routeEntitlements.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/billing/routeEntitlements.ts): Guard mapping feature paywalls to application routes.

#### Local Data Persistence & API Layer (`apps/web/src/lib/`)
- [apps/web/src/lib/idbStorage.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/idbStorage.ts): IndexedDB database engine for offline storage of workspace data.
- [apps/web/src/lib/mutationOutbox.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/mutationOutbox.ts): Queues offline user mutations and syncs them to worker backend when reconnected.
- [apps/web/src/lib/syncWorkspaceData.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/syncWorkspaceData.ts): Bi-directional background data synchronization controller.
- [apps/web/src/lib/workspaceSnapshots.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/workspaceSnapshots.ts): Takes local state snapshots for fast application boot time.
- [apps/web/src/lib/apiClient.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/apiClient.ts): Central HTTP client for backend REST API calls.
- [apps/web/src/lib/firebase.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/firebase.ts): Client-side Firebase App initialization.
- [apps/web/src/lib/googleDrive.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/googleDrive.ts): Client integration for picking and attaching Google Drive files.
- [apps/web/src/lib/proposalTemplates.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/proposalTemplates.ts): Pre-built proposal boilerplate templates (Web Dev, Design, Marketing).
- [apps/web/src/lib/contractTemplates.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/contractTemplates.ts): Standard legal contract templates for freelancers.
- [apps/web/src/lib/inputValidation.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/inputValidation.ts): Form field input sanitization and validation utilities.
- [apps/web/src/lib/pageTourRegistry.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/pageTourRegistry.ts): Product tour configurations for feature onboarding.
- [apps/web/src/lib/pageTours.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/pageTours.ts): Driver helper for interactive product walkthrough steps.
- [apps/web/src/lib/theme.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/theme.ts): Dark/light theme state manager and CSS variable injection.
- [apps/web/src/lib/utils.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/lib/utils.ts): Helper utilities (`clsx`, `tailwind-merge`).

#### Main UI Pages (`apps/web/src/pages/`)
- [DashboardPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/DashboardPage.tsx): Main dashboard summarizing active projects, open invoices, income charts, and urgent tasks.
- [ClientsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/ClientsPage.tsx): Client CRM list, contact cards, activity history, and client creation modal.
- [LeadsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/LeadsPage.tsx): Lead pipeline board, stage tracking, lead scoring, and qualified lead conversion.
- [PipelinePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PipelinePage.tsx): Visual Kanban deal pipeline for tracking prospective work.
- [ProjectsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/ProjectsPage.tsx): Project management view (milestones, deliverables, task boards, time tracking).
- [ProposalsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/ProposalsPage.tsx): Proposal builder, custom line items, fee breakdowns, and client sending.
- [ContractsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/ContractsPage.tsx): Contract generation, variable binding, clause editor, and signature tracking.
- [InvoicesPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/InvoicesPage.tsx): Invoice creation, recurring billing, line items, PDF exports, and payment link generator.
- [PaymentsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PaymentsPage.tsx): Transaction history, received payments, and payout settings.
- [CrmPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/CrmPage.tsx): Integrated CRM overview combining clients, contacts, notes, and activity timeline.
- [CommunityPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/CommunityPage.tsx): Freelancer network feed for sharing advice, leads, and feedback.
- [StoragePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/StoragePage.tsx): Workspace cloud file manager for project assets and attachments.
- [AccountPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/AccountPage.tsx): User profile settings, security settings, and avatar upload.
- [SettingsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/SettingsPage.tsx): Workspace branding settings, currency preferences, email signature, and team options.
- [PricingPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PricingPage.tsx): In-app subscription plan selection and feature comparison table.
- [NotificationsPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/NotificationsPage.tsx): Activity notifications inbox (proposal views, contract signatures, payment receipts).
- [LoginPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/LoginPage.tsx): Authentication sign-in page with email/password and Google login.
- [SignupPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/SignupPage.tsx): New user registration page.
- [AuthActionPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/AuthActionPage.tsx): Handles Firebase auth callbacks (password reset confirmation, email verification).
- [MarketingLandingPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/MarketingLandingPage.tsx): Embedded landing view for root domain sessions.
- [ThemePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/ThemePage.tsx): Theme customization page for tweaking primary brand colors.
- [PageShell.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PageShell.tsx): Reusable layout page wrapper with header title and actions.
- [NotFoundPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/NotFoundPage.tsx): 404 Error page.
- [RazorpayTestPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/RazorpayTestPage.tsx): ⚠️ **Dev Test Page**: Test page for verifying ₹1 test payments.
- [RazorpayLiveSmokePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/RazorpayLiveSmokePage.tsx): ⚠️ **Dev Smoke Test Page**: Real ₹10 live payment checkout smoke test page.

#### Public Client Portal Pages (`apps/web/src/pages/`)
- [PublicProposalPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PublicProposalPage.tsx): Client-facing interactive proposal acceptance page.
- [PublicContractSigningPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PublicContractSigningPage.tsx): Client-facing legal contract review and digital signature page.
- [PublicProjectPortalPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PublicProjectPortalPage.tsx): Client-facing project portal for reviewing progress, deliverables, and invoices.
- [PublicFeedbackPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PublicFeedbackPage.tsx): Client feedback submission page.
- [PublicCustomFeedbackFormPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/PublicCustomFeedbackFormPage.tsx): Customizable client survey submission page.

#### User Onboarding (`apps/web/src/pages/onboarding/`)
- [ProfileOnboardingPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/onboarding/ProfileOnboardingPage.tsx): Step 1: Business name and primary industry selection.
- [FreelancerTypePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/onboarding/FreelancerTypePage.tsx): Step 2: Solo freelancer vs agency size selection.
- [UsernamePage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/onboarding/UsernamePage.tsx): Step 3: Custom public profile handle selection.
- [AvatarPage.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/onboarding/AvatarPage.tsx): Step 4: Profile photo and workspace logo setup.

#### Task Views (`apps/web/src/pages/tasks/`)
- [TaskKanbanBoard.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/tasks/TaskKanbanBoard.tsx): Drag-and-drop task board grouped by status columns.
- [TaskGanttTimeline.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/tasks/TaskGanttTimeline.tsx): Timeline view mapping task dates and project milestones.
- [TaskListView.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/tasks/TaskListView.tsx): Tabular list view with sorting and bulk actions.
- [ProjectBudgetPanel.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/tasks/ProjectBudgetPanel.tsx): Budget tracking panel showing billable hours vs fixed project caps.
- [TaskBoardDrawer.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/pages/tasks/TaskBoardDrawer.tsx): Side drawer for editing task details, comments, and attachments.

#### UI Primitives & Billing Modals (`apps/web/src/components/`)
- **Layout**:
  - [AppLayout.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/layout/AppLayout.tsx): Primary dashboard sidebar navigation and top bar container.
  - [NotificationsDropdown.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/layout/NotificationsDropdown.tsx): Header dropdown showing recent notifications.
  - [AuthLayout.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/AuthLayout.tsx): Split-screen layout wrapper for auth forms.
  - [BrandMark.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/BrandMark.tsx): Centralee logo component.
  - [ScrollToTop.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/ScrollToTop.tsx): Automatically resets page scroll on route change.
  - [ThemeProvider.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/ThemeProvider.tsx): React context for dark/light UI mode.
- **PDF & Tours**:
  - [DocumentPdfModal.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/pdf/DocumentPdfModal.tsx): Live PDF generator & preview modal for invoices and contracts.
  - [PageTour.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/tour/PageTour.tsx): Interactive highlight popovers for new user page tours.
- **Billing Primitives**:
  - [PlanBadge.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/billing/PlanBadge.tsx): Visual pill badge displaying subscription level.
  - [UsageMeter.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/billing/UsageMeter.tsx): Progress bar displaying quota usage (e.g. 8/10 active proposals).
  - [LockedFeature.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/billing/LockedFeature.tsx): Overlay lock shield for premium features.
  - [UpgradeDialog.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/web/src/components/billing/UpgradeDialog.tsx): Subscription upgrade checkout modal.
- **UI System primitives (`apps/web/src/components/ui/`)**:
  - `badge.tsx`, `button.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `label.tsx`, `popover.tsx`, `separator.tsx`, `sheet.tsx`, `skeleton.tsx`, `sonner.tsx`, `table.tsx`, `tooltip.tsx`.

---

### 3.3 Landing Page Application (`apps/landing`)

Modern static-site generated landing page showcasing product features, dynamic experience simulators, comparison matrices, and programmatic SEO pages.

- [apps/landing/src/App.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/landing/src/App.tsx): Main landing page structure.
- [apps/landing/scripts/generate-seo-pages.mjs](file:///home/primal/Sandilyapoorv/Freelancer/apps/landing/scripts/generate-seo-pages.mjs): Generates static comparison pages for SEO keywords.
- [apps/landing/scripts/alias-stale-assets.mjs](file:///home/primal/Sandilyapoorv/Freelancer/apps/landing/scripts/alias-stale-assets.mjs): Asset path compatibility script.
- **Sections (`apps/landing/src/components/sections/`)**:
  - `Hero.tsx`: Dynamic hero banner with product preview.
  - `Problem.tsx`: Illustrates pain points of managing fragmented tools.
  - `Features.tsx`: Visual grid of feature highlights.
  - `ExperienceSimulator.tsx`: Interactive preview of client portal and contract signing experience.
  - `Workflow.tsx`: Workflow automation diagram.
  - `SearchCluster.tsx`: Programmatic SEO navigation links.
  - `FAQ.tsx`: Accordion answers to common questions.

---

### 3.4 Internal Admin Portal (`apps/admin`)

Vite + React internal portal for managing user accounts, checking system health, and viewing global platform telemetry.

- [apps/admin/src/App.tsx](file:///home/primal/Sandilyapoorv/Freelancer/apps/admin/src/App.tsx): Admin console view.
- [apps/admin/src/lib/api.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/admin/src/lib/api.ts): Admin API client for worker admin endpoints.
- [apps/admin/src/lib/firebase.ts](file:///home/primal/Sandilyapoorv/Freelancer/apps/admin/src/lib/firebase.ts): Admin Firebase auth initialization.

---

## 4. Shared Packages (`packages/`)

- [packages/shared/src/auth.ts](file:///home/primal/Sandilyapoorv/Freelancer/packages/shared/src/auth.ts): Shared authentication types and claims interfaces.
- [packages/shared/src/billing.ts](file:///home/primal/Sandilyapoorv/Freelancer/packages/shared/src/billing.ts): Shared subscription plan tier definitions and pricing models.
- [packages/shared/src/index.ts](file:///home/primal/Sandilyapoorv/Freelancer/packages/shared/src/index.ts): Main exports for `@centralee/shared`.
- [packages/config/src/index.ts](file:///home/primal/Sandilyapoorv/Freelancer/packages/config/src/index.ts): Monorepo tooling and TypeScript settings.

---

## 5. Marketing & Video Media Engines (`marketing/`)

Remotion video and GIF rendering projects used to build high-converting marketing materials, Instagram Reels, and product demo videos.

- **Brand Assets (`marketing/brand/`)**:
  - [brand-guidelines.md](file:///home/primal/Sandilyapoorv/Freelancer/marketing/brand/brand-guidelines.md): Brand color palettes, logo rules, typography guidelines.
  - SVGs & Decks: `centralee-lockup-forest.svg`, `centralee-lockup-light.svg`, `centralee-brand-deck.html`, `centrale.pdf`.
- **Email GIF Engine (`marketing/email-gif/`)**:
  - [src/EmailGif.tsx](file:///home/primal/Sandilyapoorv/Freelancer/marketing/email-gif/src/EmailGif.tsx): Remotion component animating workflow transition for email embeds.
- **Google Profile GIF Engine (`marketing/google-profile-gif/`)**:
  - [src/SquareGif.tsx](file:///home/primal/Sandilyapoorv/Freelancer/marketing/google-profile-gif/src/SquareGif.tsx): Square aspect-ratio animated banner for Google Business profiles.
- **Instagram Reel Engine (`marketing/instagram-reel-35s/`)**:
  - [src/CentraleeInstagramReel.tsx](file:///home/primal/Sandilyapoorv/Freelancer/marketing/instagram-reel-35s/src/CentraleeInstagramReel.tsx): 35-second vertical video sequence with timed sound effects and motion typography.
- **Product Demo Engine (`marketing/product-demo-video/`)**:
  - [src/CentraleeDemo.tsx](file:///home/primal/Sandilyapoorv/Freelancer/marketing/product-demo-video/src/CentraleeDemo.tsx): 20-second product demo video with code scenes, UI walkthroughs, and audio narration.

---

## 6. Lead Generation & Outreach Automation (`freelance-users/` & `integrations/`)

### Scrapers & Prospect Pipelines (`freelance-users/docs/research/prospects/`)
Contains 1,500+ files including scraped directory data (Awwwards, Webflow Partners, Clutch), candidate profiles, and Python automation scripts:

- [scripts/collect_webflow_partners.py](file:///home/primal/Sandilyapoorv/Freelancer/freelance-users/docs/research/prospects/scripts/collect_webflow_partners.py): Webflow agency partner scraper.
- [scripts/collect_clutch_video_editor_leads.py](file:///home/primal/Sandilyapoorv/Freelancer/freelance-users/docs/research/prospects/scripts/collect_clutch_video_editor_leads.py): Scraping script for video production agencies on Clutch.
- [scripts/send_web_developer_outreach.py](file:///home/primal/Sandilyapoorv/Freelancer/freelance-users/docs/research/prospects/scripts/send_web_developer_outreach.py): Automated cold email outreach dispatcher for web developer leads.
- [scripts/validate_candidates.py](file:///home/primal/Sandilyapoorv/Freelancer/freelance-users/docs/research/prospects/scripts/validate_candidates.py): Validates prospect emails and website URLs.
- ⚠️ **Cache Files**: `freelance-users/docs/research/prospects/scripts/__pycache__/send_video_editor_outreach.cpython-314.pyc` (PyCache file flagged as junk).

### WordPress Plugin (`integrations/wordpress/`)
- [centralee-lead-capture.php](file:///home/primal/Sandilyapoorv/Freelancer/integrations/wordpress/centralee-lead-capture.php): Custom WordPress plugin exposing shortcode `[centralee_lead_form]` to submit lead forms directly to Centralee CRM API worker.

---

## 7. Documentation Inventory (`docs/`)

- **Business & Pricing**:
  - [pricing-strategy.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/business/pricing-strategy.md): Pricing model analysis and tier structure.
  - [unit-economics.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/business/unit-economics.md): CAC, LTV, and margin projections.
  - [willingness-to-pay.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/business/willingness-to-pay.md): Target user budget research.
- **Design System**:
  - [design-system.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/design/design-system.md): Colors, typography, spacing, and micro-interaction tokens.
- **Product Strategy**:
  - [feature-inventory.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/product/feature-inventory.md): Master inventory of built vs planned features.
  - [master-product-problem-map.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/product/master-product-problem-map.md): Deep mapping of freelancer pain points to platform solutions.
  - [client-feedback-implementation-plan.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/product/client-feedback-implementation-plan.md): Client feedback roadmap.
- **Technical Architecture**:
  - [architecture.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/technical/architecture.md): Monorepo system architecture & sync design.
  - [data-model.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/technical/data-model.md): Firestore document schemas and IndexedDB store keys.
  - [email-system.md](file:///home/primal/Sandilyapoorv/Freelancer/docs/technical/email-system.md): ZeptoMail / Brevo transactional mail architecture.

---

## 8. Codebase Health & Obsolete / Problematic File Audit

The audit identified several categories of obsolete, redundant, or misplaced files that should be cleaned up or reorganized:

### 8.1 Junk & Cache Files (Candidate for Deletion)
1. `freelance-users/docs/research/prospects/scripts/__pycache__/send_video_editor_outreach.cpython-314.pyc`
   - *Reason*: Python bytecode file committed to git.
2. `newdesign/dist/` (`dist/assets/index-BdDD7lu9.js`, `dist/assets/index-DMEccXpv.css`, etc.)
   - *Reason*: Compiled production build output committed into source repository.
3. `pnpm-lock.yaml`
   - *Reason*: Duplicate lockfile at root (project uses `package-lock.json` and npm workspaces).

### 8.2 Misplaced Root Assets (Candidate for Relocation)
1. `screencapture-hellobonsai-pricing-2026-07-21-12_59_10.png` (3.3 MB)
   - *Recommendation*: Move to `docs/research/competitor-screenshots/` or remove if no longer needed.
2. `Pricing_Plans_and_Features.csv` & `Pricing_Plans_and_Features.xlsx`
   - *Recommendation*: Move to `docs/business/`
3. `verified_agencies_1000.xlsx` (201 KB) & `sample-leads-import.csv`
   - *Recommendation*: Move to `freelance-users/docs/research/prospects/`

### 8.3 Dev-Only Test Routes (Candidate for Isolation)
1. `apps/web/src/pages/RazorpayTestPage.tsx`
2. `apps/web/src/pages/RazorpayLiveSmokePage.tsx`
   - *Recommendation*: Wrap with `import.meta.env.DEV` guards or restrict access to admin-authenticated sessions only so public users cannot hit payment test routes in production.

---
*Generated by Antigravity System Audit.*
