# Proposals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first real Proposals module with lead-prefill, proposal status tracking, accepted-proposal tasks, and a conversion choice modal.

**Architecture:** Add proposal schemas to `@centralee/shared`, expose proposal methods through the Worker growth store/routes, and add a React page registered in the existing sidebar route registry. Keep downstream record creation out of this slice; conversion confirmation stores selected intent so no project, contract, or invoice is created without explicit freelancer confirmation.

**Tech Stack:** TypeScript, Zod, Cloudflare Worker, Firestore REST, React, React Router, Vitest, Testing Library.

---

## File Structure

- `packages/shared/src/index.ts`: proposal schemas and exported types.
- `packages/shared/tests/schemas.test.ts`: schema coverage for proposals.
- `packages/config/src/index.ts`: `/proposals` sidebar route and `/v1/proposals` API group.
- `packages/config/tests/routes.test.ts`: route group coverage.
- `apps/worker/src/growth/growthRoutes.ts`: authenticated and public proposal route validation and store interface.
- `apps/worker/src/growth/firestoreGrowthStore.ts`: Firestore proposal persistence.
- `apps/worker/tests/pipeline.test.ts`: authenticated proposal route behavior.
- `apps/web/src/pages/ProposalsPage.tsx`: proposal list, lead-prefill form, status actions, conversion modal.
- `apps/web/src/pages/PublicProposalPage.tsx`: client-facing proposal review and accept/decline page.
- `apps/web/src/routes/router.tsx`: public proposal route registration.
- `apps/web/src/routes/pageRegistry.tsx`: page registration.
- `apps/web/tests/proposals-page.test.tsx`: Proposals page behavior.

## Task 1: Shared Proposal Contracts

**Files:**
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/shared/tests/schemas.test.ts`
- Modify: `packages/config/src/index.ts`
- Modify: `packages/config/tests/routes.test.ts`

- [ ] **Step 1: Write the failing shared schema tests**

Add tests proving a proposal defaults to `draft`, line items are structured, accepted proposals can carry an open conversion task, and config exposes `/proposals` plus `/v1/proposals`.

- [ ] **Step 2: Try to run the shared/config tests**

Run:

```bash
npm run test -w @centralee/shared -- schemas.test.ts
npm run test -w @centralee/config -- routes.test.ts
```

Expected in this environment: blocked if Node/npm are unavailable. Expected in a normal dev environment before implementation: FAIL because proposal schemas and routes do not exist.

- [ ] **Step 3: Add minimal schemas and route constants**

Add proposal status, conversion status, conversion selection, line-item, proposal, create proposal, update proposal, and conversion schemas. Export `Proposal`, `CreateProposal`, `UpdateProposal`, and `ProposalConversion`.

- [ ] **Step 4: Run the shared/config tests again**

Run the same commands. Expected after implementation in a normal dev environment: PASS.

## Task 2: Worker Proposal Routes

**Files:**
- Modify: `apps/worker/src/growth/growthRoutes.ts`
- Modify: `apps/worker/src/growth/firestoreGrowthStore.ts`
- Modify: `apps/worker/tests/pipeline.test.ts`

- [ ] **Step 1: Write failing route tests**

Add tests that:

- `POST /v1/proposals` validates and creates a proposal from lead-prefilled data.
- `PATCH /v1/proposals/:proposalId` marks a proposal accepted and opens the conversion task.
- `POST /v1/proposals/:proposalId/conversion` stores selected next steps.
- `POST /v1/public/proposals/:username/:proposalId/:publicToken/accept` marks the proposal accepted without creating downstream records.

- [ ] **Step 2: Try to run the Worker route tests**

Run:

```bash
npm run test -w @centralee/worker -- pipeline.test.ts
```

Expected in this environment: blocked if Node/npm are unavailable. Expected in a normal dev environment before implementation: FAIL because proposal store methods and routes do not exist.

- [ ] **Step 3: Add Worker store contract and routes**

Extend `GrowthStore` with:

- `listProposals(workspaceId)`
- `createProposal(workspaceId, userId, input)`
- `updateProposal(workspaceId, proposalId, userId, input)`
- `convertProposal(workspaceId, proposalId, userId, input)`

Add authenticated routes for `GET /v1/proposals`, `POST /v1/proposals`, `PATCH /v1/proposals/:proposalId`, and `POST /v1/proposals/:proposalId/conversion`.
Add public routes for proposal lookup, accept, and decline.

- [ ] **Step 4: Add Firestore persistence**

Persist proposals under `workspaces/{workspaceId}/proposals/{proposalId}`. Store line items and conversion selection as JSON strings, matching existing invoice storage style.

- [ ] **Step 5: Run Worker route tests again**

Run the same Worker test command. Expected after implementation in a normal dev environment: PASS.

## Task 3: Web Proposals Page

**Files:**
- Create: `apps/web/src/pages/ProposalsPage.tsx`
- Create: `apps/web/tests/proposals-page.test.tsx`
- Modify: `apps/web/src/routes/pageRegistry.tsx`
- Modify: `apps/web/tests/routes.test.tsx`

- [ ] **Step 1: Write failing page tests**

Add tests that render `/proposals` behavior directly:

- The page fetches leads and proposals.
- Selecting a lead preloads title, contact, email, scope, and value.
- Creating a proposal posts to `/v1/proposals`.
- Marking a proposal accepted opens the conversion modal.
- Confirming the modal posts selected checkboxes to `/v1/proposals/:proposalId/conversion`.

- [ ] **Step 2: Try to run the web page tests**

Run:

```bash
npm run test -w @centralee/web -- proposals-page.test.tsx routes.test.tsx
```

Expected in this environment: blocked if Node/npm are unavailable. Expected in a normal dev environment before implementation: FAIL because the page and route do not exist.

- [ ] **Step 3: Implement the page**

Use existing page vocabulary: white bordered panels, native form controls, restrained typography, and table/list layout. The modal is justified because it appears after a state transition and asks for an explicit business handoff decision.

- [ ] **Step 4: Register the page**

Add `/proposals` to the config route list and `pageRegistry`.

- [ ] **Step 5: Run web tests again**

Run the same web test command. Expected after implementation in a normal dev environment: PASS.

## Task 4: Final Verification

**Files:**
- All modified files.

- [ ] **Step 1: Run full available checks**

Run:

```bash
npm run typecheck
npm run test
```

Expected in this environment: blocked if Node/npm are unavailable. Expected in a normal dev environment: PASS.

- [ ] **Step 2: Review docs for drift**

Read `docs/superpowers/specs/2026-07-01-proposals-design.md` and confirm the implementation matches the approved scope.

- [ ] **Step 3: Check git status**

Run:

```bash
git status --short
```

Expected: only proposal feature files and docs changed, plus unrelated pre-existing untracked files left untouched.

## Self-Review

- Spec coverage: the plan covers proposal records, sidebar route, lead-prefill, statuses, public client acceptance, accepted task state, manual conversion modal, and no automatic downstream creation.
- Placeholder scan: no placeholder markers or deferred implementation notes are present.
- Type consistency: proposal naming uses `Proposal`, `CreateProposal`, `UpdateProposal`, and `ProposalConversion` across shared, Worker, and web layers.
