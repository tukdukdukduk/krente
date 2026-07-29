# Centralee — Proposal Follow-Up Upgrade Flow

## Codex implementation brief

Implement an end-to-end contextual upgrade flow that asks a qualified Centralee user to upgrade **when they attempt to enable automated follow-ups for a sent proposal**.

The primary CTA is:

> **Upgrade and enable follow-ups**

After verified payment, Centralee must return the user to the same proposal and complete the intended action automatically. The user must not need to repeat the action.

This is not a generic pricing-page redesign. It is one complete, production-ready conversion flow that connects:

```txt
Sent proposal
  → user attempts to enable follow-ups
  → entitlement check
  → contextual upgrade dialog
  → server-created billing action intent
  → Razorpay or Dodo checkout
  → verified webhook/subscription update
  → idempotent fulfillment
  → proposal follow-ups enabled
  → confirmation on the same proposal
```

---

# 1. Repository and architecture constraints

Centralee is a Node 22+ npm-workspace TypeScript monorepo.

Relevant surfaces:

```txt
apps/web                 Solo-freelancer frontend
apps/agency              Mirrored agency frontend
apps/worker              Cloudflare Worker API, billing, Firestore, cron
packages/shared          Shared Zod schemas and TypeScript types
packages/config          Shared route and API constants
```

Treat these as hard constraints:

1. The browser is not authoritative for billing, entitlement, proposal state, or automation state.
2. The Worker must verify Firebase identity, workspace membership, permissions, input, entitlement, checkout state, and fulfillment.
3. Do not expose Razorpay keys, Dodo keys, webhook secrets, Firebase service-account material, or email credentials to the browser.
4. Reuse the existing billing providers, checkout routes, webhook verification, subscription persistence, entitlement model, proposal routes, automation settings, scheduler, and ZeptoMail transport.
5. Do not create a second proposal reminder system.
6. Do not create a frontend-only entitlement check.
7. Apply equivalent product behavior to both `apps/web` and `apps/agency` unless the existing repository explicitly centralizes the relevant code.
8. Use `packages/shared` for request/response contracts shared by frontend and Worker.
9. Do not hardcode public plan prices in the upgrade component. Read the current commercial/billing configuration already exposed by the product.
10. Do not put credentials, product IDs, customer data, or provider secrets in code, Markdown, tests, fixtures, logs, or analytics.
11. Do not overwrite unrelated planning documents under `docs/technical/`.
12. Follow the repository’s existing response envelope and error conventions.

The top-level README may be stale. Treat the actual router, billing modules, entitlement tests, shared schemas, proposal pages, Firestore store, and scheduled worker as the source of truth.

---

# 2. Product objective

## Goal

Increase qualified conversion by asking for payment at the moment the user wants a valuable paid outcome:

> Automatically follow up on a sent proposal that is still awaiting a response.

## User value

The user should understand:

- what Centralee will do;
- when it will happen;
- which plan unlocks it;
- exactly what they will be charged;
- that the action will be completed after payment;
- that they can decline without punishment.

## Business value

Track whether this flow improves:

- paywall-to-checkout conversion;
- verified payment completion;
- median time from signup to payment;
- retained paid accounts after 30 days;
- successful activation of proposal follow-ups.

Do not optimize checkout clicks at the expense of refunds, cancellations, payment disputes, or user complaints.

---

# 3. Scope

## In scope

1. A contextual proposal follow-up control on eligible sent proposals.
2. Server-authoritative entitlement handling.
3. A contextual upgrade dialog for users without automation entitlement.
4. A persisted billing action intent linked to the proposal and workspace.
5. Checkout creation through the existing Razorpay/Dodo integration.
6. Correlation of provider checkout/subscription state with the action intent.
7. Webhook-driven entitlement update and intent fulfillment.
8. Authenticated recovery/polling when the provider webhook is delayed.
9. Safe handling of checkout cancellation, failure, duplicate callbacks, and already-entitled users.
10. Reuse of the existing two-day and five-day proposal follow-up scheduler.
11. Prevention of retroactive or duplicate follow-ups when automation is enabled late.
12. Equivalent UI behavior in `apps/web` and `apps/agency`.
13. Analytics/operational events using existing infrastructure.
14. Unit, integration, and focused frontend tests.
15. Accessibility, responsive behavior, and release checks.

## Out of scope

Do not include these in this change unless an existing abstraction requires a minimal extension:

- a complete pricing-page redesign;
- new subscription plans;
- new payment providers;
- new email providers;
- custom follow-up dates or custom email sequences;
- bulk email or marketing automation;
- AI-generated follow-up copy;
- per-workspace sender domains;
- a new experimentation platform;
- generalized upsells for invoices, contracts, portals, branding, or collaborators;
- fake scarcity, countdown timers, confirm-shaming, hidden fees, or preselected annual billing.

The billing action intent should be designed so future triggers can reuse it, but only `proposal_follow_up` must be implemented now.

---

# 4. Existing behavior to preserve

The current product context states:

- Proposal and unsigned-contract follow-ups run at two and five days after the relevant send/update state.
- The scheduled Worker runs every five minutes.
- Automation is available on Operational, Pro, Founder, and Agency plans.
- Basic does not include automation.
- Client-facing messages use ZeptoMail.
- Workspace client-email quota checks still apply.
- `automationDispatches` claims prevent duplicate scheduled messages.
- Billing state and entitlements are enforced by the Worker.
- Razorpay supports India-oriented subscription checkout.
- Dodo Payments supports product-based checkout, including international pricing.

Do not change these rules merely to implement the upsell.

---

# 5. Required discovery before editing

Before creating files, inspect the repository and record the actual locations of:

1. The proposal detail/list UI in `apps/web`.
2. The mirrored proposal UI in `apps/agency`.
3. The existing proposal send/update API calls.
4. The workspace automation settings shape.
5. The scheduler logic for proposal follow-ups.
6. The `automationDispatches` claim logic.
7. The billing context/hooks in both frontends.
8. The existing checkout creation route(s).
9. Razorpay checkout/subscription metadata support.
10. Dodo checkout/subscription metadata support.
11. Provider webhook handlers and subscription persistence.
12. The Worker entitlement helper for automation.
13. Workspace billing permissions, especially agency roles.
14. Existing operational event or analytics utilities.
15. Existing dialog, alert, toast, button, switch, and pricing components.
16. Existing URL-return or post-checkout recovery behavior.
17. Existing route constants in `packages/config`.
18. Existing billing schemas in `packages/shared/src/billing.ts`.

Rules for discovery:

- Reuse existing names and route conventions where possible.
- Do not create parallel checkout infrastructure.
- Do not duplicate provider webhook verification.
- Do not assume an existing path from this document is exact.
- If a suitable shared abstraction already exists, extend it instead of creating a second one.

---

# 6. Eligibility rules

The proposal follow-up control is available only when all of the following are true:

1. The user is authenticated.
2. The user is a member of the active workspace.
3. The user has permission to modify the proposal or workspace automation settings.
4. The proposal belongs to the active workspace.
5. The proposal has been sent.
6. The proposal is still in a status eligible for follow-up.
7. At least one future follow-up window remains, or enabling workspace-level follow-ups still has a meaningful future effect.
8. The proposal is not accepted, rejected, cancelled, archived, superseded, or otherwise terminal according to the actual schema.

## Entitled users

When the current Worker-derived entitlement includes proposal automation:

- do not show an upgrade dialog;
- enable/schedule the follow-up using the existing server route or a small server extension;
- show the resulting automation status and upcoming eligible follow-up times;
- never rely on a client-only plan check.

Eligible plans currently include:

- Operational;
- Pro;
- Founder;
- Agency.

## Non-entitled users

When the current Worker-derived entitlement does not include proposal automation:

- show the contextual upgrade dialog;
- recommend Operational by default for a solo workspace;
- use the existing billing configuration to determine actual purchasable plans and localized prices;
- do not assume Operational is purchasable if the server configuration says otherwise.

## Users without billing permission

When a workspace member can edit proposals but cannot purchase or change the subscription:

- do not open checkout;
- display a neutral message explaining that a workspace owner or billing administrator must upgrade;
- provide an existing owner-contact or billing-page navigation path if one exists;
- do not leak billing-provider details.

Suggested copy:

> **An owner needs to upgrade this workspace**  
> Proposal follow-up automation is available on Operational and higher plans.

## Already entitled during checkout

Before creating a checkout and again before fulfillment, re-read server billing state.

If the workspace became entitled in another tab or through another user:

- do not create a second charge;
- fulfill the proposal action directly;
- return `alreadyEntitled: true` in the server response;
- update the UI to success.

---

# 7. User experience

## 7.1 Entry point

Add a `Follow-up automation` control to the sent proposal experience.

Preferred placements, in order:

1. On the proposal detail page near proposal status and send actions.
2. In the post-send success state immediately after a proposal is sent.
3. Optionally in a sent-proposal row action if the existing design supports it without clutter.

Do not place the primary paywall at signup.

## 7.2 Control states

The UI must support these states:

| State | UI behavior |
|---|---|
| Proposal not sent | Control hidden or disabled with an accurate explanation |
| Sent, terminal status | Control hidden or marked not applicable |
| Entitled, disabled | Show `Enable follow-ups` |
| Entitled, enabled | Show active state and future eligible reminders |
| Not entitled, can purchase | Show `Enable follow-ups` and open contextual upgrade dialog |
| Not entitled, cannot purchase | Explain that an owner must upgrade |
| Checkout pending | Show `Confirming payment…`; avoid duplicate checkout creation |
| Paid, fulfillment pending | Poll/retry safe fulfillment |
| Fulfilled | Show success and scheduled dates/windows |
| Checkout cancelled | Show neutral cancellation state; no settings changed |
| Checkout failed | Show retry action and preserve the original proposal context |
| No future reminder window | Do not claim that this proposal will receive a scheduled follow-up |

## 7.3 Upgrade dialog

Use the product’s existing dialog/sheet component.

### Title

> **Automate this proposal follow-up**

### Body

> Centralee can follow up when this proposal is still awaiting a response. Proposal automation uses the existing follow-up schedule and stops when the proposal is no longer eligible.

Only mention exact two-day/five-day timing if the current scheduler and proposal state guarantee it.

### Plan recommendation

Show the server-provided Operational plan name, localized price, billing interval, and relevant benefits.

Example structure:

```txt
Operational
[current localized price] / [billing interval]

• Proposal follow-up automation
• Scheduling and recurring invoices
• Unlimited active clients
```

The exact benefits must come from current product entitlements or established plan configuration, not duplicated ad hoc values.

### Billing disclosure

Before the user opens provider checkout, show:

- exact price available to the frontend;
- monthly or annual interval;
- renewal behavior;
- whether taxes are determined during checkout;
- neutral cancellation wording;
- link to existing billing terms where available.

Do not claim a tax-inclusive total unless the provider/server has supplied that total.

### Primary CTA

> **Upgrade and enable follow-ups**

### Secondary CTA

> **Not now**

The secondary action must be visually available and neutrally worded.

### Prohibited copy

Do not use:

- “No, I prefer losing clients.”
- “You are throwing money away.”
- fake customer activity;
- fake urgency;
- a countdown timer;
- unverifiable “most popular” claims;
- a hidden or disabled close action;
- preselected annual billing without a clear user choice;
- a checked optional add-on.

## 7.4 Checkout launch

On primary CTA:

1. Disable the CTA while the request is being created.
2. Create a server-side billing action intent.
3. Let the Worker verify eligibility, workspace permissions, proposal state, and current entitlement.
4. If already entitled, fulfill immediately and skip checkout.
5. Otherwise create checkout through the existing provider integration.
6. Redirect/open the provider using the repository’s established pattern.
7. Persist enough server-side correlation to recover after redirect, browser close, or delayed webhook.

Never trust query parameters such as `success=true` as proof of payment.

## 7.5 Return from checkout

Return the user to the same proposal route with an opaque action-intent identifier.

Example only:

```txt
/proposals/{proposalId}?billingIntent={opaqueIntentId}
```

The exact route must follow existing routing conventions.

On page load:

1. Read the opaque intent ID.
2. Request the intent state from the Worker.
3. If checkout/payment is still pending, display `Confirming payment…` and poll with bounded backoff.
4. If entitlement is active but fulfillment has not run, call the authenticated fulfillment endpoint.
5. If fulfilled, refresh proposal/workspace automation queries.
6. Remove the intent query parameter using route replacement when the final state is reached.
7. Show a success toast/banner.

Suggested success copy:

> **Follow-ups enabled**  
> Centralee will use the remaining eligible follow-up windows for this proposal.

When exact future dates are available and correct, show them.

## 7.6 Cancellation and failure

Cancellation copy:

> **Payment was not completed. No changes were made.**

Failure copy:

> **We could not confirm the upgrade.**  
> Check Billing or try again. You will not be charged twice for the same completed checkout.

Do not mark the workspace paid based only on a provider redirect.

## 7.7 Accessibility

- Use semantic buttons and labels.
- Preserve focus when opening and closing the dialog.
- Return focus to the triggering control after dismissal.
- Announce checkout confirmation, errors, and success through the existing accessible notification pattern.
- Ensure the control is keyboard operable.
- Do not encode state only by color.
- Ensure mobile dialog/sheet content is scrollable and the primary/secondary actions remain reachable.

---

# 8. Safe scheduling behavior

This section is mandatory. Enabling automation must not cause stale reminders to fire immediately.

## Existing schedule

The documented proposal schedule is:

- first follow-up around two days after the relevant send/update state;
- second follow-up around five days after the relevant send/update state.

Use the actual implementation as source of truth.

## Required late-enable rule

When automation is enabled after a proposal was sent:

1. Determine each normal follow-up due time from the existing scheduling rule.
2. A reminder is eligible only when its due time is in the future at the moment automation becomes active.
3. Never send a historical reminder merely because automation was enabled after that reminder’s due time.
4. Never duplicate a reminder already claimed or sent.
5. Terminal proposal states must suppress future reminders.
6. The scheduler’s normal email quota and active-entitlement checks still apply at send time.

Examples:

| Automation enabled | Expected result |
|---|---|
| Immediately after send | Both future windows may remain eligible |
| After day 2 but before day 5 | Skip the historical day-2 reminder; retain the future day-5 reminder |
| After day 5 | Do not claim that this proposal will receive an automated reminder; enable future-proposal automation only if the product makes that scope explicit |
| Proposal accepted before reminder | Do not send |
| Reminder already dispatched | Do not send again |

## Activation timestamp

Inspect the current automation settings and scheduler.

If the existing model cannot distinguish reminders that became overdue before automation was enabled, add a server-owned activation timestamp to the existing settings model, for example:

```ts
proposalFollowUpsEnabled: boolean
proposalFollowUpsEnabledAt: string | null
```

Use repository naming conventions rather than copying these names blindly.

The scheduler should require:

```txt
follow-up due time >= proposal follow-up activation time
```

This timestamp must be written by the Worker, not the browser.

Do not rewrite proposal `sentAt` to simulate scheduling.

## Dispatch idempotency

Continue using the existing deterministic `automationDispatches` claim behavior for actual reminder sends.

Do not create a second duplicate-prevention collection unless the current scheduler architecture makes it necessary.

---

# 9. Billing action intent

A persisted action intent is required so the product can safely complete the user’s intended action after external checkout.

## 9.1 Shared trigger type

Extend the shared billing schema with a reusable trigger enum or discriminated union.

Minimum implemented trigger:

```ts
type BillingActionTrigger = "proposal_follow_up";
```

Future triggers may be added later, but do not implement them now.

## 9.2 Intent record

Persist the action intent server-side in an appropriate workspace-scoped or billing collection.

Recommended logical shape:

```ts
type BillingActionIntentStatus =
  | "created"
  | "checkout_created"
  | "payment_pending"
  | "paid"
  | "fulfilling"
  | "fulfilled"
  | "cancelled"
  | "expired"
  | "failed";

interface BillingActionIntent {
  id: string;
  workspaceId: string;
  actorUserId: string;
  trigger: "proposal_follow_up";
  target: {
    proposalId: string;
  };
  requestedPlanId: string;
  requestedBillingInterval?: "monthly" | "annual";
  status: BillingActionIntentStatus;
  provider?: "razorpay" | "dodo";
  providerCheckoutId?: string;
  providerSubscriptionId?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  paidAt?: string;
  fulfillmentStartedAt?: string;
  fulfilledAt?: string;
  failureCode?: string;
  failureMessage?: string;
  version: number;
}
```

Adapt the exact fields to current billing-provider identifiers and timestamp conventions.

## 9.3 Data rules

- Generate IDs server-side.
- Scope every read/write to the authenticated workspace.
- Validate the proposal belongs to the workspace.
- Store only identifiers and operational status; never store proposal/client content in the intent.
- Use a finite expiration, such as the existing checkout/session expiration or a conservative server-defined window.
- Do not let the client set `status`, provider IDs, timestamps, `workspaceId`, `actorUserId`, or `paidAt`.
- Do not log raw provider payloads or payment credentials.
- Return opaque IDs only.

## 9.4 Idempotency

Creating the intent and checkout must support the repository’s `x-idempotency-key` behavior.

Recommended client key:

```txt
proposal-followup-upgrade:{workspaceId}:{proposalId}:{stable-attempt-id}
```

Do not expose this string in UI copy.

Repeated requests with the same idempotency key must not create multiple provider checkouts.

## 9.5 Intent reuse

When a non-terminal, non-expired intent already exists for the same workspace, proposal, actor, plan, and trigger:

- reuse it when safe;
- do not create another checkout;
- return the current status and provider URL if the provider allows reuse;
- otherwise expire/cancel it according to existing provider semantics before creating a new one.

---

# 10. API contract

Use existing route prefixes and response envelopes. The paths below are canonical examples, not permission to duplicate existing routes.

## 10.1 Create action intent and checkout

```http
POST /v1/billing/action-intents
Authorization: Bearer <Firebase ID token>
x-idempotency-key: <stable key>
Content-Type: application/json
```

Request:

```json
{
  "trigger": "proposal_follow_up",
  "target": {
    "proposalId": "proposal-id"
  },
  "requestedPlanId": "operational",
  "requestedBillingInterval": "monthly"
}
```

Do not accept an arbitrary return URL. Construct the return location from trusted application origins and validated route identifiers, or use the existing checkout-return mechanism.

Successful checkout response:

```json
{
  "data": {
    "intent": {
      "id": "opaque-intent-id",
      "status": "checkout_created",
      "trigger": "proposal_follow_up",
      "target": {
        "proposalId": "proposal-id"
      }
    },
    "checkout": {
      "provider": "razorpay",
      "url": "provider-checkout-url"
    },
    "alreadyEntitled": false,
    "fulfilled": false
  },
  "requestId": "request-id"
}
```

Already-entitled response:

```json
{
  "data": {
    "intent": {
      "id": "opaque-intent-id",
      "status": "fulfilled",
      "trigger": "proposal_follow_up",
      "target": {
        "proposalId": "proposal-id"
      }
    },
    "checkout": null,
    "alreadyEntitled": true,
    "fulfilled": true
  },
  "requestId": "request-id"
}
```

## 10.2 Read intent state

```http
GET /v1/billing/action-intents/{intentId}
Authorization: Bearer <Firebase ID token>
```

Response:

```json
{
  "data": {
    "intent": {
      "id": "opaque-intent-id",
      "status": "fulfilled",
      "trigger": "proposal_follow_up",
      "target": {
        "proposalId": "proposal-id"
      },
      "failureCode": null
    },
    "entitlementActive": true,
    "fulfillment": {
      "completed": true,
      "proposalFollowUpsEnabled": true,
      "futureFollowUps": [
        {
          "kind": "day_2",
          "dueAt": "server-iso-time"
        }
      ]
    }
  },
  "requestId": "request-id"
}
```

Only return fields needed by the frontend. Do not return provider secrets, raw webhook payloads, internal authorization details, or client data.

## 10.3 Retry fulfillment

```http
POST /v1/billing/action-intents/{intentId}/fulfill
Authorization: Bearer <Firebase ID token>
x-idempotency-key: billing-action-fulfill:{intentId}
```

Purpose:

- recover from delayed webhook follow-up;
- complete the action when entitlement is active but fulfillment is still pending;
- safely retry a transient failure.

Server rules:

1. Authenticate and authorize workspace access.
2. Load the intent.
3. Re-read current entitlement from authoritative billing state.
4. Reject fulfillment when entitlement is not active.
5. Validate the target proposal again.
6. Fulfill idempotently.
7. Return the final or current state.

This endpoint must never mark a subscription paid.

---

# 11. Checkout-provider integration

## 11.1 General rule

Reuse the existing provider selection logic.

Do not decide Razorpay versus Dodo from untrusted frontend input.

## 11.2 Correlation

Attach the opaque action-intent ID to the provider checkout/subscription using the provider’s supported metadata/notes mechanism when available.

Also persist a server-side mapping:

```txt
intent ID
↔ provider checkout ID
↔ provider subscription/customer ID where appropriate
```

Do not rely only on provider metadata.

## 11.3 Razorpay

Inspect the current Razorpay checkout/subscription flow.

Where supported:

- attach the intent ID using provider notes/metadata;
- persist the Razorpay checkout/subscription identifier on the intent;
- verify webhook signatures using existing code;
- update subscription/entitlement first;
- then request idempotent intent fulfillment.

Do not add client-side secret verification.

## 11.4 Dodo Payments

Inspect the current Dodo checkout/subscription flow.

Where supported:

- attach the intent ID using provider metadata;
- persist the checkout/subscription identifier on the intent;
- verify webhook signatures using existing code;
- update subscription/entitlement first;
- then request idempotent intent fulfillment.

## 11.5 Webhook ordering

Provider events may arrive more than once or out of order.

Required behavior:

1. Verify the webhook using existing provider-specific verification.
2. Deduplicate using current webhook/event idempotency behavior.
3. Update the authoritative billing/subscription record.
4. Recompute or refresh entitlement.
5. Resolve the related billing action intent.
6. Attempt fulfillment.
7. Record success/failure without changing the verified billing result.

A fulfillment failure must not roll back a valid subscription.

## 11.6 Redirect is not payment proof

The checkout return page may begin polling, but only verified server billing state may transition an intent to `paid`.

---

# 12. Fulfillment behavior

Create or extend a shared Worker service similar to:

```ts
fulfillBillingActionIntent(intentId, context)
```

Do not place business fulfillment logic independently in both webhook handlers.

## 12.1 Fulfillment algorithm

Pseudo-code:

```ts
async function fulfillBillingActionIntent(intentId: string, actorContext?: AuthContext) {
  const intent = await store.getIntent(intentId);

  if (!intent) throw notFound();
  if (intent.status === "fulfilled") return existingResult(intent);
  if (isTerminalFailure(intent.status)) return terminalResult(intent);
  if (intent.expiresAt < now() && intent.status !== "paid") {
    return store.expireIntent(intent);
  }

  const billing = await billingStore.getAuthoritativeWorkspaceBilling(intent.workspaceId);
  const entitlement = deriveEntitlement(billing);

  if (!entitlement.features.automation) {
    throw entitlementRequired();
  }

  const claimed = await store.claimFulfillment(intent.id);
  if (!claimed) return await store.getIntent(intent.id);

  try {
    switch (intent.trigger) {
      case "proposal_follow_up":
        const result = await enableProposalFollowUps({
          workspaceId: intent.workspaceId,
          proposalId: intent.target.proposalId,
          actorUserId: intent.actorUserId,
          enabledAt: now(),
        });

        return await store.markFulfilled(intent.id, result);
    }
  } catch (error) {
    await store.recordFulfillmentFailure(intent.id, classifySafeError(error));
    throw error;
  }
}
```

Use existing error, timestamp, and store conventions.

## 12.2 Fulfillment result

The result should make it possible for the frontend to show accurate status:

```ts
interface ProposalFollowUpFulfillmentResult {
  proposalFollowUpsEnabled: boolean;
  workspaceAutomationEnabled: boolean;
  enabledAt: string;
  futureFollowUps: Array<{
    kind: string;
    dueAt: string;
  }>;
}
```

Do not promise future dates that the scheduler cannot guarantee.

## 12.3 Current-proposal versus workspace scope

Inspect the existing product model.

### If follow-up automation is workspace-level

The UI and fulfillment must state that upgrading enables proposal follow-ups for eligible proposals in the workspace. The current proposal should show only its remaining future windows.

Suggested dialog wording:

> Enable proposal follow-ups for this workspace and cover the remaining eligible windows for this proposal.

### If follow-up automation is proposal-specific

Enable the current proposal through the existing proposal mutation and report its future windows.

Do not silently turn on a workspace-wide setting while describing a single-proposal action.

---

# 13. Worker authorization and validation

For every create/read/fulfill route:

1. Verify Firebase ID token.
2. Resolve current workspace membership.
3. Check the correct billing/owner permission for checkout creation.
4. Check proposal-edit or automation-setting permission for fulfillment.
5. Validate request body with shared Zod schemas.
6. Validate proposal ownership and status server-side.
7. Derive plan capability server-side.
8. Derive provider and product/price IDs server-side.
9. Validate all stored/provider identifiers before use.
10. Return standard error envelopes with safe messages.

Suggested safe error codes, adapted to existing naming:

```txt
BILLING_PERMISSION_REQUIRED
AUTOMATION_ENTITLEMENT_REQUIRED
PROPOSAL_NOT_FOUND
PROPOSAL_NOT_ELIGIBLE_FOR_FOLLOWUP
BILLING_ACTION_INTENT_NOT_FOUND
BILLING_ACTION_INTENT_EXPIRED
BILLING_ACTION_INTENT_CONFLICT
CHECKOUT_CREATION_FAILED
PAYMENT_NOT_CONFIRMED
FULFILLMENT_FAILED
```

Do not return raw provider error bodies to the browser.

---

# 14. Shared schemas

Add shared Zod schemas/types for the minimum cross-boundary contract.

Recommended logical definitions:

```ts
export const billingActionTriggerSchema = z.enum([
  "proposal_follow_up",
]);

export const createBillingActionIntentSchema = z.object({
  trigger: billingActionTriggerSchema,
  target: z.object({
    proposalId: z.string().min(1),
  }),
  requestedPlanId: planIdSchema,
  requestedBillingInterval: z.enum(["monthly", "annual"]).optional(),
});

export const billingActionIntentStatusSchema = z.enum([
  "created",
  "checkout_created",
  "payment_pending",
  "paid",
  "fulfilling",
  "fulfilled",
  "cancelled",
  "expired",
  "failed",
]);
```

Prefer a discriminated union if future target shapes would otherwise become unsafe.

Do not export internal provider secrets or raw persisted-record types to the browser.

---

# 15. Frontend implementation

## 15.1 Reuse existing billing state

Use the current billing context/query for:

- current plan;
- entitlement state;
- plan catalog/commercial settings;
- supported billing intervals;
- loading/error state;
- billing permissions if exposed.

Treat it as display state only. The Worker must revalidate everything.

## 15.2 Suggested reusable components

Use existing component conventions. Logical components may include:

```txt
ProposalFollowUpControl
ProposalFollowUpUpgradeDialog
BillingActionIntentRecovery
```

Do not create duplicate components independently in web and agency if the repository has a safe shared frontend location. If no shared location exists, mirror the implementation carefully and keep behavior aligned.

## 15.3 Suggested hook

A hook may centralize the flow:

```ts
useProposalFollowUpUpgrade({ workspaceId, proposalId })
```

Responsibilities:

- derive UI state from proposal and billing queries;
- call the direct enable route for entitled users;
- open the upgrade dialog for non-entitled users;
- create the billing action intent;
- launch checkout;
- recover from return URL;
- poll the intent;
- request safe fulfillment;
- invalidate proposal, workspace settings, and billing queries;
- expose accessible loading/error/success state.

## 15.4 State machine

Do not manage this flow with unrelated booleans.

Use an explicit client state such as:

```ts
type ProposalFollowUpUpgradeState =
  | { kind: "idle" }
  | { kind: "dialog_open" }
  | { kind: "creating_intent" }
  | { kind: "opening_checkout"; intentId: string }
  | { kind: "confirming_payment"; intentId: string }
  | { kind: "fulfilling"; intentId: string }
  | { kind: "success"; intentId: string }
  | { kind: "cancelled"; intentId?: string }
  | { kind: "error"; intentId?: string; message: string };
```

Use an existing state-machine abstraction if the repository already has one.

## 15.5 Polling

Polling must be bounded.

Recommended behavior:

- poll quickly for the first few attempts;
- back off gradually;
- stop on terminal state;
- stop when the component unmounts;
- stop after a reasonable total duration;
- expose a manual retry;
- do not create another checkout automatically.

Example delays:

```txt
1s, 2s, 3s, 5s, 8s, 13s, then stop
```

Adapt to current query infrastructure.

## 15.6 Query invalidation

On fulfillment success, invalidate/refetch:

- the target proposal;
- proposal lists if they show automation state;
- workspace automation settings;
- current billing/entitlement context;
- any automation status query.

## 15.7 Route cleanup

After terminal intent state, remove the intent query parameter with route replacement. Preserve unrelated query parameters.

## 15.8 Error handling

Map safe Worker error codes to concise user messages.

Never display:

- raw JSON;
- provider webhook data;
- stack traces;
- Firebase token details;
- provider customer or subscription IDs.

---

# 16. Analytics and operational events

Use existing analytics or admin operational event infrastructure. Do not add a third-party analytics vendor for this task.

Minimum events:

```txt
proposal_followup_control_viewed
proposal_followup_upgrade_dialog_opened
proposal_followup_upgrade_dialog_dismissed
proposal_followup_upgrade_cta_clicked
proposal_followup_checkout_created
proposal_followup_checkout_opened
proposal_followup_payment_confirmed
proposal_followup_fulfillment_started
proposal_followup_fulfillment_succeeded
proposal_followup_fulfillment_failed
proposal_followup_checkout_cancelled
proposal_followup_checkout_failed
```

Recommended properties:

```txt
workspaceId or existing internal workspace reference
proposalId or existing internal target reference
currentPlanId
requestedPlanId
billingInterval
provider
sourceSurface: proposal_detail | proposal_send_success
hadFutureDay2Window
hadFutureDay5Window
billingPermission
resultCode
```

Do not include:

- client name;
- client email;
- proposal title/content;
- payment card details;
- provider secret payloads;
- Firebase tokens;
- public-link secrets.

Server events are the source of truth for payment confirmation and fulfillment success. Client events alone must not count as conversions.

---

# 17. Ethical conversion requirements

The implementation must follow these rules:

1. Show the paywall only in direct context of enabling proposal follow-ups.
2. State what feature is unlocked.
3. Display the actual server-provided plan and price.
4. Keep `Not now` available.
5. Do not manufacture urgency or scarcity.
6. Do not preselect a more expensive interval without explicit user action.
7. Do not hide renewal information.
8. Do not add optional charges.
9. Do not make cancellation sound shameful or dangerous.
10. Do not claim payment success before server verification.
11. Do not claim reminders are scheduled when no future eligible window remains.
12. Do not send marketing email as part of this flow.
13. Do not use Brevo or ZeptoMail to pressure a user to upgrade.
14. Do not block access to existing user data after a dismissed paywall.

---

# 18. Failure and edge cases

Implement and test all of the following.

## Proposal state changes during checkout

If the proposal becomes accepted, rejected, cancelled, or otherwise ineligible before payment is fulfilled:

- keep the valid subscription active;
- do not schedule an invalid follow-up;
- mark the action intent fulfilled with a safe no-op result or a specific non-retryable fulfillment outcome according to existing patterns;
- tell the user the upgrade is active but the proposal no longer needs follow-up automation.

Suggested copy:

> **Your upgrade is active. This proposal no longer needs a follow-up.**

Do not treat this as a payment failure.

## Workspace changed during checkout

If the browser’s active workspace differs when returning:

- do not expose the intent;
- require the user to switch to the correct workspace or navigate safely;
- enforce workspace ownership on the Worker.

## User loses membership

If the actor is removed from the workspace:

- webhook fulfillment may still complete using server-owned workspace context if the subscription is valid and the action remains authorized by the original billing action policy;
- the removed user must not be able to read the intent afterward;
- follow existing security conventions for actor removal.

Prefer requiring the original actor to have billing permission when creating the intent. Record actor identity for audit.

## Duplicate webhook

- process idempotently;
- do not enable twice;
- do not create duplicate dispatches;
- do not emit duplicate success events where the operational event system supports deduplication.

## Browser closed after payment

- webhook fulfillment must work without the browser;
- on the next proposal visit, the UI must reflect enabled automation from server state.

## Redirect arrives before webhook

- show confirmation state;
- poll;
- do not assume success;
- allow authenticated fulfillment only after authoritative entitlement is active.

## Checkout created but not paid

- leave settings unchanged;
- expire the intent safely;
- allow a new attempt after expiration or explicit retry.

## Provider unavailable

- return a safe checkout-creation error;
- retain the proposal state;
- do not create a misleading pending-payment state if no provider checkout exists.

## User double-clicks CTA

- disable the client CTA;
- use idempotency key;
- reuse the active intent;
- do not create duplicate checkouts.

## Existing active Operational-or-higher subscription

- skip checkout;
- directly fulfill;
- report success.

## Email quota exhausted later

- the scheduler’s existing quota behavior remains authoritative;
- do not bypass quota because payment occurred through this flow;
- expose existing quota status where the product already does so.

---

# 19. Testing requirements

Use the repository’s existing test framework and patterns.

## 19.1 Shared schema tests

Test:

- valid `proposal_follow_up` intent request;
- missing proposal ID;
- unsupported trigger;
- invalid plan ID;
- invalid billing interval;
- client cannot set server-owned fields.

## 19.2 Entitlement tests

Extend `apps/worker/src/billing/entitlements.test.ts` or the correct focused suite.

Verify:

| Plan | Proposal automation |
|---|---|
| Basic | denied |
| Operational | allowed |
| Pro | allowed |
| Founder | allowed |
| Agency | allowed |

Also test inactive, cancelled, past-due, trial, grace-period, or override states according to current entitlement rules.

## 19.3 Intent route tests

Test:

- unauthenticated request rejected;
- non-member rejected;
- member without billing permission rejected;
- proposal from another workspace rejected;
- unsent proposal rejected;
- terminal proposal rejected;
- Basic user receives checkout intent;
- entitled user skips checkout and fulfills;
- repeated idempotency key returns same result;
- active matching intent is reused;
- arbitrary return URL is rejected or ignored;
- expired intent cannot be trusted as paid;
- read route cannot cross workspace boundary;
- fulfill route requires authoritative entitlement.

## 19.4 Provider webhook tests

For each implemented provider:

- valid signed event updates billing state;
- invalid signature rejected;
- unrelated checkout does not fulfill an intent;
- correlated checkout resolves the correct intent;
- duplicate event remains idempotent;
- out-of-order events do not downgrade a confirmed subscription incorrectly;
- subscription update completes even when fulfillment fails;
- fulfillment retry succeeds after transient failure.

Use existing fixtures and fake IDs. Never add real provider credentials.

## 19.5 Scheduler tests

Test:

- automation enabled before day 2 permits day-2/day-5 eligibility;
- automation enabled after day 2 skips day 2;
- automation enabled before day 5 permits day 5;
- automation enabled after day 5 does not retroactively send;
- accepted proposal suppresses reminders;
- rejected/cancelled proposal suppresses reminders;
- existing `automationDispatches` claim prevents duplicates;
- inactive entitlement suppresses send;
- exhausted email quota follows existing behavior;
- cron retry does not duplicate a message.

Use deterministic clocks.

## 19.6 Frontend tests

For both web and agency, or a shared tested component:

- sent Basic-plan proposal opens upgrade dialog;
- `Not now` closes dialog and preserves proposal state;
- entitled user enables directly;
- user without billing permission sees owner message;
- CTA loading state prevents duplicate submission;
- checkout creation error is rendered safely;
- return with pending intent shows confirmation state;
- fulfilled intent refreshes data and shows success;
- cancelled intent shows neutral cancellation message;
- unrelated query parameters are preserved when cleaning the URL;
- focus behavior is correct;
- keyboard interaction works.

## 19.7 End-to-end/manual smoke matrix

Run in provider test mode only.

| Scenario | Razorpay | Dodo |
|---|---:|---:|
| Basic → successful upgrade → follow-ups enabled | Required where provider is configured | Required where provider is configured |
| Cancel checkout | Required | Required |
| Payment success with delayed webhook | Required | Required |
| Duplicate return/refresh | Required | Required |
| Already entitled | Required | Required |
| Proposal becomes accepted during checkout | Required | Required |

Do not run uncontrolled live transactions.

---

# 20. Observability

Use the existing request ID and operational logging conventions.

Log safe structured fields:

```txt
requestId
workspaceId
actorUserId
intentId
trigger
proposalId
provider
intentStatus
resultCode
```

Never log:

- Authorization headers;
- Firebase ID tokens;
- provider webhook secrets;
- full provider payloads containing customer/payment data;
- client email;
- proposal content;
- public proposal tokens.

Create a clear error distinction between:

1. checkout creation failure;
2. payment not yet confirmed;
3. entitlement update failure;
4. action fulfillment failure;
5. proposal no longer eligible.

---

# 21. Rollout

Do not build a new experimentation platform.

If an existing commercial-settings or feature-flag mechanism exists, use it to control the UI entry point while leaving server validation intact.

Suggested logical flag:

```txt
proposalFollowupUpgradeFlowEnabled
```

If no suitable flag exists, keep the new entry component isolated so it can be removed or disabled with a minimal change. Do not introduce a frontend environment flag that can bypass Worker rules.

Recommended rollout:

1. Test mode locally.
2. Internal/admin workspaces.
3. Small percentage or selected beta workspaces if existing flagging supports it.
4. All eligible solo workspaces.
5. Agency surface after parity verification, or simultaneously if mirrored behavior is required by release policy.

Monitor:

- checkout creation errors;
- provider webhook failures;
- fulfillment failures;
- duplicate intent rate;
- conversion rate;
- 30-day cancellation/refund rate;
- support complaints related to unclear billing.

---

# 22. Implementation sequence

Follow this order.

## Phase 1 — Discovery

- Map actual proposal, billing, entitlement, provider, scheduler, and automation-settings code.
- Identify reusable components and route conventions.
- Confirm whether proposal automation is workspace-level or proposal-level.
- Confirm how both frontends mirror the relevant page.

## Phase 2 — Shared contracts

- Add trigger/request/response schemas.
- Add safe public status types.
- Export through existing package entry points.
- Add schema tests.

## Phase 3 — Safe scheduling foundation

- Add activation timestamp only if the existing scheduler lacks late-enable protection.
- Update the scheduler to skip historical reminders.
- Preserve deterministic dispatch claims.
- Add scheduler tests before wiring checkout.

## Phase 4 — Billing action intent store/service

- Add persisted intent record and store methods.
- Add create/read/claim/mark-paid/mark-fulfilled/mark-failed/expire operations.
- Use existing Firestore REST helpers and metadata conventions.
- Add idempotency handling.

## Phase 5 — Checkout correlation

- Extend existing checkout creation to accept a server-created intent ID.
- Add provider metadata/notes where supported.
- Persist provider identifiers.
- Keep provider selection server-side.

## Phase 6 — Webhook fulfillment

- Resolve correlated intent after verified billing update.
- Call one shared fulfillment service from all providers.
- Make fulfillment idempotent.
- Add provider tests.

## Phase 7 — API recovery

- Add authenticated read-intent route.
- Add authenticated idempotent fulfill route.
- Ensure neither route can mark a payment successful.

## Phase 8 — Frontend control and dialog

- Add proposal control.
- Add contextual dialog.
- Use dynamic plan/price data.
- Wire create-intent and checkout.
- Handle already-entitled users.

## Phase 9 — Return recovery

- Parse opaque intent ID.
- Poll safely.
- Retry fulfillment when entitlement is active.
- Refresh proposal/settings/billing data.
- Clean route state.

## Phase 10 — Agency parity

- Apply or verify identical behavior in `apps/agency`.
- Do not assume the web change automatically propagates.

## Phase 11 — Analytics and observability

- Add client funnel events through existing infrastructure.
- Add server source-of-truth payment and fulfillment events.
- Verify no PII or secrets are logged.

## Phase 12 — Validation

Run:

```sh
npm run typecheck
npm run build
npm run check:release
```

Also run the focused worker, frontend, billing, scheduler, and provider test commands discovered in the repository.

If `apps/web` and `apps/agency` have local-first checks affected by the change, run:

```sh
npm run check:local-first -w <workspace>
```

Use actual package names from `package.json`.

---

# 23. Acceptance criteria

The change is complete only when every item below is true.

## Product behavior

- [ ] A sent, eligible proposal exposes a follow-up automation action.
- [ ] An entitled user enables it without checkout.
- [ ] A Basic/non-entitled authorized user sees a contextual upgrade dialog.
- [ ] The dialog displays server-derived plan and price information.
- [ ] `Not now` dismisses without changing proposal, automation, or billing state.
- [ ] The primary CTA creates at most one provider checkout per stable attempt.
- [ ] A user without billing permission cannot create checkout.
- [ ] Verified payment returns the user to the same proposal.
- [ ] The intended action completes automatically after payment.
- [ ] The user does not need to click `Enable follow-ups` again.
- [ ] The UI shows accurate success, pending, cancelled, and failure states.

## Billing and security

- [ ] The Worker revalidates membership, permission, proposal state, plan, provider, and entitlement.
- [ ] Provider redirect parameters are never treated as payment proof.
- [ ] Provider signatures are verified by existing server code.
- [ ] Provider secrets remain server-side.
- [ ] Duplicate requests and webhook deliveries are idempotent.
- [ ] Already-entitled workspaces are not charged again.
- [ ] Cross-workspace intent access is impossible.
- [ ] No arbitrary return URL/open redirect is introduced.

## Automation correctness

- [ ] Existing two-day/five-day scheduling behavior is reused.
- [ ] Historical overdue reminders do not fire when automation is enabled late.
- [ ] Terminal proposal states suppress reminders.
- [ ] Existing dispatch claims prevent duplicates.
- [ ] Email quota and active-entitlement checks remain enforced at send time.

## Frontend quality

- [ ] Web and agency behavior remain aligned.
- [ ] The dialog is keyboard accessible.
- [ ] Focus management is correct.
- [ ] Loading state prevents duplicate checkout creation.
- [ ] Mobile layout is usable.
- [ ] Raw server/provider errors are not exposed.

## Engineering quality

- [ ] Shared schemas are used across frontend and Worker.
- [ ] No duplicate billing or scheduling subsystem is introduced.
- [ ] Tests cover entitlement, intent lifecycle, provider webhook correlation, safe scheduling, and frontend recovery.
- [ ] Typecheck passes.
- [ ] Build passes.
- [ ] Release self-check passes.
- [ ] No real credentials or IDs are committed.

---

# 24. Suggested final code review checklist

Before finishing, inspect the diff for:

- hardcoded `₹999` or `$15` inside product UI rather than billing configuration;
- client-controlled provider or price/product IDs;
- client-controlled workspace IDs where session context should be used;
- an arbitrary checkout return URL;
- duplicate route families;
- duplicate scheduler logic;
- stale reminders being sent immediately after upgrade;
- a checkout return handler that trusts query parameters;
- a webhook handler that combines provider verification and business logic in an untestable block;
- failure to update both web and agency;
- logging of provider payloads, tokens, proposal content, or client email;
- inaccessible dialog focus behavior;
- misleading copy about exact reminder dates;
- annual billing preselected without explicit user choice;
- checkout success that does not complete the intended action.

---

# 25. Required Codex completion report

After implementation, report:

1. The actual files changed.
2. The existing abstractions reused.
3. Whether proposal automation is workspace-level or proposal-level.
4. The exact safe late-enable behavior implemented.
5. The API routes added or extended.
6. How Razorpay and Dodo correlate checkout to the action intent.
7. How duplicate webhooks and fulfillment retries are handled.
8. How web/agency parity was achieved.
9. Tests added and commands run.
10. Any remaining risk or intentionally deferred work.

Do not report the task complete when only the UI is implemented. Completion requires verified payment correlation, authoritative entitlement, idempotent fulfillment, safe scheduling, frontend recovery, tests, and both application surfaces.
