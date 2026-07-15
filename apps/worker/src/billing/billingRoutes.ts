import { z } from "zod";
import { planEntitlements, type PlanId } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import { errorResponse, jsonResponse } from "../responses";
import { billingStatusAtPeriodEnd, getWorkspaceBillingContext, toBillingContextResponse, getFounderSeatsRemaining } from "./entitlements";
import { getCommercialSettings } from "./commercialSettings";

const checkoutSchema = z.object({
  billingCountry: z.string().trim().length(2).transform((value) => value.toUpperCase()),
  plan: z.enum(["basic", "operational", "pro", "founder"]),
  interval: z.enum(["monthly", "annual"])
});

const razorpayVerificationSchema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_subscription_id: z.string().min(1).optional(),
  razorpay_order_id: z.string().min(1).optional(),
  razorpay_signature: z.string().min(1)
}).refine((value) => Boolean(value.razorpay_subscription_id) !== Boolean(value.razorpay_order_id));

const razorpayTestOrderSchema = z.object({
  amount: z.number().int().min(100),
  currency: z.literal("INR")
});

const razorpayTestPaymentSchema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

const razorpayTestOrders = new Map<string, number>();

type BillingProvider = "razorpay" | "dodo";
const checkoutEnabled = true;
const razorpayCheckoutEnabled = true;
type BillingStatus = "pending" | "active" | "past_due" | "cancelled" | "expired";

export type BillingRecord = {
  workspaceId: string;
  userId: string;
  provider: BillingProvider;
  plan: Extract<PlanId, "basic" | "operational" | "pro" | "founder">;
  interval: "monthly" | "annual" | "lifetime";
  billingCountry: string;
  status: BillingStatus;
  providerSubscriptionId?: string;
  providerCustomerId?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  founderSeatNumber?: string; // seat number as string
  updatedAt: string;
};

function bearerToken(request: Request) {
  const value = request.headers.get("authorization");
  return value?.startsWith("Bearer ") ? value.slice(7).trim() : null;
}

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function documentUrl(env: Env, workspaceId: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingSubscriptions/${safeId(workspaceId)}`;
}

function stringField(fields: Record<string, { stringValue?: string }> | undefined, key: string) {
  return fields?.[key]?.stringValue;
}

function booleanField(fields: Record<string, { booleanValue?: boolean; stringValue?: string }> | undefined, key: string) {
  const field = fields?.[key];
  return field?.booleanValue ?? field?.stringValue === "true";
}

async function firestoreRequest(env: Env, url: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers }
  });
}

export async function readBilling(env: Env, workspaceId: string): Promise<BillingRecord | null> {
  const response = await firestoreRequest(env, documentUrl(env, workspaceId));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Billing read failed with ${response.status}`);
  const body = await response.json() as { fields?: Record<string, { stringValue?: string; booleanValue?: boolean }> };
  const fields = body.fields;
  const provider = stringField(fields, "provider") as BillingProvider | undefined;
  const plan = stringField(fields, "plan") as BillingRecord["plan"] | undefined;
  const interval = stringField(fields, "interval") as BillingRecord["interval"] | undefined;
  const status = stringField(fields, "status") as BillingStatus | undefined;
  if (!provider || !plan || !interval || !status) return null;
  const currentPeriodEnd = stringField(fields, "currentPeriodEnd");
  return {
    workspaceId,
    userId: stringField(fields, "userId") ?? "",
    provider,
    plan,
    interval,
    billingCountry: stringField(fields, "billingCountry") ?? "",
    status: billingStatusAtPeriodEnd(status, plan, currentPeriodEnd),
    providerSubscriptionId: stringField(fields, "providerSubscriptionId"),
    providerCustomerId: stringField(fields, "providerCustomerId"),
    currentPeriodEnd,
    cancelAtPeriodEnd: booleanField(fields, "cancelAtPeriodEnd"),
    updatedAt: stringField(fields, "updatedAt") ?? ""
  };
}

export async function consumeClientEmail(env: Env, workspaceId: string) {
  const billing = await readBilling(env, workspaceId);
  const plan: PlanId = billing?.status === "active" ? billing.plan : "free";
  const limit = planEntitlements[plan].monthlyClientEmails;
  if (limit === 0) throw new Error("Client email delivery is not included in this plan.");
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const root = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;
  const month = new Date().toISOString().slice(0, 7);
  const id = safeId(`${workspaceId}_${month}`);
  const name = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingUsage/${id}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const begun = await fetch(`${root}/documents:beginTransaction`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
    if (!begun.ok) throw new Error("Could not begin email allowance transaction.");
    const { transaction } = await begun.json() as { transaction: string };
    const usageResponse = await fetch(`${root}/documents/billingUsage/${id}?transaction=${encodeURIComponent(transaction)}`, { headers: { authorization: `Bearer ${token}` } });
    const usage = usageResponse.ok ? await usageResponse.json() as { fields?: { clientEmails?: { integerValue?: string } } } : null;
    const sent = Number(usage?.fields?.clientEmails?.integerValue ?? 0);
    if (sent >= limit) {
      await fetch(`${root}/documents:rollback`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ transaction }) });
      throw new Error(`This workspace has used its ${limit} client emails for ${month}.`);
    }
    const committed = await fetch(`${root}/documents:commit`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ transaction, writes: [{ update: { name, fields: { workspaceId: { stringValue: workspaceId }, month: { stringValue: month }, clientEmails: { integerValue: String(sent + 1) }, updatedAt: { timestampValue: new Date().toISOString() } } } }] }) });
    if (committed.ok) return { used: sent + 1, limit };
    if (committed.status !== 409) throw new Error(`Email allowance update failed with ${committed.status}`);
  }
  throw new Error("Email allowance was busy. Try sending again.");
}

async function saveBilling(env: Env, record: BillingRecord) {
  const fields = Object.fromEntries(
    Object.entries(record)
      .filter((entry): entry is [string, string | boolean] => ["string", "boolean"].includes(typeof entry[1]))
      .map(([key, value]) => [key, typeof value === "boolean" ? { booleanValue: value } : { stringValue: value }])
  );
  const url = `${documentUrl(env, record.workspaceId)}?updateMask.fieldPaths=${Object.keys(fields).join("&updateMask.fieldPaths=")}`;
  const response = await firestoreRequest(env, url, { method: "PATCH", body: JSON.stringify({ fields }) });
  if (!response.ok) throw new Error(`Billing write failed with ${response.status}`);
}

async function recordWebhookEvent(env: Env, provider: BillingProvider, eventId: string, eventType: string) {
  const id = safeId(`${provider}_${eventId}`);
  const collection = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingWebhookEvents`;
  const response = await firestoreRequest(env, `${collection}?documentId=${id}`, {
    method: "POST",
    body: JSON.stringify({ fields: {
      provider: { stringValue: provider },
      providerEventId: { stringValue: eventId },
      eventType: { stringValue: eventType },
      receivedAt: { timestampValue: new Date().toISOString() }
    } })
  });
  if (response.status === 409) return false;
  if (!response.ok) throw new Error(`Webhook event write failed with ${response.status}`);
  return true;
}

async function recordPayment(env: Env, record: BillingRecord, eventId: string, body: any) {
  const payment = body?.payload?.payment?.entity ?? body?.payload?.order?.entity ?? body?.data?.object ?? body?.data ?? {};
  const providerPaymentId = String(payment.payment_id ?? payment.id ?? eventId);
  const id = safeId(`${record.provider}_${providerPaymentId}`);
  const collection = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingTransactions`;
  const amount = payment.amount ?? payment.total_amount ?? (record.plan === "founder" ? 800000 : 0);
  const response = await firestoreRequest(env, `${collection}?documentId=${id}`, {
    method: "POST",
    body: JSON.stringify({ fields: {
      workspaceId: { stringValue: record.workspaceId },
      userId: { stringValue: record.userId },
      provider: { stringValue: record.provider },
      providerEventId: { stringValue: eventId },
      providerPaymentId: { stringValue: providerPaymentId },
      plan: { stringValue: record.plan },
      interval: { stringValue: record.interval },
      status: { stringValue: "paid" },
      amountMinor: { integerValue: String(amount) },
      currency: { stringValue: String(payment.currency ?? (record.billingCountry === "IN" ? "INR" : "USD")) },
      paidAt: { timestampValue: new Date().toISOString() }
    } })
  });
  if (response.status !== 409 && !response.ok) throw new Error(`Payment ledger write failed with ${response.status}`);
}

async function allocateFounderSeat(env: Env, record: BillingRecord) {
  const seatLimit = (await getCommercialSettings(env)).founderSeatLimit;
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const root = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;
  const counterName = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingCounters/founderEdition`;
  const seatName = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/founderSeats/${safeId(record.workspaceId)}`;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const begun = await fetch(`${root}/documents:beginTransaction`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
    if (!begun.ok) throw new Error("Could not begin Founder seat transaction.");
    const { transaction } = await begun.json() as { transaction: string };
    const counterResponse = await fetch(`${root}/documents/billingCounters/founderEdition?transaction=${encodeURIComponent(transaction)}`, { headers: { authorization: `Bearer ${token}` } });
    const counter = counterResponse.ok ? await counterResponse.json() as { fields?: { claimed?: { integerValue?: string } } } : null;
    const claimed = Number(counter?.fields?.claimed?.integerValue ?? 0);
    if (claimed >= seatLimit) {
      await fetch(`${root}/documents:rollback`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ transaction }) });
      throw new Error(`All ${seatLimit} Founders Edition seats have been claimed.`);
    }
    const seatNumber = claimed + 1;
    const writes = [
      { update: { name: counterName, fields: { claimed: { integerValue: String(seatNumber) }, updatedAt: { timestampValue: new Date().toISOString() } } } },
      { update: { name: seatName, fields: { workspaceId: { stringValue: record.workspaceId }, userId: { stringValue: record.userId }, seatNumber: { integerValue: String(seatNumber) }, claimedAt: { timestampValue: new Date().toISOString() } } }, currentDocument: { exists: false } }
    ];
    const committed = await fetch(`${root}/documents:commit`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ transaction, writes }) });
    if (committed.ok) return seatNumber;
    if (committed.status !== 409) throw new Error(`Founder seat allocation failed with ${committed.status}`);
  }
  throw new Error("Founder seat allocation was busy. The payment is safe and allocation will retry.");
}

async function founderSeatsRemaining(env: Env) {
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingCounters/founderEdition`;
  const response = await firestoreRequest(env, url);
  if (response.status === 404) return 50;
  if (!response.ok) throw new Error("Could not check Founder seat availability.");
  const body = await response.json() as { fields?: { claimed?: { integerValue?: string } } };
  return Math.max(0, 50 - Number(body.fields?.claimed?.integerValue ?? 0));
}

function planKey(plan: string, interval: string) {
  return `${plan.toUpperCase()}_${interval.toUpperCase()}` as "BASIC_MONTHLY" | "BASIC_ANNUAL" | "OPERATIONAL_MONTHLY" | "OPERATIONAL_ANNUAL" | "PRO_MONTHLY" | "PRO_ANNUAL";
}

function configuredDodoPlan(env: Env, plan: string, interval: string) {
  const key = planKey(plan, interval);
  const products = {
    BASIC_MONTHLY: env.DODO_BASIC_MONTHLY_PRODUCT_ID,
    BASIC_ANNUAL: env.DODO_BASIC_ANNUAL_PRODUCT_ID,
    OPERATIONAL_MONTHLY: env.DODO_OPERATIONAL_MONTHLY_PRODUCT_ID,
    OPERATIONAL_ANNUAL: env.DODO_OPERATIONAL_ANNUAL_PRODUCT_ID,
    PRO_MONTHLY: env.DODO_PRO_MONTHLY_PRODUCT_ID,
    PRO_ANNUAL: env.DODO_PRO_ANNUAL_PRODUCT_ID
  };
  const value = products[key];
  if (!value) throw new Error(`Dodo ${plan} ${interval} product is not configured.`);
  return value;
}

function configuredRazorpayPlan(env: Env, plan: string, interval: string) {
  const plans = {
    BASIC_MONTHLY: env.RAZORPAY_BASIC_MONTHLY_PLAN_ID,
    BASIC_ANNUAL: env.RAZORPAY_BASIC_ANNUAL_PLAN_ID,
    OPERATIONAL_MONTHLY: env.RAZORPAY_OPERATIONAL_MONTHLY_PLAN_ID,
    OPERATIONAL_ANNUAL: env.RAZORPAY_OPERATIONAL_ANNUAL_PLAN_ID,
    PRO_MONTHLY: env.RAZORPAY_PRO_MONTHLY_PLAN_ID,
    PRO_ANNUAL: env.RAZORPAY_PRO_ANNUAL_PLAN_ID
  };
  const value = plans[planKey(plan, interval)];
  if (!value) throw new Error(`Razorpay ${plan} ${interval} plan is not configured.`);
  return value;
}

function razorpayPlanFromId(env: Env, planId: string | undefined) {
  if (!planId) return undefined;
  const plans: Array<[BillingRecord["plan"], BillingRecord["interval"], string | undefined]> = [
    ["basic", "monthly", env.RAZORPAY_BASIC_MONTHLY_PLAN_ID], ["basic", "annual", env.RAZORPAY_BASIC_ANNUAL_PLAN_ID],
    ["operational", "monthly", env.RAZORPAY_OPERATIONAL_MONTHLY_PLAN_ID], ["operational", "annual", env.RAZORPAY_OPERATIONAL_ANNUAL_PLAN_ID],
    ["pro", "monthly", env.RAZORPAY_PRO_MONTHLY_PLAN_ID], ["pro", "annual", env.RAZORPAY_PRO_ANNUAL_PLAN_ID]
  ];
  const match = plans.find((entry) => entry[2] === planId);
  return match ? { plan: match[0], interval: match[1] } : undefined;
}

function dodoPlanFromProduct(env: Env, productId: string | undefined) {
  if (!productId) return undefined;
  const plans: Array<[BillingRecord["plan"], BillingRecord["interval"], string | undefined]> = [
    ["basic", "monthly", env.DODO_BASIC_MONTHLY_PRODUCT_ID], ["basic", "annual", env.DODO_BASIC_ANNUAL_PRODUCT_ID],
    ["operational", "monthly", env.DODO_OPERATIONAL_MONTHLY_PRODUCT_ID], ["operational", "annual", env.DODO_OPERATIONAL_ANNUAL_PRODUCT_ID],
    ["pro", "monthly", env.DODO_PRO_MONTHLY_PRODUCT_ID], ["pro", "annual", env.DODO_PRO_ANNUAL_PRODUCT_ID]
  ];
  const match = plans.find((entry) => entry[2] === productId);
  return match ? { plan: match[0], interval: match[1] } : undefined;
}

async function createRazorpayCheckout(env: Env, record: BillingRecord) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) throw new Error("Razorpay is not fully configured.");
  const isFounder = record.plan === "founder";
  const amount = isFounder ? Math.round((await getCommercialSettings(env)).founderDisplayPriceInr * 100) : undefined;
  if (isFounder && (!amount || amount < 100)) throw new Error("Founder payment amount must be at least ₹1.");
  const response = await fetch(`https://api.razorpay.com/v1/${isFounder ? "orders" : "subscriptions"}`, {
    method: "POST",
    headers: {
      authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`,
      "content-type": "application/json"
    },
    body: JSON.stringify(isFounder ? {
      amount,
      currency: "INR",
      receipt: `ctr_founder_${Date.now().toString(36)}_${record.workspaceId}`.slice(0, 40),
      notes: { workspace_id: record.workspaceId, user_id: record.userId, plan: "founder", interval: "lifetime" }
    } : {
      plan_id: configuredRazorpayPlan(env, record.plan, record.interval),
      total_count: record.interval === "monthly" ? 360 : 30,
      quantity: 1,
      customer_notify: true,
      notes: { workspace_id: record.workspaceId, user_id: record.userId, plan: record.plan, interval: record.interval }
    })
  });
  const body = await response.json() as { id?: string; error?: { description?: string } };
  if (!response.ok || !body.id) throw new Error(body.error?.description ?? `Razorpay could not create the ${isFounder ? "order" : "subscription"}.`);
  return {
    provider: "razorpay" as const,
    checkout: isFounder
      ? { keyId: env.RAZORPAY_KEY_ID, orderId: body.id, amount, currency: "INR", name: "Centralee Founders Edition" }
      : { keyId: env.RAZORPAY_KEY_ID, subscriptionId: body.id, name: "Centralee" }
  };
}

function razorpayTestCheckoutEnabled(env: Env) {
  return env.RAZORPAY_TEST_CHECKOUT_ENABLED === "true";
}

async function createRazorpayTestOrder(request: Request, env: Env) {
  if (!razorpayTestCheckoutEnabled(env)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
  const parsed = razorpayTestOrderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Use an INR amount of at least 100 paise.", 400);
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      receipt: `test_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`
    })
  });
  const body = await response.json().catch(() => null) as { id?: string; amount?: number; currency?: string; error?: { description?: string } } | null;
  if (!response.ok || !body?.id || !body.amount || !body.currency) {
    return errorResponse("provider_error", body?.error?.description ?? "Razorpay could not create the test order.", response.status === 401 ? 401 : 500);
  }
  for (const [orderId, expiresAt] of razorpayTestOrders) if (expiresAt < Date.now()) razorpayTestOrders.delete(orderId);
  razorpayTestOrders.set(body.id, Date.now() + 10 * 60 * 1000);
  return jsonResponse({ order_id: body.id, amount: body.amount, currency: body.currency, keyId: env.RAZORPAY_KEY_ID });
}

async function verifyRazorpayTestOrder(request: Request, env: Env) {
  if (!razorpayTestCheckoutEnabled(env)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
  const parsed = razorpayTestPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Invalid Razorpay payment response.", 400);
  const expiresAt = razorpayTestOrders.get(parsed.data.razorpay_order_id);
  if (!expiresAt || expiresAt < Date.now()) return errorResponse("validation_error", "The test order is missing or expired.", 400);
  const verified = await verifyRazorpayCheckoutSignature(
    env.RAZORPAY_KEY_SECRET,
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    "order"
  );
  if (!verified) return errorResponse("invalid_authorization", "Invalid Razorpay payment signature.", 400);
  razorpayTestOrders.delete(parsed.data.razorpay_order_id);
  return jsonResponse({ verified: true });
}

async function createDodoCheckout(env: Env, record: BillingRecord, email?: string) {
  if (!env.DODO_PAYMENTS_API_KEY) throw new Error("Dodo Payments is not configured.");
  const response = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/checkouts`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      product_cart: [{ product_id: record.plan === "founder" ? env.DODO_FOUNDER_PRODUCT_ID : configuredDodoPlan(env, record.plan, record.interval), quantity: 1 }],
      ...(email ? { customer: { email } } : {}),
      return_url: `${env.PUBLIC_APP_URL}/settings/account?billing=success`,
      cancel_url: `${env.PUBLIC_APP_URL}/settings/account?billing=cancelled`,
      metadata: { workspace_id: record.workspaceId, user_id: record.userId, plan: record.plan, interval: record.interval }
    })
  });
  const body = await response.json() as { checkout_url?: string; message?: string };
  if (!response.ok || !body.checkout_url) throw new Error(body.message ?? "Dodo Payments could not create checkout.");
  return { provider: "dodo" as const, checkoutUrl: body.checkout_url };
}

async function hmac(secret: Uint8Array, value: string, output: "hex" | "base64") {
  const key = await crypto.subtle.importKey("raw", secret.buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  if (output === "hex") return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return btoa(String.fromCharCode(...bytes));
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

export async function verifyRazorpayCheckoutSignature(
  secret: string,
  providerId: string,
  paymentId: string,
  signature: string,
  kind: "subscription" | "order"
) {
  const signedValue = kind === "subscription" ? `${paymentId}|${providerId}` : `${providerId}|${paymentId}`;
  const expected = await hmac(new TextEncoder().encode(secret), signedValue, "hex");
  return timingSafeEqual(signature, expected);
}

async function verifyRazorpayWebhook(request: Request, env: Env, rawBody: string) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const received = request.headers.get("x-razorpay-signature") ?? "";
  const expected = await hmac(new TextEncoder().encode(env.RAZORPAY_WEBHOOK_SECRET), rawBody, "hex");
  return timingSafeEqual(received, expected);
}

async function verifyDodoWebhook(request: Request, env: Env, rawBody: string) {
  if (!env.DODO_PAYMENTS_WEBHOOK_SECRET) return false;
  const id = request.headers.get("webhook-id") ?? "";
  const timestamp = request.headers.get("webhook-timestamp") ?? "";
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!id || !timestamp || !Number.isFinite(age) || age > 300) return false;
  const encodedSecret = env.DODO_PAYMENTS_WEBHOOK_SECRET.replace(/^whsec_/, "");
  let secret: Uint8Array;
  try { secret = Uint8Array.from(atob(encodedSecret), (char) => char.charCodeAt(0)); } catch { return false; }
  const expected = await hmac(secret, `${id}.${timestamp}.${rawBody}`, "base64");
  return (request.headers.get("webhook-signature") ?? "")
    .split(" ")
    .some((signature) => timingSafeEqual(signature.replace(/^v1,/, ""), expected));
}

function webhookRecord(env: Env, provider: BillingProvider, body: any): Partial<BillingRecord> & { workspaceId?: string } {
  if (provider === "razorpay") {
    const subscription = body?.payload?.subscription?.entity;
    const order = body?.payload?.order?.entity;
    if (!subscription && order?.notes?.plan === "founder" && body?.event === "order.paid") {
      return {
        workspaceId: order.notes.workspace_id,
        providerSubscriptionId: order.id,
        status: "active"
      };
    }
    const status: Record<string, BillingStatus> = { authenticated: "pending", active: "active", pending: "past_due", halted: "past_due", cancelled: "cancelled", completed: "expired", expired: "expired" };
    const changedPlan = razorpayPlanFromId(env, subscription?.plan_id);
    return {
      workspaceId: subscription?.notes?.workspace_id,
      providerSubscriptionId: subscription?.id,
      providerCustomerId: subscription?.customer_id,
      status: status[subscription?.status] ?? "pending",
      currentPeriodEnd: subscription?.current_end ? new Date(subscription.current_end * 1000).toISOString() : undefined,
      ...changedPlan
    };
  }
  const object = body?.data?.object ?? body?.data ?? {};
  const event = String(body?.type ?? "");
  const status: BillingStatus = event.includes("cancel") ? "cancelled" : event.includes("expired") ? "expired" : event.includes("hold") || event.includes("failed") ? "past_due" : event.includes("active") || event.includes("renewed") || event.includes("success") || event.includes("succeeded") ? "active" : "pending";
  const changedPlan = dodoPlanFromProduct(env, object?.product_id ?? object?.product?.product_id);
  return {
    workspaceId: object?.metadata?.workspace_id,
    providerSubscriptionId: object?.subscription_id ?? object?.id,
    providerCustomerId: object?.customer?.customer_id ?? object?.customer_id,
    status,
    currentPeriodEnd: object?.next_billing_date ?? object?.current_period_end,
    ...changedPlan
  };
}

async function handleWebhook(request: Request, env: Env, provider: BillingProvider) {
  const rawBody = await request.text();
  const verified = provider === "razorpay"
    ? await verifyRazorpayWebhook(request, env, rawBody)
    : await verifyDodoWebhook(request, env, rawBody);
  if (!verified) return errorResponse("invalid_authorization", "Invalid webhook signature.", 401);
  let body: unknown;
  try { body = JSON.parse(rawBody); } catch { return errorResponse("validation_error", "Invalid webhook payload.", 400); }
  const eventType = String((body as any)?.event ?? (body as any)?.type ?? "unknown");
  const eventId = request.headers.get("webhook-id") ?? request.headers.get("x-razorpay-event-id") ?? `${eventType}_${(body as any)?.created_at ?? "unknown"}_${rawBody.length}`;

  // Idempotency check FIRST — before any mutation
  if (!await recordWebhookEvent(env, provider, eventId, eventType)) {
    return jsonResponse({ received: true, duplicate: true });
  }

  const patch = webhookRecord(env, provider, body);
  if (!patch.workspaceId) return jsonResponse({ received: true, ignored: true });
  const existing = await readBilling(env, patch.workspaceId);
  if (!existing || existing.provider !== provider) return jsonResponse({ received: true, ignored: true });
  if (provider === "razorpay" && (!patch.providerSubscriptionId || patch.providerSubscriptionId !== existing.providerSubscriptionId)) {
    return jsonResponse({ received: true, ignored: true });
  }

  // Allocate founder seat on first activation
  let founderSeatNumber: string | undefined;
  if (existing.plan === "founder" && patch.status === "active" && existing.status !== "active") {
    try {
      const seat = await allocateFounderSeat(env, existing);
      founderSeatNumber = String(seat);
    } catch (err) {
      console.error("[billing/webhook] founder seat allocation failed:", err instanceof Error ? err.message : err);
    }
  }

  await saveBilling(env, {
    ...existing,
    ...patch,
    workspaceId: existing.workspaceId,
    ...(founderSeatNumber ? { founderSeatNumber } : {}),
    updatedAt: new Date().toISOString()
  });
  if (patch.status === "active") await recordPayment(env, existing, eventId, body);
  return jsonResponse({ received: true });
}


export async function routeBillingRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/v1/billing/webhooks/razorpay" && request.method === "POST") return handleWebhook(request, env, "razorpay");
  if (url.pathname === "/v1/billing/webhooks/dodo" && request.method === "POST") return handleWebhook(request, env, "dodo");
  if (url.pathname === "/v1/billing/razorpay-test-order" && request.method === "POST") return createRazorpayTestOrder(request, env);
  if (url.pathname === "/v1/billing/razorpay-test-order/verify" && request.method === "POST") return verifyRazorpayTestOrder(request, env);

  const token = bearerToken(request);
  if (!token) return errorResponse("missing_authorization", "Sign in to manage billing.", 401);
  let user;
  try { user = await verifyFirebaseToken(env, token); } catch { return errorResponse("invalid_authorization", "Your session is invalid.", 401); }
  const workspaceId = user.username ?? user.uid;

  if (url.pathname === "/v1/billing/subscription" && request.method === "GET") {
    return jsonResponse(await readBilling(env, workspaceId));
  }

  if (url.pathname === "/v1/billing/context" && request.method === "GET") {
    const ctx = await getWorkspaceBillingContext(env, workspaceId);
    return jsonResponse(toBillingContextResponse(ctx));
  }

  if (url.pathname === "/v1/billing/transactions" && request.method === "GET") {
    const gToken = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
    const r = await fetch(
      `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingTransactions?pageSize=50`,
      { headers: { authorization: `Bearer ${gToken}` } }
    );
    if (!r.ok) return jsonResponse([]);
    const body = await r.json() as { documents?: Array<{ fields?: Record<string, { stringValue?: string; integerValue?: string }> }> };
    const txns = (body.documents ?? [])
      .filter((d) => d.fields?.workspaceId?.stringValue === workspaceId)
      .map((d) => ({
        plan: d.fields?.plan?.stringValue,
        interval: d.fields?.interval?.stringValue,
        provider: d.fields?.provider?.stringValue,
        status: d.fields?.status?.stringValue,
        amountMinor: Number(d.fields?.amountMinor?.integerValue ?? 0),
        currency: d.fields?.currency?.stringValue,
        paidAt: d.fields?.paidAt?.stringValue
      }));
    return jsonResponse(txns);
  }

  if (url.pathname === "/v1/billing/verify-razorpay" && request.method === "POST") {
    if (!env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
    const parsed = razorpayVerificationSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Invalid Razorpay checkout response.", 400);
    const billing = await readBilling(env, workspaceId);
    const providerId = parsed.data.razorpay_subscription_id ?? parsed.data.razorpay_order_id;
    if (!billing || billing.provider !== "razorpay" || !providerId || !billing.providerSubscriptionId || billing.providerSubscriptionId !== providerId) {
      return errorResponse("validation_error", "This Razorpay payment does not match the current checkout.", 400);
    }
    const verified = await verifyRazorpayCheckoutSignature(
      env.RAZORPAY_KEY_SECRET,
      billing.providerSubscriptionId,
      parsed.data.razorpay_payment_id,
      parsed.data.razorpay_signature,
      parsed.data.razorpay_subscription_id ? "subscription" : "order"
    );
    if (!verified) {
      return errorResponse("invalid_authorization", "Invalid Razorpay payment signature.", 401);
    }
    return jsonResponse({ verified: true });
  }

  if (url.pathname === "/v1/billing/cancel" && request.method === "POST") {
    const billing = await readBilling(env, workspaceId);
    if (!billing || !["active", "past_due"].includes(billing.status)) {
      return errorResponse("validation_error", "No active subscription to cancel.", 400);
    }
    if (billing.plan === "founder") return errorResponse("validation_error", "Founder Edition is lifetime and cannot be cancelled.", 400);
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    let providerResponse: Response;
    if (billing.provider === "razorpay") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
      providerResponse = await fetch(`https://api.razorpay.com/v1/subscriptions/${billing.providerSubscriptionId}`, {
        method: "PATCH",
        headers: { authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, "content-type": "application/json" },
        body: JSON.stringify({ cancel_at_cycle_end: true })
      });
    } else {
      if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
      providerResponse = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}`, {
        method: "PATCH",
        headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ cancel_at_next_billing_date: true })
      });
    }
    if (!providerResponse.ok) return errorResponse("provider_error", "The payment provider could not schedule cancellation.", 502);
    await saveBilling(env, { ...billing, cancelAtPeriodEnd: true, updatedAt: new Date().toISOString() });
    return jsonResponse({ scheduled: true, currentPeriodEnd: billing.currentPeriodEnd });
  }

  if (url.pathname === "/v1/billing/resume" && request.method === "POST") {
    const billing = await readBilling(env, workspaceId);
    if (!billing || !billing.cancelAtPeriodEnd) {
      return errorResponse("validation_error", "No pending cancellation to resume.", 400);
    }
    if (billing.provider === "razorpay") return errorResponse("validation_error", "Razorpay cancellations cannot be reversed. Choose a new plan after the current period ends.", 400);
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    let providerResponse: Response;
    if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
    providerResponse = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}`, {
      method: "PATCH",
      headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ cancel_at_next_billing_date: false })
    });
    if (!providerResponse.ok) return errorResponse("provider_error", "The payment provider could not resume this subscription.", 502);
    await saveBilling(env, { ...billing, cancelAtPeriodEnd: false, updatedAt: new Date().toISOString() });
    return jsonResponse({ resumed: true });
  }

  if (url.pathname === "/v1/billing/change-plan" && request.method === "POST") {
    const body = await request.json().catch(() => null) as { plan?: string; interval?: string } | null;
    const newPlan = body?.plan;
    const newInterval = body?.interval ?? "monthly";
    if (!newPlan || !["basic", "operational", "pro"].includes(newPlan)) {
      return errorResponse("validation_error", "Choose basic, operational, or pro.", 400);
    }
    const billing = await readBilling(env, workspaceId);
    if (!billing || !["active", "past_due"].includes(billing.status)) {
      return errorResponse("validation_error", "No active subscription to change.", 400);
    }
    if (billing.plan === "founder") return errorResponse("validation_error", "Founder Edition cannot be changed.", 400);
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    if (!['monthly', 'annual'].includes(newInterval)) return errorResponse("validation_error", "Choose monthly or annual billing.", 400);
    if (billing.plan === newPlan && billing.interval === newInterval) return errorResponse("validation_error", "That is already your current plan.", 400);
    const rank = { basic: 1, operational: 2, pro: 3 } as const;
    const upgrade = rank[newPlan as keyof typeof rank] > rank[billing.plan as keyof typeof rank] || (billing.interval === "monthly" && newInterval === "annual");
    let response: Response;
    if (billing.provider === "razorpay") {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
      response = await fetch(`https://api.razorpay.com/v1/subscriptions/${billing.providerSubscriptionId}`, {
        method: "PATCH",
        headers: { authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, "content-type": "application/json" },
        body: JSON.stringify({ plan_id: configuredRazorpayPlan(env, newPlan, newInterval), schedule_change_at: upgrade ? "now" : "cycle_end", customer_notify: true })
      });
    } else {
      if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
      response = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}/change-plan`, {
        method: "POST",
        headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ product_id: configuredDodoPlan(env, newPlan, newInterval), quantity: 1, proration_billing_mode: upgrade ? "prorated_immediately" : "prorated_next_billing", metadata: { workspace_id: workspaceId, plan: newPlan, interval: newInterval } })
      });
    }
    if (!response.ok) {
      const providerBody = await response.json().catch(() => null) as { message?: string; error?: { description?: string } } | null;
      return errorResponse("provider_error", providerBody?.message ?? providerBody?.error?.description ?? "The payment provider could not change this plan.", 502);
    }
    return jsonResponse({ changed: true, scheduled: !upgrade, plan: newPlan, interval: newInterval });
  }

  if (url.pathname === "/v1/billing/founder-availability" && request.method === "GET") {
    const [remaining, settings] = await Promise.all([getFounderSeatsRemaining(env), getCommercialSettings(env)]);
    return jsonResponse({ remaining, total: settings.founderSeatLimit });
  }

  if (url.pathname === "/v1/billing/checkout" && request.method === "POST") {
    if (!checkoutEnabled) return errorResponse("provider_error", "Checkout is not available yet.", 503);
    const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Choose a valid plan, interval, and billing country.", 400);
    if (parsed.data.plan === "founder" && parsed.data.billingCountry !== "IN" && !env.DODO_FOUNDER_PRODUCT_ID) {
      return errorResponse("provider_error", "International Founders Edition checkout is not configured.", 503);
    }
    if (parsed.data.plan === "founder" && await getFounderSeatsRemaining(env) === 0) {
      const settings = await getCommercialSettings(env);
      return errorResponse("validation_error", `All ${settings.founderSeatLimit} Founders Edition seats have been claimed.`, 409);
    }
    const provider: BillingProvider = parsed.data.billingCountry === "IN" ? "razorpay" : "dodo";
    if (provider === "razorpay" && !razorpayCheckoutEnabled) {
      return errorResponse("provider_error", "India checkout is temporarily unavailable while we finish payment setup.", 503);
    }
    const existing = await readBilling(env, workspaceId);
    if (existing && ["active", "past_due"].includes(existing.status)) {
      return errorResponse("validation_error", "This workspace already has a subscription.", 409);
    }
    const interval = parsed.data.plan === "founder" ? "lifetime" : parsed.data.interval;
    const record: BillingRecord = { workspaceId, userId: user.uid, provider, ...parsed.data, interval, status: "pending", updatedAt: new Date().toISOString() };
    let checkout;
    try {
      checkout = provider === "razorpay" ? await createRazorpayCheckout(env, record) : await createDodoCheckout(env, record, user.email);
    } catch (error) {
      console.error("[billing/checkout] provider error:", error instanceof Error ? error.message : error);
      return errorResponse("provider_error", "The payment provider could not start checkout. Try again.", 502);
    }
    const providerSubscriptionId = checkout.provider === "razorpay"
      ? ("subscriptionId" in checkout.checkout ? checkout.checkout.subscriptionId : checkout.checkout.orderId)
      : undefined;
    await saveBilling(env, { ...record, providerSubscriptionId });
    return jsonResponse(checkout);
  }

  return errorResponse("not_found", "Billing route not found.", 404);
}

/** Public (unauthenticated) Founder seat availability for the landing page. */
export async function routePublicBillingRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/v1/public/billing/founder-availability" && request.method === "GET") {
    const [remaining, settings] = await Promise.all([getFounderSeatsRemaining(env), getCommercialSettings(env)]);
    return new Response(JSON.stringify({ total: settings.founderSeatLimit, remaining, available: remaining > 0 }), {
      headers: { "content-type": "application/json", "cache-control": "public, max-age=60", "access-control-allow-origin": "*" }
    });
  }
  if (url.pathname === "/v1/public/billing/pricing-context" && request.method === "GET") {
    const settings = await getCommercialSettings(env);
    const detectedCountry = request.cf?.country;
    const country = typeof detectedCountry === "string" ? detectedCountry.toUpperCase() : "US";
    const india = country === "IN";
    return new Response(JSON.stringify({
      country,
      region: india ? "india" : "international",
      currency: india ? "INR" : "USD",
      annualDiscountPercent: settings.annualDiscountPercent,
      prices: india
        ? { monthly: { free: 0, basic: settings.indiaBasicMonthly, operational: settings.indiaOperationalMonthly, pro: settings.indiaProMonthly, agency: settings.indiaAgencyMonthly, founder: settings.founderDisplayPriceInr }, annual: { basic: settings.indiaBasicMonthly * 10, operational: settings.indiaOperationalMonthly * 10, pro: settings.indiaProMonthly * 10 } }
        : { monthly: { free: 0, basic: settings.internationalBasicMonthly, operational: settings.internationalOperationalMonthly, pro: settings.internationalProMonthly, agency: settings.internationalAgencyMonthly, founder: settings.founderDisplayPriceUsd }, annual: { basic: settings.internationalBasicMonthly * 10, operational: settings.internationalOperationalMonthly * 10, pro: settings.internationalProMonthly * 10 } }
    }), {
      headers: { "content-type": "application/json", "cache-control": "public, max-age=300", "access-control-allow-origin": "*" }
    });
  }
  return new Response("Not found", { status: 404 });
}
