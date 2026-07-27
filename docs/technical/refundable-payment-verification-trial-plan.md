# Refundable ₹2 Verification-Gated Trial

## Outcome

Replace the current automatic trial start with a verified-payment gate:

- the user authenticates with Google or email;
- Centralee creates no workspace and grants no trial access yet;
- the user completes a ₹2 Razorpay payment using any method Razorpay exposes for that checkout;
- the Worker verifies the Razorpay signature and independently confirms that the payment is captured and the order is paid;
- only then does Centralee provision the workspace and start the trial;
- Centralee immediately requests a full ₹2 refund and tracks it until processed;
- Freelancer receives 15 days of Pro trial access;
- Agency receives 7 days of Agency trial access.

The authentication identity may exist before payment because it is needed to bind the payment attempt to the correct person, prevent account hijacking, and let interrupted checkout resume safely. The product account, workspace, billing entitlements, and trial do not exist until payment verification succeeds.

## Important product boundary

The ₹2 payment proves that the user completed a real gateway transaction. It does **not** create a reusable mandate for charging the user after the trial. Some payment methods cannot be stored or reused, and a refunded one-time order is not a subscription authorization.

Therefore this implementation will:

1. verify the user with a ₹2 payment;
2. refund the ₹2;
3. start the trial;
4. require the user to complete normal plan checkout before the trial expires.

If automatic charging at trial end is required later, implement a separate Razorpay Subscription/UPI AutoPay mandate flow. Do not describe this verification payment as automatic renewal.

## Provider facts that shape the design

- Razorpay Orders accept INR amounts in paise and document a minimum payment of ₹1, so ₹2 is represented as `200`.
- Standard Checkout may expose cards, UPI, net banking, wallets, and other methods depending on the merchant account and provider approval. Centralee must not hard-code or promise a particular method.
- A successful browser callback is not sufficient. Razorpay requires server-side HMAC signature verification.
- Access should be fulfilled only after the payment is `captured` and its order is `paid`.
- Webhooks are the durable source of truth; an immediate server fetch provides a faster user-facing confirmation when the webhook is delayed.
- Refunds can be created only for captured payments.
- Normal refunds can take 5–10 business days to appear and payment-processing fees are not returned to Centralee.
- Refund processing can be pending or fail because of merchant balance or method/account restrictions, so refund state must be monitored and retried safely.

Official references:

- [Razorpay Standard Checkout integration and signature verification](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)
- [Razorpay Standard Checkout best practices](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/best-practices/)
- [Razorpay Orders API](https://razorpay.com/docs/api/orders/create/)
- [Razorpay payment webhook events](https://razorpay.com/docs/webhooks/payments/)
- [Razorpay refund behavior and timing](https://razorpay.com/docs/payments/refunds/normal/)
- [Razorpay refund FAQs](https://razorpay.com/docs/payments/refunds/faqs/)

## Scope decision

The first release uses Razorpay and INR only because the requested verification amount is ₹2 and the current repository already contains Razorpay order creation, signature verification, payment reconciliation, webhook verification, and refund primitives.

International users should not be silently charged ₹2 INR through a potentially unsupported method. Until an international refundable verification amount/provider is approved, show a clear unavailable message outside the supported Razorpay region. A later international rollout can use the same intent state machine with a provider-specific amount.

## Current behavior to remove

Today `saveUsername` in `apps/worker/src/auth/firestoreAuthStore.ts` provisions the workspace and writes a `trialing` billing record immediately. That means no payment is required.

The replacement must ensure:

- authentication alone never creates `billingSubscriptions/{workspaceId}` with `trialing`;
- username/profile onboarding cannot finish before verification;
- direct API calls cannot bypass the verification step;
- replaying a successful Razorpay response cannot create a second workspace or second trial;
- the trial clock starts once, from a server timestamp after captured-payment verification.

## Minimal architecture

Reuse the existing Firebase authentication, Firestore REST helpers, Razorpay request helper, HMAC verifier, webhook verification, and trial entitlement resolver. Add one Firestore collection and three public/authenticated endpoints. Do not add another service or queue.

### State flow

```text
authenticated identity
        |
        v
verification intent: created
        |
        v
Razorpay ₹2 order + checkout
        |
        +---- failure/dismissal ----> created/failed (retry allowed)
        |
        v
signature valid + payment captured + order paid
        |
        v
atomic claim: verified
        |
        +----> provision workspace + start trial exactly once
        |
        v
request full refund
        |
        +----> refund_pending ----> refund_processed
        |
        +----> refund_failed -----> scheduled retry/admin alert
```

Trial access depends on verified capture, not on refund completion. Once Centralee has accepted the ₹2 payment, a delayed provider refund must not punish the user. Refund failures become an operational debt owed by Centralee and must remain visible until resolved.

## Data model

Create `trialVerificationIntents/{intentId}`:

```txt
intentId: string                     # cryptographically random UUID
userId: string                       # authenticated Firebase UID
email: string
product: "freelancer" | "agency"
trialPlan: "pro" | "agency"
trialDays: 15 | 7
amountMinor: 200
currency: "INR"
provider: "razorpay"
providerOrderId: string
providerPaymentId?: string
paymentMethod?: string               # informational; never used as authorization
status:
  | "created"
  | "payment_pending"
  | "payment_verified"
  | "provisioned"
  | "refund_pending"
  | "refund_processed"
  | "refund_failed"
providerRefundId?: string
refundStatus?: "pending" | "processed" | "failed"
failureReason?: string
createdAt: ISO timestamp
verifiedAt?: ISO timestamp
provisionedAt?: ISO timestamp
refundRequestedAt?: ISO timestamp
refundProcessedAt?: ISO timestamp
expiresAt: ISO timestamp              # 24 hours after creation
updatedAt: ISO timestamp
```

Rules:

- one open intent per Firebase UID and product;
- one successfully provisioned trial per Firebase UID;
- `amountMinor`, `currency`, `trialPlan`, and `trialDays` are server-owned constants;
- never accept these values from the browser;
- never store payment credentials, UPI IDs, card data, or gateway secrets;
- provider order and payment IDs are unique and indexed logically by Firestore document/query checks;
- expired unverified intents can be replaced; verified/provisioned intents are immutable except refund status.

The normal `billingSubscriptions/{workspaceId}` record remains the access source of truth:

```txt
plan: "pro" | "agency"
trialPlan: "pro" | "agency"
status: "trialing"
provider: "razorpay"
verificationIntentId: string
verificationPaymentId: string
trialStartedAt: verified server timestamp
trialEndsAt: trialStartedAt + 15 or 7 calendar days
currentPeriodEnd: trialEndsAt
```

Do not put the refund state in the billing access decision. Keep it on the verification intent.

## API design

All endpoints require a valid Firebase bearer token. The Firebase identity may exist, but workspace provisioning remains blocked.

### `POST /v1/trial-verification/intents`

Request:

```json
{ "product": "freelancer" }
```

Server behavior:

1. Verify Firebase token and verified email.
2. Reject if the UID already owns a workspace, has used a trial, or has a provisioned verification intent.
3. Reuse an unexpired open intent and its still-payable Razorpay order when possible.
4. Otherwise create a Razorpay order for `200` paise, `INR`, receipt `trial_{intentId}`, with notes containing only `intent_id`, `user_id`, and `product`.
5. Save the intent only after Razorpay returns a valid order ID.
6. Return the public Checkout fields: key ID, order ID, amount, currency, merchant name, and intent ID.

Do not accept a requested amount or trial duration from the client.

### `POST /v1/trial-verification/verify`

Request:

```json
{
  "intentId": "...",
  "razorpay_order_id": "...",
  "razorpay_payment_id": "...",
  "razorpay_signature": "..."
}
```

Server behavior:

1. Verify the bearer UID owns the intent.
2. Compare the returned order ID with the server-stored order ID.
3. Verify the Razorpay HMAC signature using the stored order ID.
4. Fetch the payment and order from Razorpay.
5. Require all of:
   - payment ID matches;
   - payment order ID matches;
   - amount is exactly `200`;
   - currency is `INR`;
   - payment status is `captured`;
   - payment `captured` flag is true;
   - order status is `paid`;
   - order amount paid is exactly `200`;
   - provider notes/receipt match the intent where available.
6. Atomically claim the intent as `payment_verified`. If another request already claimed it, return the existing result.
7. Provision the product workspace and billing trial exactly once.
8. Request a full normal refund by omitting a partial amount or explicitly passing `200`.
9. Save the provider refund ID/status.
10. Return the next onboarding route and refund message.

If provider fetching is temporarily unavailable after a valid signature, return `202 payment_confirmation_pending`; do not start the trial. The webhook or a later retry completes it.

### `GET /v1/trial-verification/status`

Returns only the authenticated user's current state:

```json
{
  "status": "payment_pending",
  "canRetryCheckout": true,
  "trialStarted": false,
  "refundStatus": null
}
```

The browser polls this after redirect/refresh and while webhook confirmation is pending.

### Existing webhook: `POST /v1/billing/webhooks/razorpay`

Extend the verified webhook handler to recognize verification orders by their server-recorded provider order ID or signed notes. Handle:

- `payment.captured` / `order.paid`: run the same idempotent verification-and-provision function used by the verify endpoint;
- `payment.failed`: mark the open intent failed but retryable;
- refund events: update `refundStatus` to pending, processed, or failed;
- duplicates and out-of-order events: return success without duplicating provisioning/refunds.

The browser endpoint and webhook must share one backend function. There must be one path that decides whether a verified payment starts a trial.

## Workspace provisioning change

Split the current `saveUsername` responsibility:

1. Profile and username choice may be collected before payment, but remain pending.
2. The chosen username is reserved for the intent for 24 hours rather than permanently created.
3. After verified capture, one Firestore commit creates:
   - username mapping;
   - completed user profile/workspace link;
   - workspace;
   - owner member;
   - trialing billing record;
   - intent provisioning markers.
4. If the username was taken during checkout, ask the user to choose another username without charging again. The already verified intent remains valid and refund processing continues.

Simpler preferred onboarding order:

```text
authenticate -> profile -> freelancer/agency choice -> username reservation
-> ₹2 verification -> atomic workspace creation -> avatar/dashboard
```

Do not create an empty workspace before verification. Existing users logging in bypass this flow.

## Frontend flow

Implement the same behavior in `apps/web` and `apps/agency`, reusing their current Razorpay script loader.

### New verification screen

Add `/onboarding/verify-payment` behind authenticated onboarding guards and before workspace-required routes.

The screen must show:

- “Pay ₹2 to verify your payment method and start your trial.”
- “We request a full refund immediately after verification.”
- “Bank processing can take 5–10 business days.”
- “This does not automatically subscribe or charge you after the trial.”
- trial duration and entitlement: 15-day Pro for Freelancer or 7-day Agency;
- a button that opens Razorpay Standard Checkout;
- retry, pending-confirmation, refund-pending, and verified states;
- support contact for refunds not received after the stated period.

Do not say “instant refund” because provider/bank timing varies.

### Client success behavior

1. Razorpay handler sends the response to `/v1/trial-verification/verify`.
2. `verified + provisioned`: refresh auth/session and continue onboarding.
3. `202 pending`: show confirmation pending and poll status with a capped interval.
4. checkout dismissed: keep the reusable intent/order when valid; do not provision anything.
5. payment failed: show the provider-safe error and allow another attempt.
6. page refresh: load status and resume the correct state.

Never grant access based on the JavaScript callback alone.

## Auth and route guards

Add a pre-workspace onboarding state such as `needs_payment_verification`.

Server/session routing order:

1. unauthenticated -> login/signup;
2. authenticated but missing profile fields -> existing profile steps;
3. profile ready but no verified intent/workspace -> payment verification;
4. verified payment but provisioning needs username correction -> username step;
5. provisioned trial -> avatar/dashboard;
6. expired trial -> pricing/account paywall.

The Worker remains authoritative. Frontend guards are navigation help, not security.

## Refund implementation

After provisioning succeeds, call Razorpay's refund API for the captured payment.

Required behavior:

- use the captured `providerPaymentId` stored on the intent;
- issue one full normal refund;
- persist the refund ID before returning success when possible;
- treat “already refunded” as idempotent success after fetching the payment/refund state;
- never issue more than one refund for an intent/payment;
- never hold trial activation waiting for the bank to finish the refund;
- surface refund status to admin and user account billing history;
- retain verification/refund records for accounting and dispute support.

### Retry policy

Reuse the Cloudflare scheduled Worker:

- scan only `refund_pending` and `refund_failed` intents updated within the retention window;
- fetch current refund/payment state first;
- retry only when no refund exists and the provider error is retryable;
- use bounded exponential attempt timestamps stored on the document, not an in-memory queue;
- stop automatic retries after a small fixed count and create an admin-visible alert;
- never retry a final processed refund.

The first minimal release can retry hourly through the existing scheduler. Add a queue only if volume makes scheduled scans inadequate.

## Security and abuse controls

- Require verified Firebase email before creating a payment intent.
- Bind each intent to UID, normalized email, product, and server-generated order ID.
- Allow one trial per UID and one trial per verified provider payment ID.
- Also check existing workspace ownership and historical verification records before provisioning.
- Rate-limit intent creation by UID and IP using the repository's existing request controls if present.
- Expire unverified intents after 24 hours.
- Generate intent IDs with `crypto.randomUUID()`.
- Compare HMAC signatures in constant time using the existing verifier.
- Fetch payment/order status directly from Razorpay before access is granted.
- Verify exact amount/currency/order linkage; never accept browser values.
- Redact signatures and secrets from logs.
- Store only provider identifiers and the payment method label returned by Razorpay.
- Ensure webhook verification happens before JSON payload trust.
- Make provisioning and refund initiation idempotent under browser retries, webhook retries, and concurrent requests.
- Keep Terms consent timestamp/version tied to the authenticated identity before payment.
- Update Terms, Privacy, Refund Policy, and checkout copy before launch.

₹2 raises the cost of trial abuse but does not prove a unique human. Do not build device fingerprinting until abuse data justifies it.

## Failure matrix

| Situation | Trial | Workspace | Refund | User experience |
|---|---|---|---|---|
| Checkout dismissed | Not started | Not created | None | Retry payment |
| Payment failed | Not started | Not created | None | Retry with any available method |
| Browser callback forged | Not started | Not created | None | Reject and audit |
| Signature valid, payment authorized only | Not started | Not created | None yet | Wait for capture/webhook |
| Payment captured, browser closes | Starts via webhook | Created once | Requested | User resumes on login |
| Payment captured, webhook delayed | Starts after API fetch verifies | Created once | Requested | Short confirmation screen |
| Duplicate callback/webhook | Unchanged | No duplicate | No duplicate | Return current status |
| Capture verified, username conflict | Reserved trial entitlement | Awaiting corrected username | Requested | Choose another username |
| Provision succeeds, refund API times out | Active | Created | Pending/reconciled | Trial continues; status shown |
| Refund pending | Active | Created | Tracked | Explain 5–10 business days |
| Refund fails | Active | Created | Retry/admin debt | User not penalized |
| Trial expires without subscription | Expired | Preserved | Already independent | Existing paywall applies |

## Admin and support

Add a compact verification/refund view to the existing admin user detail rather than a new admin application:

- intent ID;
- UID/email/product;
- Razorpay order/payment/refund IDs;
- amount/currency/payment method;
- verification, provisioning, and refund timestamps/status;
- failure reason and retry count;
- “reconcile status” action;
- “retry refund” action only when safe;
- audit entry for every manual action.

Never add a manual “mark payment verified” action. Admin may reconcile from Razorpay but cannot bypass provider truth.

## Existing users and current trials

- Existing paid, Founder, and Agency subscriptions remain unchanged.
- Trials already started before this rollout remain valid; do not retroactively charge ₹2.
- Legacy migrated trials remain valid.
- Only new trial attempts after the feature flag/cutover require verification.
- Users who authenticated but did not finish onboarding before cutover are routed to verification before workspace creation.

## Feature flag and rollout

Use one server-side commercial setting or environment flag:

```txt
TRIAL_PAYMENT_VERIFICATION_REQUIRED=true
```

This is a temporary rollout safety switch, not permanent product configuration.

Rollout order:

1. Confirm Razorpay live account accepts ₹2 orders and all desired payment methods.
2. Confirm automatic capture is enabled for Orders API payments.
3. Enable and test `payment.captured`, `order.paid`, `payment.failed`, and refund webhooks.
4. Confirm the account can issue refunds through API and has enough balance to fund refunds.
5. Deploy backend collections/endpoints/webhook handling with the flag off.
6. Run live smoke tests using controlled accounts and ₹2 transactions.
7. Verify full refund initiation and webhook reconciliation.
8. Deploy frontend verification step and legal copy.
9. Turn the flag on for internal/admin accounts.
10. Turn it on for a small percentage or a defined cohort if routing supports it; otherwise perform a monitored full cutover.
11. Watch payment success, provisioning, refund, and support metrics for at least one refund processing window.
12. Remove the old automatic-trial creation branch after the rollout is stable.

## File-level implementation map

### Shared

- `packages/shared/src/auth.ts`: add onboarding state and verification response schemas.
- `packages/shared/src/billing.ts`: expose verification/refund status types only if used by both clients.

### Worker

- `apps/worker/src/auth/firestoreAuthStore.ts`: stop creating trial billing records in `saveUsername`; add atomic post-verification provisioning or extract the existing commit into a reused function.
- `apps/worker/src/auth/authRoutes.ts`: return `needs_payment_verification` and prevent username completion from provisioning before verification.
- `apps/worker/src/billing/billingRoutes.ts`: reuse Razorpay order creation, request signing, HMAC verification, status fetch, webhook idempotency, and refund request helpers.
- `apps/worker/src/billing/entitlements.ts`: no policy change beyond ensuring missing verification means no access.
- `apps/worker/src/scheduled.ts`: reconcile pending/failed refunds.
- `apps/worker/src/router.ts`: register the three verification endpoints.
- `apps/worker/src/admin/adminRoutes.ts`: expose verification/refund status and safe reconcile/retry actions.

Prefer placing the small verification route beside billing rather than creating a large new domain layer. Extract a shared finalize function only because both the browser verification endpoint and webhook must call it.

### Freelancer web

- `apps/web/src/pages/SignupPage.tsx`: explain that payment verification is required before trial activation.
- `apps/web/src/pages/onboarding/PaymentVerificationPage.tsx`: add the checkout/status screen.
- `apps/web/src/billing/checkout.ts`: reuse the Razorpay loader and add a verification-order launcher.
- `apps/web/src/routes/onboardingOrder.ts` and auth guards/router: insert the payment step.
- account/billing UI: show ₹2 refund status and clarify that no subscription exists until normal checkout.

### Agency web

Mirror the same five changes in `apps/agency`, with a 7-day Agency trial. Keep behavior identical; only product/trial copy differs.

### Landing/legal

- pricing and signup copy: “₹2 refundable payment verification required.”
- Terms/refund policy: disclose capture, immediate refund request, expected bank timing, non-reusable payment verification, and support path.
- remove any statement that the trial starts immediately upon signup.

## Tests

Keep tests focused on the money/security state machine.

### Unit tests

- exact ₹2/INR constants cannot be overridden by request data;
- valid and invalid Razorpay signatures;
- captured/paid state required;
- wrong amount, currency, order, UID, or payment ID rejected;
- Freelancer receives exactly 15 days; Agency exactly 7;
- repeated finalization returns the original workspace/trial;
- repeated refund request does not create another refund;
- refund failure does not revoke the trial;
- expired/unverified intent cannot provision;
- previously used UID/payment cannot receive another trial.

### Integration tests

- email-authenticated user -> ₹2 order -> verified capture -> workspace/trial -> refund requested;
- Google-authenticated user follows the same path;
- webhook completes provisioning when browser callback is lost;
- browser callback wins while duplicate webhook remains harmless;
- payment failure/dismissal leaves no workspace or trial;
- provider timeout returns pending, then reconciliation finishes;
- username collision after payment does not lose verification/refund;
- scheduled reconciliation moves pending refund to processed;
- expired trial reaches the existing paywall.

### Live smoke test

Before enabling production:

1. Create a controlled new identity.
2. Complete a real ₹2 payment using each payment method that must be supported.
3. Confirm provider payment is captured and order paid.
4. Confirm one workspace and one trial record are created.
5. Confirm the trial start timestamp follows verified capture, not authentication time.
6. Confirm exactly one full ₹2 refund is created.
7. Confirm the user sees the provider refund status.
8. Repeat callback/webhook requests and confirm no duplicates.
9. Confirm production metrics and admin records contain IDs but no payment credentials.

## Monitoring and alerts

Track:

- intents created;
- checkout success/failure/dismissal rate;
- captured payments awaiting provisioning for more than 5 minutes;
- provisioned trials without a refund ID for more than 5 minutes;
- refunds pending longer than 10 business days;
- refund failures and retry exhaustion;
- duplicate/replay rejection counts;
- support contacts about missing refunds;
- payment-processing fees generated by verification transactions.

Alert immediately on captured payments without provisioning or refund initiation. These are money-handling incidents, not ordinary onboarding errors.

## Acceptance criteria

The feature is complete only when:

- no new trial starts from signup/authentication alone;
- no product workspace is provisioned before a server-verified captured ₹2 payment;
- any Razorpay method shown by the merchant checkout can complete verification;
- amount, currency, signature, payment, order, ownership, and capture state are checked server-side;
- each UID/payment can create at most one trial;
- Freelancer trial lasts exactly 15 calendar days and Agency exactly 7;
- one full refund is requested for every accepted verification payment;
- refund status remains traceable until processed or manually resolved;
- browser loss, webhook delay, duplicate delivery, and provider timeouts are recoverable;
- existing users and trials are not disrupted;
- user-facing and legal copy accurately describes refund timing and the lack of automatic renewal;
- typechecks, builds, focused tests, and a real ₹2 live smoke test pass before full rollout.

## Explicitly deferred

- automatic subscription charging at trial end;
- stored payment credentials or mandates;
- international verification pricing/provider;
- device fingerprinting and advanced fraud scoring;
- queues or a separate payments microservice.

Add these only when the business explicitly requires them or production volume proves the minimal Firestore + scheduled Worker design insufficient.
