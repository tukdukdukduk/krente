import type { Env } from "../env";
import type { CommercialSettings } from "./commercialSettings";

export const CASHFREE_API_VERSION = "2025-01-01";

export type CashfreePlan = "basic" | "operational" | "pro";
export type CashfreeInterval = "monthly" | "annual";
export type CashfreeStatus = "pending" | "active" | "past_due" | "cancelled" | "expired";

type CashfreePlanDefinition = {
  id: string;
  name: string;
  amount: number;
  maxAmount: number;
  intervalType: "MONTH" | "YEAR";
  maxCycles: number;
};

type CashfreeCustomer = {
  name: string;
  email: string;
  phone: string;
};

type CashfreeCheckoutInput = {
  workspaceId: string;
  userId: string;
  plan: CashfreePlan | "founder";
  interval: CashfreeInterval | "lifetime";
  customer: CashfreeCustomer;
};

function apiBase(env: Env) {
  return (env.CASHFREE_API_BASE_URL ?? "https://api.cashfree.com/pg").replace(/\/$/, "");
}

export function cashfreeMode(env: Env): "sandbox" | "production" {
  return apiBase(env).includes("sandbox") ? "sandbox" : "production";
}

export function cashfreeConfigured(env: Env) {
  return Boolean(env.CASHFREE_CLIENT_ID && env.CASHFREE_CLIENT_SECRET);
}

export function normalizeIndianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export function isValidIndianPhone(value: string) {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone(value));
}

export function cashfreePlanDefinition(
  settings: CommercialSettings,
  plan: CashfreePlan,
  interval: CashfreeInterval
): CashfreePlanDefinition {
  const monthly = {
    basic: settings.indiaBasicMonthly,
    operational: settings.indiaOperationalMonthly,
    pro: settings.indiaProMonthly
  }[plan];
  const amount = interval === "annual" ? monthly * 10 : monthly;
  const maxAmount = interval === "annual" ? settings.indiaProMonthly * 10 : settings.indiaProMonthly;
  const cadence = interval === "annual" ? "annual" : "monthly";
  return {
    id: `centralee_${plan}_${cadence}_${amount}_${maxAmount}`,
    name: `Centralee ${plan[0].toUpperCase()}${plan.slice(1)} ${interval === "annual" ? "Annual" : "Monthly"}`,
    amount,
    maxAmount,
    intervalType: interval === "annual" ? "YEAR" : "MONTH",
    maxCycles: interval === "annual" ? 30 : 360
  };
}

export function cashfreePlanFromId(planId: string | undefined) {
  const match = /^centralee_(basic|operational|pro)_(monthly|annual)_/.exec(planId ?? "");
  return match ? { plan: match[1] as CashfreePlan, interval: match[2] as CashfreeInterval } : undefined;
}

async function cashfreeRequest(env: Env, path: string, init: RequestInit = {}) {
  if (!env.CASHFREE_CLIENT_ID || !env.CASHFREE_CLIENT_SECRET) throw new Error("Cashfree Payments is not configured.");
  return fetch(`${apiBase(env)}${path}`, {
    ...init,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "x-api-version": CASHFREE_API_VERSION,
      "x-client-id": env.CASHFREE_CLIENT_ID,
      "x-client-secret": env.CASHFREE_CLIENT_SECRET,
      ...init.headers
    }
  });
}

async function cashfreeError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null) as { message?: string } | null;
  return new Error(body?.message ?? `${fallback} (${response.status}).`);
}

export async function ensureCashfreePlan(env: Env, definition: CashfreePlanDefinition) {
  const existing = await cashfreeRequest(env, `/plans/${encodeURIComponent(definition.id)}`);
  if (existing.ok) return definition.id;
  if (existing.status !== 404) throw await cashfreeError(existing, "Cashfree could not check the billing plan");

  const created = await cashfreeRequest(env, "/plans", {
    method: "POST",
    headers: { "x-idempotency-key": crypto.randomUUID() },
    body: JSON.stringify({
      plan_id: definition.id,
      plan_name: definition.name,
      plan_type: "PERIODIC",
      plan_currency: "INR",
      plan_recurring_amount: definition.amount,
      plan_max_amount: definition.maxAmount,
      plan_max_cycles: definition.maxCycles,
      plan_intervals: 1,
      plan_interval_type: definition.intervalType,
      plan_note: "Centralee workspace subscription"
    })
  });
  if (!created.ok) {
    // Another checkout may have created the deterministic plan after our GET.
    const raced = await cashfreeRequest(env, `/plans/${encodeURIComponent(definition.id)}`);
    if (raced.ok) return definition.id;
    throw await cashfreeError(created, "Cashfree could not create the billing plan");
  }
  return definition.id;
}

function checkoutId(prefix: string, workspaceId: string) {
  const workspace = workspaceId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 28);
  return `${prefix}_${workspace}_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`;
}

export async function createCashfreeCheckout(
  env: Env,
  settings: CommercialSettings,
  input: CashfreeCheckoutInput
) {
  const returnUrl = `${env.PUBLIC_APP_URL}/settings/account?billing=success&provider=cashfree`;
  const tags = {
    workspace_id: input.workspaceId,
    user_id: input.userId,
    plan: input.plan,
    interval: input.interval
  };

  if (input.plan === "founder") {
    const orderId = checkoutId("ctr_founder", input.workspaceId).slice(0, 45);
    const response = await cashfreeRequest(env, "/orders", {
      method: "POST",
      headers: { "x-idempotency-key": crypto.randomUUID() },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: settings.founderDisplayPriceInr,
        order_currency: "INR",
        customer_details: {
          customer_id: `ctr_${input.userId.replace(/[^a-zA-Z0-9_-]/g, "_")}`.slice(0, 50),
          customer_name: input.customer.name,
          customer_email: input.customer.email,
          customer_phone: input.customer.phone
        },
        order_meta: {
          return_url: returnUrl,
          notify_url: `${env.PUBLIC_API_URL ?? "https://apifreelancer.centralee.com"}/v1/billing/webhooks/cashfree`
        },
        order_note: "Centralee Founder Edition lifetime access",
        order_tags: tags
      })
    });
    const body = await response.json().catch(() => null) as { order_id?: string; payment_session_id?: string; message?: string } | null;
    if (!response.ok || !body?.order_id || !body.payment_session_id) {
      throw new Error(body?.message ?? "Cashfree could not create the Founder checkout.");
    }
    return {
      provider: "cashfree" as const,
      checkoutType: "payment" as const,
      providerId: body.order_id,
      sessionId: body.payment_session_id,
      mode: cashfreeMode(env)
    };
  }

  const definition = cashfreePlanDefinition(settings, input.plan, input.interval as CashfreeInterval);
  await ensureCashfreePlan(env, definition);
  const subscriptionId = checkoutId("ctr_sub", input.workspaceId);
  const firstCharge = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const response = await cashfreeRequest(env, "/subscriptions", {
    method: "POST",
    headers: { "x-idempotency-key": crypto.randomUUID() },
    body: JSON.stringify({
      subscription_id: subscriptionId,
      customer_details: {
        customer_name: input.customer.name,
        customer_email: input.customer.email,
        customer_phone: input.customer.phone
      },
      plan_details: {
        plan_id: definition.id,
        plan_name: definition.name,
        plan_type: "PERIODIC"
      },
      authorization_details: {
        authorization_amount: 1,
        authorization_amount_refund: true,
        payment_methods: ["upi", "card", "enach"]
      },
      subscription_meta: {
        return_url: returnUrl,
        notification_channel: ["EMAIL", "SMS"]
      },
      subscription_expiry_time: "2100-01-01T00:00:00+05:30",
      subscription_first_charge_time: firstCharge,
      subscription_tags: tags
    })
  });
  const body = await response.json().catch(() => null) as {
    subscription_id?: string;
    subscription_session_id?: string;
    message?: string;
  } | null;
  if (!response.ok || !body?.subscription_id || !body.subscription_session_id) {
    throw new Error(body?.message ?? "Cashfree could not create the subscription mandate.");
  }
  return {
    provider: "cashfree" as const,
    checkoutType: "subscription" as const,
    providerId: body.subscription_id,
    planId: definition.id,
    sessionId: body.subscription_session_id,
    mode: cashfreeMode(env)
  };
}

export async function fetchCashfreeOrder(env: Env, orderId: string) {
  const response = await cashfreeRequest(env, `/orders/${encodeURIComponent(orderId)}`);
  if (!response.ok) throw await cashfreeError(response, "Cashfree could not verify the order");
  return response.json() as Promise<any>;
}

export async function fetchCashfreeSubscription(env: Env, subscriptionId: string) {
  const response = await cashfreeRequest(env, `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  if (!response.ok) throw await cashfreeError(response, "Cashfree could not verify the subscription");
  return response.json() as Promise<any>;
}

export async function manageCashfreeSubscription(
  env: Env,
  subscriptionId: string,
  action: "CANCEL" | "ACTIVATE" | "CHANGE_PLAN",
  planId?: string
) {
  const response = await cashfreeRequest(env, `/subscriptions/${encodeURIComponent(subscriptionId)}/manage`, {
    method: "POST",
    headers: { "x-idempotency-key": crypto.randomUUID() },
    body: JSON.stringify({
      subscription_id: subscriptionId,
      action,
      ...(planId ? { action_details: { plan_id: planId } } : {})
    })
  });
  if (!response.ok) throw await cashfreeError(response, "Cashfree could not update the subscription");
  return response.json() as Promise<any>;
}

export function cashfreeStatus(value: string | undefined): CashfreeStatus {
  const normalized = (value ?? "").toUpperCase();
  if (normalized === "ACTIVE" || normalized === "SUCCESS" || normalized === "PAID") return "active";
  if (normalized === "ON_HOLD" || normalized === "FAILED") return "past_due";
  if (["CANCELLED", "CUSTOMER_CANCELLED", "CUSTOMER_PAUSED", "PAUSED"].includes(normalized)) return "cancelled";
  if (["COMPLETED", "EXPIRED", "LINK_EXPIRED", "CARD_EXPIRED", "TERMINATED"].includes(normalized)) return "expired";
  return "pending";
}

export function cashfreeOrderStatus(value: string | undefined): CashfreeStatus {
  const normalized = (value ?? "").toUpperCase();
  if (normalized === "PAID") return "active";
  if (normalized === "EXPIRED" || normalized === "TERMINATED") return "expired";
  return "pending";
}

export function cashfreeOrderWebhookStatus(eventType: string, paymentStatus: string | undefined) {
  return eventType === "PAYMENT_SUCCESS_WEBHOOK" && paymentStatus === "SUCCESS"
    ? "active" as const
    : undefined;
}

async function hmacBase64(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  return btoa(String.fromCharCode(...bytes));
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

export async function verifyCashfreeWebhookSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  receivedSignature: string,
  now = Date.now()
) {
  const parsedTimestamp = Number(timestamp);
  if (!timestamp || !Number.isFinite(parsedTimestamp)) return false;
  const timestampMs = parsedTimestamp > 10_000_000_000 ? parsedTimestamp : parsedTimestamp * 1000;
  if (Math.abs(now - timestampMs) > 5 * 60 * 1000) return false;
  const expected = await hmacBase64(secret, `${timestamp}${rawBody}`);
  return timingSafeEqual(receivedSignature, expected);
}
