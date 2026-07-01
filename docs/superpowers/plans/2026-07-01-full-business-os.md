# Full Business OS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build real CRM, contracts with electronic signature audit trail, payments, and internal accounting workflows for Centralee.

**Architecture:** Extend shared Zod schemas first so the web app and Worker use the same contracts. Add Worker methods and routes for contracts, public signing, money/accounting, and CRM aggregation. Replace the placeholder React pages with API-backed operational pages using the existing table/form/card vocabulary.

**Tech Stack:** React, TypeScript, React Router, Cloudflare Workers, Firestore REST, Zod, Vitest, Tailwind CSS.

---

### Task 1: Shared Schemas And Route Constants

**Files:**
- Modify: `packages/config/src/index.ts`
- Modify: `packages/config/tests/routes.test.ts`
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/tests/schemas.test.ts`

- [x] Add `/v1/crm`, `/v1/contracts`, and `/v1/money` as implemented API route groups.
- [x] Add schemas and exported types for contracts, public signing, audit events, money entries, accounting accounts, journal entries, money summary, and CRM summary.
- [x] Add schema tests for electronic-signature consent, audit hashes, balanced journals, non-negative money entries, and CRM summary parsing.
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/shared -- schemas.test.ts`
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/config`

### Task 2: Worker Contracts And Public Signing

**Files:**
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/tests/router.test.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [x] Extend `GrowthStore` with contract and signing methods.
- [x] Implement contract document mapping, template defaults, linked snapshots, content hashing, signing-token hashing, audit hash chaining, and signature certificate creation.
- [x] Route `GET /v1/contracts`, `POST /v1/contracts`, `PATCH /v1/contracts/:contractId`, and `POST /v1/contracts/:contractId/send`.
- [x] Route `GET /v1/public/contracts/:signingToken` and `POST /v1/public/contracts/:signingToken/sign`.
- [x] Add route tests proving sent contracts expose a public signing payload and signing records IP/user-agent audit data.
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- router.test.ts pipeline.test.ts`

### Task 3: Worker Money, Accounting, And CRM

**Files:**
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [x] Extend `GrowthStore` with money/accounting and CRM methods.
- [x] Implement default chart of accounts, money entry persistence, balanced journal entry persistence, accounting summaries, and CRM aggregation.
- [x] Route `GET /v1/crm`, `GET /v1/money`, `GET/POST /v1/money/entries`, `GET/POST /v1/money/accounts`, and `GET/POST /v1/money/journal-entries`.
- [x] Add tests for unbalanced journal rejection, money summary derivation, and CRM timeline aggregation.
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/worker -- pipeline.test.ts`

### Task 4: Web Pages

**Files:**
- Modify: `apps/web/src/routes/router.tsx`
- Modify: `apps/web/src/pages/CrmPage.tsx`
- Modify: `apps/web/src/pages/ContractsPage.tsx`
- Modify: `apps/web/src/pages/PaymentsPage.tsx`
- Create: `apps/web/src/pages/PublicContractSigningPage.tsx`
- Create: `apps/web/tests/crm-page.test.tsx`
- Create: `apps/web/tests/contracts-page.test.tsx`
- Create: `apps/web/tests/payments-page.test.tsx`
- Create: `apps/web/tests/public-contract-signing-page.test.tsx`

- [x] Replace placeholder CRM with an API-backed summary, relationship table, and timeline.
- [x] Replace placeholder Contracts with template creation, editor, send action, contract table, and signed audit display.
- [x] Replace placeholder Payments with money summary, money entry form, chart of accounts, journal form, and accounting reports.
- [x] Add public contract signing route and page.
- [x] Add web tests for all four pages.
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run test -w @centralee/web -- crm-page.test.tsx contracts-page.test.tsx payments-page.test.tsx public-contract-signing-page.test.tsx`

### Task 5: Full Verification

**Files:**
- No new files.

- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run typecheck`
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm test`
- [x] Run: `PATH=/home/primal/.local/node-v24.14.1-linux-x64/bin:$PATH npm run build`
- [x] Review `git diff --stat` and `git status --short`.
