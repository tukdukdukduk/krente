# Initial Scaffold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the first Centralee monorepo scaffold for the React web app, Cloudflare Worker API, shared schemas, and shared config.

**Architecture:** The repository uses npm workspaces with separate apps for the browser and Worker, plus shared packages for Zod schemas and cross-app constants. The scaffold exposes the planned product routes without implementing deep business workflows yet.

**Tech Stack:** React, TypeScript, Vite, Cloudflare Workers, Firebase Auth, Zod, TanStack Query, React Router, Tailwind CSS, Vitest.

---

### Task 1: Workspace Structure

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `.env.example`
- Modify: `README.md`

- [x] **Step 1: Add npm workspace manifest**

Create root scripts for `build`, `typecheck`, `test`, and `dev`, with workspaces for `apps/*` and `packages/*`.

- [x] **Step 2: Add shared TypeScript defaults**

Create strict TypeScript compiler options used by every package.

- [x] **Step 3: Add environment example**

Document Firebase, API, ImageKit, Brevo, and ZeptoMail variables without adding secrets.

### Task 2: Shared Packages

**Files:**
- Create: `packages/shared/*`
- Create: `packages/config/*`

- [x] **Step 1: Add route and API constants**

Create route lists for the web app and API route groups.

- [x] **Step 2: Add shared schemas**

Create initial Zod schemas for API response envelopes, clients, leads, invoices, and upload signature requests.

- [x] **Step 3: Add package-level tests**

Add Vitest tests for route constants and schema behavior.

### Task 3: Web App Shell

**Files:**
- Create: `apps/web/*`

- [x] **Step 1: Add Vite React app config**

Create package manifest, Vite config, TypeScript configs, Tailwind config, PostCSS config, and HTML entrypoint.

- [x] **Step 2: Add route shell**

Create public login/signup routes, protected app routes, and the left-sidebar layout.

- [x] **Step 3: Add page placeholders**

Create dashboard, CRM, pipeline, leads, clients, projects, invoices, contracts, payments, and settings pages.

- [x] **Step 4: Add smoke tests**

Add tests covering the route registry and sidebar-visible pages.

### Task 4: Worker API Shell

**Files:**
- Create: `apps/worker/*`

- [x] **Step 1: Add Worker config**

Create package manifest, TypeScript config, Wrangler config, and Worker test config.

- [x] **Step 2: Add API router**

Create `/health`, `/v1/auth/session`, and placeholder route-group responses.

- [x] **Step 3: Add response helpers**

Create consistent success/error JSON response helpers matching `docs/api.md`.

- [x] **Step 4: Add Worker tests**

Add Vitest tests for health, session auth failure, and unknown route behavior.

### Task 5: Verification

**Files:**
- No new files.

- [x] **Step 1: Check local runtime**

Run `node --version && npm --version`.

Expected in current environment: unavailable, so package installation and Node-based verification cannot run locally.

- [x] **Step 2: Verify scaffold statically**

Inspect created files and git status. Defer `npm install`, `npm run typecheck`, `npm test`, and `npm run build` until Node.js is installed.

