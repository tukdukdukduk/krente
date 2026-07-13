# Billing and payment operations

Centralee routes Indian checkout through Cashfree Payments and international checkout through Dodo Payments. The Worker is the only trusted payment boundary: it creates checkout sessions, verifies provider webhooks from the raw request body, re-fetches provider state after browser returns, records a payment ledger, and updates workspace entitlements.

## Cashfree production setup

Set these Worker secrets without committing their values:

```sh
cd apps/worker
npx wrangler secret put CASHFREE_CLIENT_ID
npx wrangler secret put CASHFREE_CLIENT_SECRET
```

`CASHFREE_API_BASE_URL` is a checked-in Worker variable. Production uses `https://api.cashfree.com/pg`; local and preview environments should use `https://sandbox.cashfree.com/pg`.

In the Cashfree Merchant Dashboard:

1. Whitelist `https://app.centralee.com` for hosted web checkout.
2. Register `https://apifreelancer.centralee.com/v1/billing/webhooks/cashfree` as the webhook endpoint using API version `2025-01-01`.
3. Enable payment success, payment failed, and user-dropped events for one-time orders.
4. Enable subscription status, authorization status, payment success, payment failed, and payment cancelled events for mandates.

Cashfree signs the exact raw webhook body with the merchant secret. The Worker validates `x-webhook-timestamp` and `x-webhook-signature`, rejects requests older than five minutes, ignores older out-of-order events, and records an event as complete only after its idempotent entitlement and ledger writes succeed.

## Plan and checkout behavior

- Indian Basic, Operational, and Pro plans are periodic Cashfree mandates.
- Cashfree plans are created on demand from the current commercial settings. The deterministic plan ID includes the plan, interval, recurring amount, and authorized maximum, so a price change produces a new immutable provider plan.
- Monthly mandates authorize changes up to the current Pro monthly amount. Annual mandates authorize changes up to the current Pro annual amount. A monthly-to-annual switch may require a new mandate if it exceeds the original authorization cap.
- Founder Edition is a one-time Cashfree order. An `ACTIVE` order is unpaid; only `PAID` grants Founder access and allocates a seat.
- Cashfree requires a valid Indian mobile number for mandate and payment notifications. The web app collects it immediately before checkout and the Worker validates it again.
- Subscription authorization activates product access. Recurring payment failures move the workspace to `past_due`; cancellation stops future provider charges while local access remains until the confirmed next billing date.

## Migration boundary

The application cannot copy payment-provider credentials or mandates through an API deployment. Cashfree documents a managed mandate-porting process that requires Cashfree Support, the partner bank, and an imported mandate list. Audit existing recurring customers with Cashfree before cutover; any mandate Cashfree cannot port must be authorized again by the customer. Do not deploy the provider cutover until that audit, the two production secrets, domain whitelist, and webhook endpoint are complete.

## Release checks

Run:

```sh
npm run typecheck
npm run check:release
npm run build
```

`deploy.sh` also checks the deployed Worker secret names before publishing. It never reads or prints secret values.
