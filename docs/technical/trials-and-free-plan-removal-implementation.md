# Trial Rollout and Free Plan Removal

## Outcome

Remove the Centralee billing plan named `free` everywhere and replace it with:

- a 15-calendar-day, no-card-required Freelancer trial;
- a 7-calendar-day, no-card-required Agency trial;
- a paywall after expiry, while preserving the customer's stored data;
- normal paid access immediately after successful checkout.

The word `free` must remain where it describes unrelated lead-source cost data (`sourceCostType: "free"`). That is not a billing plan and must not be renamed or deleted.

## Product decisions

These decisions are fixed for this implementation so another model does not need to invent policy:

1. A new Freelancer workspace receives **Pro entitlements for 15 days**. This lets the trial demonstrate the complete solo product.
2. A new or newly converted Agency workspace receives **Agency entitlements for 7 days**.
3. Trial time starts when the workspace is created or converted, using a server-generated UTC timestamp. Signing out, deleting local storage, changing email, or abandoning checkout never restarts it.
4. No payment method is required to begin either trial. There is no automatic charge when the trial ends.
5. Existing paid, Founder, and active Agency subscriptions are unchanged.
6. Existing legacy Free workspaces receive one 15-day Pro trial beginning when the production migration runs.
7. An expired trial keeps its data. The signed-in owner may reach pricing, billing/account settings, and logout, but normal workspace pages and all authenticated business mutations are blocked until payment. Publicly completed records remain readable; actions such as signing, accepting, sending, or booking must not create new state after expiry.
8. Buying any paid Freelancer plan during the trial activates that purchased plan immediately. Remaining trial time is not banked or restored later.
9. Trial durations are constants, not environment variables. Add configuration only if the business needs to change them without a deployment.

## Current implementation hazards

Do not treat this as a copy-only change. The current code has these behaviours:

- `packages/shared/src/billing.ts` includes `free` in `PlanId`, entitlements, and API status types.
- `apps/worker/src/billing/entitlements.ts` converts every missing, cancelled, pending, or expired subscription into the Free plan.
- `apps/worker/src/billing/entitlements.ts` forces every workspace with `agencyConfig` to `agency` + `active`, bypassing expiry forever.
- `apps/worker/src/auth/firestoreAuthStore.ts` creates a workspace without a billing record, relying on the Free fallback.
- checkout writes a `pending` record over the current billing document; abandoning it can delete the document. Trial dates must survive both operations.
- the admin API accepts `trialing`, but shared/worker billing status types do not.
- new and converted agencies are currently written as `active` for one month by `apps/worker/src/admin/adminRoutes.ts`.
- `apps/landing/src/App.tsx` publishes a Free pricing card.
- both `apps/web` and `apps/agency` contain duplicated billing UI; both must compile after the shared type change.
- both in-app marketing pages currently promise a 14-day trial.

## Canonical billing model

Keep paid plan and access state separate.

```ts
type PlanId = "basic" | "operational" | "pro" | "founder" | "agency";

type BillingStatus =
  | "pending"
  | "trialing"
  | "active"
  | "past_due"
  | "cancelled"
  | "expired";

type BillingProvider = "razorpay" | "dodo" | "system" | "admin";
```

Use these fields in `billingSubscriptions/{workspaceId}`:

```txt
workspaceId: string
userId: string
plan: PlanId                       # paid plan, or trialPlan while trialing
status: BillingStatus              # provider/checkout state
provider: BillingProvider
interval: "monthly" | "annual" | "lifetime"
currentPeriodEnd?: ISO timestamp   # paid period end
trialPlan?: "pro" | "agency"
trialStartedAt?: ISO timestamp
trialEndsAt?: ISO timestamp
updatedAt: ISO timestamp
```

`trialEndsAt` is deliberately separate from `currentPeriodEnd`. Checkout is allowed to replace `status`, `provider`, `plan`, and `currentPeriodEnd`, but it must never erase the original trial timestamps.

Resolve effective access in this order:

1. Founder with a valid active lifetime record: active forever.
2. Paid `active` or `past_due` record whose paid period has not ended: use the paid plan.
3. Any record with `trialEndsAt > now` and no active paid access: effective status is `trialing` and effective plan is `trialPlan`.
4. Otherwise: effective status is `expired`; retain the last real plan for display, but grant no writable access.

Expose these additional fields from `GET /v1/billing/context`:

```ts
hasAccess: boolean;                // trialing, active, or allowed past_due
trialStartedAt: string | null;
trialEndsAt: string | null;
trialDaysRemaining: number | null; // ceil((trialEndsAt - now) / 86_400_000), min 0
```

Do not create another zero-price plan to replace `free`. Expiry is a status, not a plan.

## Phase 1: backend and shared types

### 1. Shared billing types

Edit `packages/shared/src/billing.ts`:

- remove `free` from `planIds` and `planEntitlements`;
- add `trialing` to `BillingStatus`;
- add `system` and `admin` to `BillingProvider`;
- remove `| "free"` from `BillingContextResponse.status`;
- add the four context fields above;
- keep `PlanEntitlements` and all paid-plan limits unchanged.

Update both copies of `billing/entitlementUi.ts` and `PlanBadge` consumers to remove the Free label/color. Do not refactor the duplicated apps as part of this task.

### 2. Trial creation

In `apps/worker/src/auth/firestoreAuthStore.ts`, add the Freelancer trial billing document to the same Firestore commit that creates the username and workspace. Use:

```txt
plan: "pro"
trialPlan: "pro"
status: "trialing"
provider: "system"
interval: "monthly"
trialStartedAt: now
trialEndsAt: now + 15 days
currentPeriodEnd: trialEndsAt
```

Atomic creation matters: a workspace must never exist without either a paid record or its first trial record.

In both Agency creation paths in `apps/worker/src/admin/adminRoutes.ts`:

- `POST /v1/admin/agencies`;
- `POST /v1/admin/users/:uid/convert-to-agency`;

write `plan: "agency"`, `trialPlan: "agency"`, `status: "trialing"`, `provider: "system"`, and a 7-day `trialEndsAt`. Remove the current one-month `active` grant. Preserve any genuinely active paid billing record when converting; do not silently replace paid access with a trial.

Add only two constants near the billing logic:

```ts
const FREELANCER_TRIAL_DAYS = 15;
const AGENCY_TRIAL_DAYS = 7;
```

Use one tiny UTC date helper shared by these worker call sites if an equivalent helper does not already exist.

### 3. Effective access resolution

Edit `apps/worker/src/billing/entitlements.ts`:

- make `billingStatusAtPeriodEnd` expire `trialing` as well as paid statuses;
- resolve the effective paid/trial state in the order defined above;
- stop falling back to `free`;
- stop forcing agency workspaces to `active` merely because `agencyConfig` exists;
- agency config may establish that the plan is `agency`, but the billing record controls access status;
- return the trial fields and `hasAccess`;
- treat a missing post-migration billing record as `pro` + `expired`, log the workspace ID, and grant no access. This is a corruption fallback, not a customer plan.

Keep normal paid entitlements for active/trialing contexts. Do not encode an expired pseudo-plan in `planEntitlements`.

### 4. Expiry enforcement

Add one shared worker check such as `checkBillingAccess(ctx)` in `entitlements.ts`. It returns a structured 402/403 response with:

```json
{
  "code": "trial_expired",
  "message": "Your trial has ended. Choose a plan to continue.",
  "details": { "upgradePath": "/pricing" }
}
```

Apply it once near the top of authenticated product request handling, before route-specific entitlement checks:

- allow `GET` requests needed to show existing data read-only;
- block state-changing requests when `hasAccess` is false;
- leave auth, billing context, checkout, pricing, account/profile access, logout, admin routes, and public read-only URLs reachable;
- explicitly block public mutations tied to an expired workspace (proposal acceptance, contract signing, meeting booking, feedback submission, and public form submission);
- stop scheduled emails, reminders, recurring invoices, and feedback automation for expired workspaces.

Do not add guards separately to every business route if one common authenticated entry point covers them. Add targeted guards only for public mutation routes and integrations that bypass that entry point.

### 5. Checkout must preserve the trial

Edit `apps/worker/src/billing/billingRoutes.ts`:

- accept `trialing` records as eligible to start checkout;
- preserve `trialPlan`, `trialStartedAt`, and `trialEndsAt` when saving a pending checkout;
- effective access remains trialing while a provider checkout is pending and the trial has not expired;
- on successful provider confirmation, paid `active` access wins immediately;
- abandoning a pending checkout must restore the system trial record when `trialEndsAt` is still in the future, or restore `expired` when it is not; never delete the only record for a workspace that has trial metadata;
- a failed, cancelled, or expired provider checkout must not create a second trial or extend `trialEndsAt`;
- starting checkout after trial expiry remains allowed;
- cancellation of paid access does not revive leftover trial days.

Add trial fields to `BillingRecord`, Firestore read/write serialization, and any update masks. Provider webhook verification stays authoritative for paid activation.

## Phase 2: product UI

### 1. Freelancer app (`apps/web`)

- In `BillingProvider`, expose `hasAccess` from the server context; do not infer access only from entitlements.
- Add one app-shell trial banner: `15-day Pro trial · N days left · Choose a plan`. On the final day show `Ends today`.
- When expired, replace authenticated workspace routes with a focused paywall, while keeping `/pricing` and `/settings/account` reachable. State clearly that data is preserved.
- Update `AccountPage` to show Trialing, trial end date, Expired, or paid status. Remove the Free-plan branch and Free badge.
- In `UpgradeDialog`, allow a trial user to select Basic, Operational, Pro, or Founder regardless of the trial's Pro rank. Trial entitlements must not make Basic/Operational look like unavailable downgrades.
- Update all 14-day marketing copy in `apps/web/src/pages/MarketingLandingPage.tsx` to **15-day trial**.

### 2. Agency app (`apps/agency`)

- Apply the same shell/account/expired-state behaviour using the shared context.
- Show `7-day Agency trial · N days left` and a contact/checkout action appropriate to the current Agency sales flow.
- Replace every 14-day or generic free-trial claim in `apps/agency/src/pages/MarketingLandingPage.tsx` with **7-day Agency trial**.
- Ensure Agency marketing copy says the trial is seven days anywhere a CTA or FAQ discusses access.
- Remove Free plan labels/fallbacks from Agency billing components even though Agency users normally resolve to `agency`.

### 3. Main landing site (`apps/landing`)

Edit the active `apps/landing/src/App.tsx` implementation:

- delete the Free entry from `pricingPlans`;
- change the section copy from five ways to begin to four;
- remove `Start free` language and use `Start your 15-day trial` or a shorter `Start 15-day trial` CTA;
- add `15-day trial` to Freelancer pricing context;
- add `7-day trial` to the Agency pricing card and Agency contact CTA context;
- keep Founder Edition unchanged.

Also update the currently unused section components under `apps/landing/src/components` so repository-wide marketing searches do not retain stale Free-plan claims.

### 4. Admin UI and API

Edit `apps/admin/src/App.tsx` and `apps/worker/src/admin/adminRoutes.ts`:

- remove Free from valid billing-plan choices;
- make `trialing` a first-class status in API and UI;
- show trial end date in user and agency detail views;
- include trialing workspaces in active-access metrics, but report them separately from paying subscriptions;
- default a missing billing record to `expired`, not active;
- preserve the admin override capability without allowing a new `free` value.

## Phase 3: production migration

The migration must be explicit, idempotent, and auditable.

1. Add a temporary admin-only migration action using existing `adminStore` helpers. It must scan workspaces and billing records.
2. For each non-agency workspace with no billing record or `plan == "free"`:
   - create/update a Pro `trialing` record;
   - set `trialStartedAt` to the migration run timestamp;
   - set `trialEndsAt` and `currentPeriodEnd` to 15 days later;
   - set provider to `system` and preserve `workspaceId`/owner `userId`;
   - do nothing if `trialStartedAt` already exists.
3. Do not alter active, past-due, Founder, pending provider checkout, or existing Agency records.
4. Produce counts for scanned, migrated, skipped-paid, skipped-agency, and failed records. Record the action in `adminAudit`.
5. Run a dry-run first, then the real migration once.
6. Verify there are zero missing billing records for completed workspaces and zero billing records whose plan is `free`.
7. Remove the temporary migration endpoint/action after verification.

Do not derive legacy trials from account creation time: that would instantly expire older customers without the promised transition period.

## Phase 4: final cleanup

After the production migration is verified, remove the temporary compatibility branch that understands raw legacy `plan: "free"` records.

Run repository searches and classify results:

```bash
rg -n -i '\bfree\b|14-day|14 day|trialing|trialEndsAt' apps packages docs
```

Allowed remaining `free` matches:

- lead/source acquisition cost values such as `sourceCostType`, `costType`, and `Free Channel`;
- phrases such as `two months free` for annual billing, if that offer is still valid;
- `free trial` as prose only when it says exactly 15 days for Freelancer or 7 days for Agency.

There must be no remaining:

- billing `PlanId` of `free`;
- Free pricing card, badge, entitlement set, admin option, fallback, or account-state copy;
- 14-day trial claim;
- agency resolver that unconditionally returns active access.

Update `docs/business/pricing-strategy.md`, product docs, and any pricing CSV/XLSX source that still defines a Free plan. Do not mechanically replace unrelated acquisition-cost terminology.

## Tests

Extend the smallest existing billing test file, `apps/worker/src/billing/entitlements.test.ts`, and add targeted checkout tests only where needed.

Required automated cases:

1. Freelancer trial is active at creation and has Pro entitlements.
2. Freelancer trial is expired at exactly `trialEndsAt`.
3. Agency trial is active for seven days and does not receive the unconditional agency-active override.
4. Missing billing record resolves to expired/no access, never Free.
5. Pending checkout during an unexpired trial retains trial access.
6. Abandoned checkout restores the same original trial end timestamp.
7. Successful payment immediately selects the purchased plan.
8. Paid cancellation/expiry does not restart a trial.
9. Expired users cannot perform authenticated mutations.
10. Expired public workspaces cannot accept/sign/book/submit, while already completed public records remain readable.
11. Scheduled automations skip expired workspaces.
12. Trial user can checkout Basic even though trial entitlements are Pro.
13. Legacy migration is idempotent and never modifies paid or agency records.

Use an injected clock or pass `now` into pure resolver helpers. Do not make time-sensitive tests depend on the machine clock.

## Build and release checks

Run:

```bash
npm run typecheck
npm run build
npm run check:release
```

Then verify manually in a preview environment:

- new Freelancer signup shows 15 days and Pro trial capabilities;
- new Agency provisioning/conversion shows 7 days;
- trial checkout works for Razorpay and Dodo;
- abandoning Razorpay checkout preserves the original trial end;
- forcing `trialEndsAt` into the past produces the paywall without deleting data;
- pricing/account pages remain accessible after expiry;
- an expired workspace cannot mutate through direct API calls;
- existing paid, Founder, and Agency customers retain access;
- landing, Freelancer, Agency, and Admin builds contain no Free-plan or 14-day copy.

## Low-cost-model execution order

Use one model at a time in this order to reduce cross-file conflicts:

1. **Shared + worker model:** shared types, trial creation, resolver, enforcement, checkout preservation, and worker tests.
2. **Freelancer UI model:** `apps/web` billing state, banner/paywall, Account, UpgradeDialog, and 15-day copy.
3. **Agency UI model:** `apps/agency` billing state, banner/paywall, Account, and 7-day copy.
4. **Landing/Admin model:** landing pricing/copy, admin plan/status UI, migration action, and docs.
5. **Integration model:** run migration dry-run tests, repository searches, all builds, and the manual acceptance matrix.

Each model must read this file and inspect the current diff before editing. Existing unrelated work in the dirty tree must be preserved.
