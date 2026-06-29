# Invoices And Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first real invoice workflow with explicit creation modes, editable invoice snapshots, per-invoice payment-method selection, and workspace settings that provide invoice defaults.

**Architecture:** Extend the shared schema package first so the worker and web app use the same invoice/settings contracts. Implement new worker endpoints in the existing growth route/store path, then replace the placeholder web pages with API-backed settings and invoices pages that follow the same practical form-and-table pattern as projects.

**Tech Stack:** TypeScript, Zod, React, Vitest, Cloudflare Worker, Firestore REST

---

### Task 1: Define shared invoice and settings contracts

**Files:**
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/tests/schemas.test.ts`

- [ ] Add Zod schemas and exported types for invoice settings, payment methods, invoice snapshots, invoice line items, invoice create/update payloads, invoice linked modes, and invoice records.
- [ ] Add schema tests covering manual-recipient invoices, settings defaults, and per-invoice payment method subsets.

### Task 2: Add worker route coverage for invoices and settings

**Files:**
- Modify: `apps/worker/src/router.ts`
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/tests/router.test.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] Write failing route tests for authenticated access to `/v1/invoices` and `/v1/settings`.
- [ ] Extend the growth store interface and growth routes for `GET/PATCH /v1/settings`, `GET/POST /v1/invoices`, and `PATCH /v1/invoices/:invoiceId`.
- [ ] Keep invoice creation mode explicit and validate request bodies with shared schemas.

### Task 3: Implement Firestore-backed invoice and settings persistence

**Files:**
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] Add Firestore mapping helpers for workspace invoice settings, invoice snapshots, linked records, and line items.
- [ ] Implement settings read/update with sensible defaults when no record exists yet.
- [ ] Implement invoice list/create/update behavior that prefills from settings plus optional project/contract linkage, while persisting editable snapshots on the invoice record.

### Task 4: Build the settings page

**Files:**
- Modify: `apps/web/src/pages/SettingsPage.tsx`
- Add: `apps/web/tests/settings-page.test.tsx`

- [ ] Write a failing page test for loading settings, editing business defaults, and saving them.
- [ ] Replace the placeholder page with an API-backed settings form for business details, address, invoice defaults, tax defaults, and available payment methods.

### Task 5: Build the invoices page

**Files:**
- Modify: `apps/web/src/pages/InvoicesPage.tsx`
- Add: `apps/web/tests/invoices-page.test.tsx`

- [ ] Write a failing page test for creating a standalone invoice with a manual recipient and a chosen payment-method subset.
- [ ] Replace the placeholder page with an API-backed invoice index plus creation form using explicit modes, editable recipient fields, line items, due date defaults, and per-invoice payment method selection.

### Task 6: Verify targeted behavior

**Files:**
- None

- [ ] Run `npm run test -w @centralee/shared -- schemas.test.ts` or the workspace test command that covers the shared schema changes.
- [ ] Run `npm run test -w @centralee/worker -- router.test.ts pipeline.test.ts` or equivalent focused worker tests.
- [ ] Run `npm run test -w @centralee/web -- invoices-page.test.tsx settings-page.test.tsx projects-page.test.tsx routes.test.tsx` or equivalent focused web tests.
- [ ] Run `npm run typecheck`.
