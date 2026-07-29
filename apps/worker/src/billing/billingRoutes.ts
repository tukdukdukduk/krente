import { z } from "zod";
import { planEntitlements, type PlanId } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import { isAdminUid } from "../admin/adminRoutes";
import { errorResponse, jsonResponse } from "../responses";
import { billingStatusAtPeriodEnd, getWorkspaceBillingContext, toBillingContextResponse } from "./entitlements";
import { getCommercialSettings } from "./commercialSettings";
import { createBillingActionIntent, findOpenBillingActionIntent, getBillingActionIntent, updateBillingActionIntent, type BillingActionIntent } from "./billingActionIntents";
import { createFirestoreGrowthStore } from "../growth/firestoreGrowthStore";
import { enableProposalFollowUps } from "./automationSettingsRoutes";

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
  amount: z.literal(100),
  currency: z.literal("INR")
});

const razorpayTestPaymentSchema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

const razorpayLiveSmokePaymentSchema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_subscription_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

const trialVerificationIntentSchema = z.object({
  product: z.enum(["freelancer", "agency"])
});

const trialVerificationSchema = z.object({
  intentId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

type BillingProvider = "razorpay" | "dodo" | "system" | "admin";
const checkoutEnabled = true;
const razorpayCheckoutEnabled = true;
const FOUNDER_MARKETING_SEATS_LEFT = 7;
export const RAZORPAY_LIVE_SMOKE_AMOUNT = 1_000;
const TRIAL_VERIFICATION_AMOUNT_MINOR = 200;
const TRIAL_VERIFICATION_CURRENCY = "INR";
type BillingStatus = "exploring" | "pending" | "trialing" | "active" | "past_due" | "cancelled" | "expired";

export type BillingRecord = {
  workspaceId: string;
  userId: string;
  provider: BillingProvider;
  plan: PlanId;
  interval: "monthly" | "annual" | "lifetime";
  billingCountry: string;
  status: BillingStatus;
  providerSubscriptionId?: string;
  actionIntentId?: string;
  providerCustomerId?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  founderPaymentReversed?: boolean;
  reversedPaymentId?: string;
  founderSeatNumber?: string; // seat number as string
  trialPlan?: PlanId;
  trialStartedAt?: string;
  trialEndsAt?: string;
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

function trialVerificationUrl(env: Env, workspaceId: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/trialVerifications/${safeId(workspaceId)}`;
}

type TrialVerification = {
  workspaceId: string;
  userId: string;
  product: "freelancer" | "agency";
  trialPlan: "pro" | "agency";
  trialDays: 15 | 7;
  amountMinor: number;
  currency: "INR";
  provider: "razorpay";
  providerOrderId: string;
  providerPaymentId?: string;
  providerRefundId?: string;
  status: "created" | "payment_pending" | "payment_verified" | "provisioned" | "refund_pending" | "refund_processed" | "refund_failed";
  refundStatus?: "pending" | "processed" | "failed";
  failureReason?: string;
  createdAt: string;
  verifiedAt?: string;
  provisionedAt?: string;
  refundRequestedAt?: string;
  refundProcessedAt?: string;
  updatedAt: string;
};

function readTrialVerificationFields(fields: Record<string, { stringValue?: string; integerValue?: string }> | undefined, workspaceId: string): TrialVerification | null {
  if (!fields) return null;
  const product = stringField(fields, "product") as TrialVerification["product"] | undefined;
  const status = stringField(fields, "status") as TrialVerification["status"] | undefined;
  const providerOrderId = stringField(fields, "providerOrderId");
  const userId = stringField(fields, "userId");
  if (!product || !status || !providerOrderId || !userId) return null;
  return {
    workspaceId,
    userId,
    product,
    trialPlan: product === "agency" ? "agency" : "pro",
    trialDays: product === "agency" ? 7 : 15,
    amountMinor: Number(fields.amountMinor?.integerValue ?? TRIAL_VERIFICATION_AMOUNT_MINOR),
    currency: "INR",
    provider: "razorpay",
    providerOrderId,
    providerPaymentId: stringField(fields, "providerPaymentId"),
    providerRefundId: stringField(fields, "providerRefundId"),
    status,
    refundStatus: stringField(fields, "refundStatus") as TrialVerification["refundStatus"],
    failureReason: stringField(fields, "failureReason"),
    createdAt: stringField(fields, "createdAt") ?? "",
    verifiedAt: stringField(fields, "verifiedAt"),
    provisionedAt: stringField(fields, "provisionedAt"),
    refundRequestedAt: stringField(fields, "refundRequestedAt"),
    refundProcessedAt: stringField(fields, "refundProcessedAt"),
    updatedAt: stringField(fields, "updatedAt") ?? ""
  };
}

async function readTrialVerification(env: Env, workspaceId: string) {
  const response = await firestoreRequest(env, trialVerificationUrl(env, workspaceId));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Trial verification read failed with ${response.status}`);
  const body = await response.json() as { fields?: Record<string, { stringValue?: string; integerValue?: string }> };
  return readTrialVerificationFields(body.fields, workspaceId);
}

async function saveTrialVerification(env: Env, verification: TrialVerification) {
  const fields: Record<string, { stringValue?: string; integerValue?: string }> = {};
  for (const [key, value] of Object.entries(verification)) {
    if (typeof value === "number") fields[key] = { integerValue: String(value) };
    else if (typeof value === "string") fields[key] = { stringValue: value };
  }
  const fieldPaths = Object.keys(fields);
  const response = await firestoreRequest(env, `${trialVerificationUrl(env, verification.workspaceId)}?updateMask.fieldPaths=${fieldPaths.join("&updateMask.fieldPaths=")}`, {
    method: "PATCH",
    body: JSON.stringify({ fields })
  });
  if (!response.ok) throw new Error(`Trial verification write failed with ${response.status}`);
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
    actionIntentId: stringField(fields, "actionIntentId"),
    providerCustomerId: stringField(fields, "providerCustomerId"),
    currentPeriodEnd,
    trialPlan: stringField(fields, "trialPlan") as PlanId | undefined,
    trialStartedAt: stringField(fields, "trialStartedAt"),
    trialEndsAt: stringField(fields, "trialEndsAt"),
    cancelAtPeriodEnd: booleanField(fields, "cancelAtPeriodEnd"),
    founderPaymentReversed: booleanField(fields, "founderPaymentReversed"),
    reversedPaymentId: stringField(fields, "reversedPaymentId"),
    updatedAt: stringField(fields, "updatedAt") ?? ""
  };
}

export async function consumeClientEmail(env: Env, workspaceId: string) {
  const billing = await readBilling(env, workspaceId);
  if (!billing || !["active", "past_due", "trialing"].includes(billing.status)) {
    throw new Error("Client email delivery requires an active trial or subscription.");
  }
  const plan: PlanId = billing.plan;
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

export async function saveBilling(env: Env, record: BillingRecord, clearFields: string[] = []) {
  const fields = Object.fromEntries(
    Object.entries(record)
      .filter((entry): entry is [string, string | boolean] => ["string", "boolean"].includes(typeof entry[1]))
      .map(([key, value]) => [key, typeof value === "boolean" ? { booleanValue: value } : { stringValue: value }])
  );
  const fieldPaths = [...new Set([...Object.keys(fields), ...clearFields])];
  const url = `${documentUrl(env, record.workspaceId)}?updateMask.fieldPaths=${fieldPaths.join("&updateMask.fieldPaths=")}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await firestoreRequest(env, url, { method: "PATCH", body: JSON.stringify({ fields }) });
    if (response.ok) return;
    if (response.status < 500 && response.status !== 409 && response.status !== 429) throw new Error(`Billing write failed with ${response.status}`);
  }
  throw new Error("Billing write failed after retries.");
}

async function deleteBilling(env: Env, workspaceId: string) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await firestoreRequest(env, documentUrl(env, workspaceId), { method: "DELETE" });
    if (response.ok || response.status === 404) return;
    if (response.status < 500 && response.status !== 409 && response.status !== 429) throw new Error(`Billing delete failed with ${response.status}`);
  }
  throw new Error("Billing delete failed after retries.");
}

async function restoreTrialAfterAbandonedCheckout(env: Env, billing: BillingRecord) {
  const trialEndsAt = billing.trialEndsAt;
  const trialPlan = billing.trialPlan;
  const activeTrial = Boolean(trialEndsAt && trialPlan && Date.parse(trialEndsAt) > Date.now());
  await saveBilling(env, {
    ...billing,
    plan: activeTrial ? trialPlan! : billing.plan,
    status: activeTrial ? "trialing" : "expired",
    provider: activeTrial ? "system" : billing.provider,
    ...(activeTrial ? { currentPeriodEnd: trialEndsAt } : {}),
    providerSubscriptionId: undefined,
    providerCustomerId: undefined,
    updatedAt: new Date().toISOString()
  }, ["providerSubscriptionId", "providerCustomerId"]);
}

async function webhookEventWasRecorded(env: Env, provider: BillingProvider, eventId: string) {
  const id = safeId(`${provider}_${eventId}`);
  const response = await firestoreRequest(env, `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingWebhookEvents/${id}`);
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`Webhook event read failed with ${response.status}`);
  return true;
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

async function recordPayment(env: Env, record: BillingRecord, eventId: string, body: any, status = "paid", updateExisting = false) {
  const payment = body?.payload?.payment?.entity ?? body?.payload?.order?.entity ?? body?.data?.object ?? body?.data ?? {};
  const providerPaymentId = String(payment.payment_id ?? payment.id ?? eventId);
  const id = safeId(`${record.provider}_${providerPaymentId}`);
  const collection = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingTransactions`;
  const amount = payment.amount ?? payment.total_amount ?? (record.plan === "founder" ? 800000 : 0);
  const now = new Date().toISOString();
  const fields: Record<string, { stringValue?: string; integerValue?: string; timestampValue?: string }> = {
      workspaceId: { stringValue: record.workspaceId },
      userId: { stringValue: record.userId },
      provider: { stringValue: record.provider },
      providerEventId: { stringValue: eventId },
      providerPaymentId: { stringValue: providerPaymentId },
      plan: { stringValue: record.plan },
      interval: { stringValue: record.interval },
      status: { stringValue: status },
      amountMinor: { integerValue: String(amount) },
      amountRefundedMinor: { integerValue: String(payment.amount_refunded ?? 0) },
      currency: { stringValue: String(payment.currency ?? (record.billingCountry === "IN" ? "INR" : "USD")) },
      updatedAt: { timestampValue: now }
  };
  if (!updateExisting) fields.paidAt = { timestampValue: payment.created_at ? new Date(Number(payment.created_at) * 1000).toISOString() : now };
  const response = await firestoreRequest(
    env,
    updateExisting
      ? `${collection}/${id}?updateMask.fieldPaths=${Object.keys(fields).join("&updateMask.fieldPaths=")}`
      : `${collection}?documentId=${id}`,
    { method: updateExisting ? "PATCH" : "POST", body: JSON.stringify({ fields }) }
  );
  if (response.status !== 409 && !response.ok) throw new Error(`Payment ledger write failed with ${response.status}`);
}

async function allocateFounderSeat(env: Env, record: BillingRecord) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const root = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;
  const counterName = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingCounters/founderEdition`;
  const seatId = safeId(record.workspaceId);
  const seatName = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/founderSeats/${seatId}`;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const existingSeat = await fetch(`${root}/documents/founderSeats/${seatId}`, { headers: { authorization: `Bearer ${token}` } });
    if (existingSeat.ok) {
      const seat = await existingSeat.json() as { fields?: { seatNumber?: { integerValue?: string } } };
      return Number(seat.fields?.seatNumber?.integerValue);
    }
    const begun = await fetch(`${root}/documents:beginTransaction`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
    if (!begun.ok) throw new Error("Could not begin Founder seat transaction.");
    const { transaction } = await begun.json() as { transaction: string };
    const counterResponse = await fetch(`${root}/documents/billingCounters/founderEdition?transaction=${encodeURIComponent(transaction)}`, { headers: { authorization: `Bearer ${token}` } });
    const counter = counterResponse.ok ? await counterResponse.json() as { fields?: { claimed?: { integerValue?: string } } } : null;
    const claimed = Number(counter?.fields?.claimed?.integerValue ?? 0);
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

function razorpayAuthorization(env: Env) {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) throw new Error("Razorpay is not configured.");
  const mode = env.RAZORPAY_MODE ?? "test";
  if (!env.RAZORPAY_KEY_ID.startsWith(`rzp_${mode}_`)) throw new Error(`Razorpay ${mode} mode does not match the configured key.`);
  return `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`;
}

async function razorpayRequest(env: Env, path: string, init: RequestInit = {}) {
  return fetch(`https://api.razorpay.com/v1/${path}`, {
    ...init,
    headers: {
      authorization: razorpayAuthorization(env),
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers
    }
  });
}

export function razorpayCancelRequest(subscriptionId: string) {
  return {
    path: `subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    init: { method: "POST", body: JSON.stringify({ cancel_at_cycle_end: true }) } satisfies RequestInit
  };
}

async function validatedRazorpayPlan(env: Env, plan: BillingRecord["plan"], interval: BillingRecord["interval"]) {
  if (plan === "founder" || interval === "lifetime") throw new Error("Founder Edition does not use a recurring Razorpay plan.");
  if (!["basic", "operational", "pro"].includes(plan)) throw new Error("Agency billing is managed outside Razorpay checkout.");
  const planId = configuredRazorpayPlan(env, plan, interval);
  const [response, settings] = await Promise.all([
    razorpayRequest(env, `plans/${planId}`),
    getCommercialSettings(env)
  ]);
  const body = await response.json().catch(() => null) as {
    period?: string;
    interval?: number;
    item?: { amount?: number; currency?: string };
    error?: { description?: string };
  } | null;
  if (!response.ok) throw new Error(body?.error?.description ?? "Razorpay could not validate the selected plan.");
  const monthlyPrice = {
    basic: settings.indiaBasicMonthly,
    operational: settings.indiaOperationalMonthly,
    pro: settings.indiaProMonthly
  }[plan as "basic" | "operational" | "pro"];
  const expectedAmount = Math.round(monthlyPrice * (interval === "annual" ? 10 : 1) * 100);
  const expectedPeriod = interval === "annual" ? "yearly" : "monthly";
  if (body?.item?.currency !== "INR" || body.item.amount !== expectedAmount || body.period !== expectedPeriod || body.interval !== 1) {
    throw new Error(`Razorpay ${plan} ${interval} plan does not match the configured INR price and billing interval.`);
  }
  return planId;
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

function razorpayCheckoutResult(env: Env, record: BillingRecord, providerId: string, amount?: number) {
  if (!env.RAZORPAY_KEY_ID) throw new Error("Razorpay is not configured.");
  return {
    provider: "razorpay" as const,
    checkout: record.plan === "founder"
      ? { keyId: env.RAZORPAY_KEY_ID, orderId: providerId, amount, currency: "INR", name: "Centralee" }
      : { keyId: env.RAZORPAY_KEY_ID, subscriptionId: providerId, name: "Centralee" }
  };
}

async function resumeRazorpayCheckout(env: Env, record: BillingRecord) {
  if (!record.providerSubscriptionId) throw new Error("The pending Razorpay checkout is missing its provider id.");
  let amount: number | undefined;
  if (record.plan === "founder") {
    const order = await fetchRazorpayEntity(env, `orders/${encodeURIComponent(record.providerSubscriptionId)}`, "pending order");
    if (order.status === "paid") {
      const paymentsResponse = await razorpayRequest(env, `orders/${encodeURIComponent(record.providerSubscriptionId)}/payments`);
      const payments = await paymentsResponse.json().catch(() => null) as { items?: any[] } | null;
      const captured = payments?.items?.find((payment) => payment.captured === true || payment.captured === 1 || payment.captured === "1" || payment.status === "captured");
      if (captured?.id) await reconcileRazorpayCheckout(env, record, captured.id);
      throw new Error("Razorpay already received this payment. Refresh billing.");
    }
    amount = Number(order.amount);
    if (!Number.isInteger(amount) || amount < 100 || order.currency !== "INR") throw new Error("The pending Founder order has an invalid amount or currency.");
  } else {
    const subscription = await fetchRazorpaySubscription(env, record.providerSubscriptionId);
    if (subscription.status !== "created") {
      const patch = razorpaySubscriptionPatch(env, subscription);
      await saveBilling(env, { ...record, ...patch, workspaceId: record.workspaceId, updatedAt: new Date().toISOString() } as BillingRecord);
      throw new Error(subscription.status === "active"
        ? "This Razorpay subscription is already active. Refresh billing."
        : "Razorpay already received this checkout. Refresh while confirmation finishes.");
    }
  }
  return razorpayCheckoutResult(env, record, record.providerSubscriptionId, amount);
}

export async function createRazorpayCheckout(env: Env, record: BillingRecord) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw new Error("Razorpay webhook verification is not configured.");
  razorpayAuthorization(env);
  const isFounder = record.plan === "founder";
  const amount = isFounder ? Math.round((await getCommercialSettings(env)).founderDisplayPriceInr * 100) : undefined;
  if (isFounder && (!amount || amount < 100)) throw new Error("Founder payment amount must be at least ₹1.");
  const planId = isFounder ? undefined : await validatedRazorpayPlan(env, record.plan, record.interval);
  const response = await razorpayRequest(env, isFounder ? "orders" : "subscriptions", {
    method: "POST",
    body: JSON.stringify(isFounder ? {
      amount,
      currency: "INR",
      receipt: `ctr_founder_${Date.now().toString(36)}_${record.workspaceId}`.slice(0, 40),
      notes: { workspace_id: record.workspaceId, user_id: record.userId, plan: "founder", interval: "lifetime", ...(record.actionIntentId ? { billing_action_intent_id: record.actionIntentId } : {}) }
    } : {
      plan_id: planId,
      total_count: record.interval === "monthly" ? 360 : 30,
      quantity: 1,
      customer_notify: true,
      notes: { workspace_id: record.workspaceId, user_id: record.userId, plan: record.plan, interval: record.interval, ...(record.actionIntentId ? { billing_action_intent_id: record.actionIntentId } : {}) }
    })
  });
  const body = await response.json().catch(() => null) as { id?: string; error?: { description?: string } } | null;
  if (!response.ok || !body?.id) throw new Error(body?.error?.description ?? `Razorpay could not create the ${isFounder ? "order" : "subscription"}.`);
  return razorpayCheckoutResult(env, record, body.id, amount);
}

export function razorpayTestCheckoutEnabled(env: Env) {
  return env.RAZORPAY_MODE === "test" && env.RAZORPAY_TEST_CHECKOUT_ENABLED === "true";
}

export function razorpayLiveSmokeCheckoutEnabled(env: Env, userId: string) {
  return env.RAZORPAY_MODE === "live"
    && env.RAZORPAY_LIVE_SMOKE_ENABLED === "true"
    && isAdminUid(userId, env.ADMIN_UID);
}

export function razorpayLiveSmokePlanMatches(plan: unknown) {
  const candidate = plan as { period?: unknown; interval?: unknown; item?: { amount?: unknown; currency?: unknown } } | null;
  return candidate?.period === "yearly"
    && candidate.interval === 1
    && candidate.item?.amount === RAZORPAY_LIVE_SMOKE_AMOUNT
    && candidate.item.currency === "INR";
}

async function validatedRazorpayLiveSmokePlan(env: Env) {
  const planId = env.RAZORPAY_LIVE_SMOKE_PLAN_ID;
  if (!planId) throw new Error("The Razorpay smoke-test plan is not configured.");
  const plan = await fetchRazorpayEntity(env, `plans/${encodeURIComponent(planId)}`, "smoke-test plan");
  if (plan.id !== planId || !razorpayLiveSmokePlanMatches(plan)) {
    throw new Error("The Razorpay smoke-test plan must be exactly ₹10 INR, yearly, with interval 1.");
  }
  return planId;
}

async function createRazorpayLiveSmokeSubscription(env: Env, workspaceId: string, userId: string) {
  if (!razorpayLiveSmokeCheckoutEnabled(env, userId)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
  try {
    const planId = await validatedRazorpayLiveSmokePlan(env);
    const response = await razorpayRequest(env, "subscriptions", {
      method: "POST",
      body: JSON.stringify({
        plan_id: planId,
        total_count: 2,
        quantity: 1,
        customer_notify: false,
        notes: {
          centralee_purpose: "live_smoke_test",
          workspace_id: workspaceId,
          user_id: userId
        }
      })
    });
    const body = await response.json().catch(() => null) as { id?: string; plan_id?: string; error?: { description?: string } } | null;
    if (!response.ok || !body?.id || body.plan_id !== planId) {
      return errorResponse("provider_error", body?.error?.description ?? "Razorpay could not create the smoke-test subscription.", 502);
    }
    return jsonResponse({ subscription_id: body.id, keyId: env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error("[billing/razorpay-live-smoke] create failed:", error instanceof Error ? error.message : error);
    return errorResponse("provider_error", error instanceof Error ? error.message : "Razorpay could not start the smoke test.", 502);
  }
}

async function verifyRazorpayLiveSmokeSubscription(request: Request, env: Env, workspaceId: string, userId: string) {
  if (!razorpayLiveSmokeCheckoutEnabled(env, userId)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_LIVE_SMOKE_PLAN_ID) return errorResponse("provider_error", "Razorpay smoke testing is not configured.", 503);
  const parsed = razorpayLiveSmokePaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Invalid Razorpay subscription response.", 400);
  const verified = await verifyRazorpayCheckoutSignature(
    env.RAZORPAY_KEY_SECRET,
    parsed.data.razorpay_subscription_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    "subscription"
  );
  if (!verified) return errorResponse("invalid_authorization", "Invalid Razorpay subscription signature.", 400);

  try {
    const [subscription, payment, plan] = await Promise.all([
      fetchRazorpayEntity(env, `subscriptions/${encodeURIComponent(parsed.data.razorpay_subscription_id)}`, "smoke-test subscription"),
      fetchRazorpayEntity(env, `payments/${encodeURIComponent(parsed.data.razorpay_payment_id)}`, "smoke-test payment"),
      fetchRazorpayEntity(env, `plans/${encodeURIComponent(env.RAZORPAY_LIVE_SMOKE_PLAN_ID)}`, "smoke-test plan")
    ]);
    const validSubscription = subscription.plan_id === env.RAZORPAY_LIVE_SMOKE_PLAN_ID
      && subscription.quantity === 1
      && subscription.total_count === 2
      && ["authenticated", "active"].includes(subscription.status)
      && subscription.notes?.centralee_purpose === "live_smoke_test"
      && subscription.notes?.workspace_id === workspaceId
      && subscription.notes?.user_id === userId;
    const validPayment = payment.id === parsed.data.razorpay_payment_id
      && payment.currency === "INR"
      && Number(payment.amount) > 0
      && ["authorized", "captured", "refunded"].includes(payment.status)
      && (!payment.subscription_id || payment.subscription_id === subscription.id);
    if (!validSubscription || !validPayment || plan.id !== env.RAZORPAY_LIVE_SMOKE_PLAN_ID || !razorpayLiveSmokePlanMatches(plan)) {
      return errorResponse("validation_error", "Razorpay returned a subscription that does not match the admin smoke test.", 400);
    }

    const cancellation = razorpayCancelRequest(subscription.id);
    const cancellationResponse = await razorpayRequest(env, cancellation.path, cancellation.init);
    if (!cancellationResponse.ok) {
      console.error(`[billing/razorpay-live-smoke] verified ${subscription.id}, but cancellation scheduling returned ${cancellationResponse.status}`);
    }
    return jsonResponse({ verified: true, cancellationScheduled: cancellationResponse.ok });
  } catch (error) {
    console.error("[billing/razorpay-live-smoke] verification failed:", error instanceof Error ? error.message : error);
    return errorResponse("provider_error", "Razorpay could not confirm the smoke-test subscription.", 502);
  }
}

async function createRazorpayTestOrder(request: Request, env: Env) {
  if (!razorpayTestCheckoutEnabled(env)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
  const parsed = razorpayTestOrderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Use the fixed INR test amount of 100 paise.", 400);
  const response = await razorpayRequest(env, "orders", {
    method: "POST",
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
  return jsonResponse({ order_id: body.id, amount: body.amount, currency: body.currency, keyId: env.RAZORPAY_KEY_ID });
}

async function verifyRazorpayTestOrder(request: Request, env: Env) {
  if (!razorpayTestCheckoutEnabled(env)) return errorResponse("not_found", "Billing route not found.", 404);
  if (!env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
  const parsed = razorpayTestPaymentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("validation_error", "Invalid Razorpay payment response.", 400);
  const verified = await verifyRazorpayCheckoutSignature(
    env.RAZORPAY_KEY_SECRET,
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    "order"
  );
  if (!verified) return errorResponse("invalid_authorization", "Invalid Razorpay payment signature.", 400);
  const [order, payment] = await Promise.all([
    fetchRazorpayEntity(env, `orders/${encodeURIComponent(parsed.data.razorpay_order_id)}`, "test order"),
    fetchRazorpayEntity(env, `payments/${encodeURIComponent(parsed.data.razorpay_payment_id)}`, "test payment")
  ]);
  const captured = payment.captured === true || payment.captured === 1 || payment.captured === "1" || payment.status === "captured";
  if (order.amount !== 100 || order.currency !== "INR" || payment.order_id !== order.id || !captured) {
    return errorResponse("validation_error", "The Razorpay test payment is not captured for the expected order.", 400);
  }
  return jsonResponse({ verified: true });
}

export async function createDodoCheckout(env: Env, record: BillingRecord, email?: string) {
  if (!env.DODO_PAYMENTS_API_KEY) throw new Error("Dodo Payments is not configured.");
  const response = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/checkouts`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      product_cart: [{ product_id: record.plan === "founder" ? env.DODO_FOUNDER_PRODUCT_ID : configuredDodoPlan(env, record.plan, record.interval), quantity: 1 }],
      ...(email ? { customer: { email } } : {}),
      return_url: record.actionIntentId ? `${env.PUBLIC_APP_URL}/proposals?billingIntent=${encodeURIComponent(record.actionIntentId)}` : `${env.PUBLIC_APP_URL}/settings/account?billing=success`,
      cancel_url: record.actionIntentId ? `${env.PUBLIC_APP_URL}/proposals?billingIntent=${encodeURIComponent(record.actionIntentId)}&billingCancelled=1` : `${env.PUBLIC_APP_URL}/settings/account?billing=cancelled`,
      metadata: { workspace_id: record.workspaceId, user_id: record.userId, plan: record.plan, interval: record.interval, ...(record.actionIntentId ? { billing_action_intent_id: record.actionIntentId } : {}) }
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

function razorpaySubscriptionPatch(env: Env, subscription: any): Partial<BillingRecord> & { workspaceId?: string } {
  const status: Record<string, BillingStatus> = {
    created: "pending",
    authenticated: "pending",
    active: "active",
    pending: "past_due",
    halted: "past_due",
    paused: "pending",
    cancelled: "cancelled",
    completed: "expired",
    expired: "expired"
  };
  const changedPlan = razorpayPlanFromId(env, subscription?.plan_id);
  return {
    workspaceId: subscription?.notes?.workspace_id,
    ...(subscription?.notes?.billing_action_intent_id ? { actionIntentId: subscription.notes.billing_action_intent_id } : {}),
    providerSubscriptionId: subscription?.id,
    providerCustomerId: subscription?.customer_id,
    status: status[subscription?.status] ?? "pending",
    currentPeriodEnd: subscription?.current_end ? new Date(subscription.current_end * 1000).toISOString() : undefined,
    ...changedPlan
  };
}

async function fetchRazorpaySubscription(env: Env, subscriptionId: string) {
  const response = await razorpayRequest(env, `subscriptions/${encodeURIComponent(subscriptionId)}`);
  const body = await response.json().catch(() => null) as any;
  if (!response.ok || !body?.id) throw new Error(body?.error?.description ?? "Razorpay could not confirm the subscription state.");
  return body;
}

async function fetchRazorpayEntity(env: Env, path: string, label: string) {
  const response = await razorpayRequest(env, path);
  const body = await response.json().catch(() => null) as any;
  if (!response.ok || !body?.id) throw new Error(body?.error?.description ?? `Razorpay could not confirm the ${label}.`);
  return body;
}

async function createTrialVerificationOrder(env: Env, workspaceId: string, userId: string, product: "freelancer" | "agency") {
  const response = await razorpayRequest(env, "orders", {
    method: "POST",
    body: JSON.stringify({
      amount: TRIAL_VERIFICATION_AMOUNT_MINOR,
      currency: TRIAL_VERIFICATION_CURRENCY,
      receipt: `trial_${safeId(workspaceId)}_${Date.now()}`.slice(0, 40),
      notes: { workspace_id: workspaceId, user_id: userId, product, purpose: "trial_verification" }
    })
  });
  const body = await response.json().catch(() => null) as { id?: string; amount?: number; currency?: string; status?: string; error?: { description?: string } } | null;
  if (!response.ok || !body?.id || body.amount !== TRIAL_VERIFICATION_AMOUNT_MINOR || body.currency !== TRIAL_VERIFICATION_CURRENCY) {
    throw new Error(body?.error?.description ?? "Razorpay could not create the trial verification payment.");
  }
  return body;
}

async function createTrialVerification(env: Env, verification: TrialVerification) {
  const collection = trialVerificationUrl(env, verification.workspaceId).replace(/\/[^/]+$/, "");
  const response = await firestoreRequest(env, `${collection}?documentId=${encodeURIComponent(safeId(verification.workspaceId))}`, {
    method: "POST",
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(verification).filter(([, value]) => typeof value === "string" || typeof value === "number").map(([key, value]) => [key, typeof value === "number" ? { integerValue: String(value) } : { stringValue: value }])) })
  });
  if (response.status === 409) return;
  if (!response.ok) throw new Error(`Trial verification create failed with ${response.status}`);
}

async function refundTrialVerification(env: Env, verification: TrialVerification) {
  if (!verification.providerPaymentId || verification.refundStatus === "processed") return verification;
  if (verification.providerRefundId && verification.refundStatus === "pending") return verification;
  const payment = await fetchRazorpayEntity(env, `payments/${encodeURIComponent(verification.providerPaymentId)}`, "trial verification payment");
  if (isFullyRefundedRazorpayPayment(payment)) {
    const updated = { ...verification, refundStatus: "processed" as const, status: "refund_processed" as const, refundProcessedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    await saveTrialVerification(env, updated);
    return updated;
  }
  if (!payment.captured && payment.status !== "captured") throw new Error("The trial verification payment is not captured and cannot be refunded yet.");
  const response = await razorpayRequest(env, `payments/${encodeURIComponent(verification.providerPaymentId)}/refund`, {
    method: "POST",
    body: JSON.stringify({ amount: TRIAL_VERIFICATION_AMOUNT_MINOR, notes: { purpose: "trial_verification_refund", workspace_id: verification.workspaceId } })
  });
  const body = await response.json().catch(() => null) as { id?: string; status?: string; error?: { description?: string } } | null;
  if (!response.ok || !body?.id) {
    const failed = { ...verification, refundStatus: "failed" as const, status: "refund_failed" as const, failureReason: body?.error?.description ?? "Refund request failed.", updatedAt: new Date().toISOString() };
    await saveTrialVerification(env, failed);
    return failed;
  }
  const updated = { ...verification, providerRefundId: body.id, refundStatus: "pending" as const, status: "refund_pending" as const, refundRequestedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  await saveTrialVerification(env, updated);
  return updated;
}

async function activateVerifiedTrial(env: Env, verification: TrialVerification, paymentId: string) {
  const existing = await readBilling(env, verification.workspaceId);
  if (!existing || existing.userId !== verification.userId) throw new Error("The trial verification is not attached to a valid workspace owner.");
  if (["trialing", "active", "past_due"].includes(existing.status)) return verification;
  if (existing.status !== ("exploring" as BillingStatus)) throw new Error("This workspace is not eligible for a verification trial.");
  const startedAt = new Date().toISOString();
  const endsAt = new Date(Date.parse(startedAt) + verification.trialDays * 86_400_000).toISOString();
  await saveBilling(env, {
    ...existing,
    provider: "razorpay",
    status: "trialing",
    plan: verification.trialPlan,
    trialPlan: verification.trialPlan,
    trialStartedAt: startedAt,
    trialEndsAt: endsAt,
    currentPeriodEnd: endsAt,
    providerSubscriptionId: undefined,
    updatedAt: startedAt
  }, ["providerSubscriptionId", "providerCustomerId"]);
  const provisioned = { ...verification, providerPaymentId: paymentId, status: "provisioned" as const, verifiedAt: verification.verifiedAt ?? startedAt, provisionedAt: startedAt, updatedAt: startedAt };
  await saveTrialVerification(env, provisioned);
  return provisioned;
}

export function isFullyRefundedRazorpayPayment(payment: any) {
  return Number(payment?.amount ?? 0) > 0 && Number(payment?.amount_refunded ?? 0) >= Number(payment.amount);
}

async function reconcileRazorpayCheckout(env: Env, billing: BillingRecord, paymentId: string) {
  if (!billing.providerSubscriptionId) throw new Error("The Razorpay checkout id is missing.");
  const payment = await fetchRazorpayEntity(env, `payments/${encodeURIComponent(paymentId)}`, "payment");
  const captured = payment.captured === true || payment.captured === 1 || payment.captured === "1" || payment.status === "captured";
  let patch: Partial<BillingRecord> & { workspaceId?: string };
  if (billing.plan === "founder") {
    const order = await fetchRazorpayEntity(env, `orders/${encodeURIComponent(billing.providerSubscriptionId)}`, "order");
    if (payment.order_id !== billing.providerSubscriptionId) throw new Error("The Razorpay payment does not belong to this order.");
    const fullyRefunded = isFullyRefundedRazorpayPayment(payment);
    if (billing.founderPaymentReversed || fullyRefunded) {
      await saveBilling(env, {
        ...billing,
        status: "cancelled",
        founderPaymentReversed: true,
        reversedPaymentId: payment.id,
        updatedAt: new Date().toISOString()
      });
      return "cancelled" as const;
    }
    patch = { workspaceId: billing.workspaceId, providerSubscriptionId: order.id, status: captured && order.status === "paid" ? "active" : "pending" };
  } else {
    patch = razorpaySubscriptionPatch(env, await fetchRazorpaySubscription(env, billing.providerSubscriptionId));
  }
  if (patch.workspaceId && patch.workspaceId !== billing.workspaceId) throw new Error("The Razorpay checkout belongs to another workspace.");
  let founderSeatNumber: string | undefined;
  if (billing.plan === "founder" && patch.status === "active" && billing.status !== "active") {
    founderSeatNumber = String(await allocateFounderSeat(env, billing));
  }
  const updated = {
    ...billing,
    ...patch,
    workspaceId: billing.workspaceId,
    ...(founderSeatNumber ? { founderSeatNumber } : {}),
    updatedAt: new Date().toISOString()
  } as BillingRecord;
  await saveBilling(env, updated);
  if (captured) await recordPayment(env, updated, `checkout_verified_${payment.id}`, { payload: { payment: { entity: payment } } });
  return updated.status;
}

export function hasCapturedRazorpayPayment(body: any) {
  const payment = body?.payload?.payment?.entity;
  return Boolean(payment?.id) && (payment.captured === true || payment.captured === 1 || payment.captured === "1" || payment.status === "captured");
}

export function webhookRecord(env: Env, provider: BillingProvider, body: any): Partial<BillingRecord> & { workspaceId?: string } {
  if (provider === "razorpay") {
    const subscription = body?.payload?.subscription?.entity;
    const order = body?.payload?.order?.entity;
    if (!subscription && order?.notes?.plan === "founder" && body?.event === "order.paid") {
      return {
        workspaceId: order.notes.workspace_id,
        ...(order.notes.billing_action_intent_id ? { actionIntentId: order.notes.billing_action_intent_id } : {}),
        providerSubscriptionId: order.id,
        status: "active"
      };
    }
    return razorpaySubscriptionPatch(env, subscription);
  }
  const object = body?.data?.object ?? body?.data ?? {};
  const event = String(body?.type ?? "");
  const status: BillingStatus = event.includes("cancel") ? "cancelled" : event.includes("expired") ? "expired" : event.includes("hold") || event.includes("failed") ? "past_due" : event.includes("active") || event.includes("renewed") || event.includes("success") || event.includes("succeeded") ? "active" : "pending";
  const changedPlan = dodoPlanFromProduct(env, object?.product_id ?? object?.product?.product_id);
  return {
    workspaceId: object?.metadata?.workspace_id,
    ...(object?.metadata?.billing_action_intent_id ? { actionIntentId: object.metadata.billing_action_intent_id } : {}),
    providerSubscriptionId: object?.subscription_id ?? object?.id,
    providerCustomerId: object?.customer?.customer_id ?? object?.customer_id,
    status,
    currentPeriodEnd: object?.next_billing_date ?? object?.current_period_end,
    ...changedPlan
  };
}

async function handleRazorpayFinancialReversal(env: Env, eventType: string, eventId: string, body: any) {
  const tracked = eventType === "refund.processed" || eventType.startsWith("payment.dispute.");
  if (!tracked) return null;
  const payment = body?.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id) return jsonResponse({ received: true, ignored: true });
  const order = await fetchRazorpayEntity(env, `orders/${encodeURIComponent(payment.order_id)}`, "order");
  if (order?.notes?.plan !== "founder" || !order?.notes?.workspace_id) return jsonResponse({ received: true, ignored: true });
  const existing = await readBilling(env, order.notes.workspace_id);
  if (!existing || existing.provider !== "razorpay" || existing.plan !== "founder" || existing.providerSubscriptionId !== order.id) {
    return jsonResponse({ received: true, ignored: true });
  }
  const fullyRefunded = eventType === "refund.processed" && isFullyRefundedRazorpayPayment(payment);
  const disputeLost = eventType === "payment.dispute.lost";
  const disputeWon = eventType === "payment.dispute.won";
  const transactionStatus = fullyRefunded ? "refunded" : eventType === "refund.processed" ? "partially_refunded" : disputeLost ? "chargeback" : disputeWon ? "paid" : "disputed";
  let updated = existing;
  if (fullyRefunded || disputeLost || disputeWon) {
    updated = {
      ...existing,
      status: disputeWon ? "active" : "cancelled",
      founderPaymentReversed: !disputeWon,
      reversedPaymentId: payment.id,
      updatedAt: new Date().toISOString()
    };
    await saveBilling(env, updated);
  }
  await recordPayment(env, updated, eventId, body, transactionStatus, true);
  const recorded = await recordWebhookEvent(env, "razorpay", eventId, eventType);
  return jsonResponse({ received: true, ...(!recorded ? { duplicate: true } : {}) });
}

async function handleTrialVerificationWebhook(env: Env, eventType: string, body: any) {
  if (!['payment.captured', 'order.paid'].includes(eventType)) return null;
  const payment = body?.payload?.payment?.entity;
  const order = body?.payload?.order?.entity;
  const orderId = payment?.order_id ?? order?.id;
  if (!orderId) return null;
  const orderEntity = order?.id ? order : await fetchRazorpayEntity(env, `orders/${encodeURIComponent(orderId)}`, "trial verification order");
  if (orderEntity?.notes?.purpose !== "trial_verification" || !orderEntity?.notes?.workspace_id) return null;
  const verification = await readTrialVerification(env, orderEntity.notes.workspace_id);
  if (!verification || verification.providerOrderId !== orderId) return jsonResponse({ received: true, ignored: true });
  if (["provisioned", "refund_pending", "refund_processed", "refund_failed"].includes(verification.status)) return jsonResponse({ received: true, duplicate: true });
  if (!payment?.id) return jsonResponse({ received: true, pending: true });
  const paymentEntity = payment;
  const captured = paymentEntity?.order_id === orderId && Number(paymentEntity?.amount) === TRIAL_VERIFICATION_AMOUNT_MINOR && paymentEntity?.currency === TRIAL_VERIFICATION_CURRENCY && (paymentEntity?.captured === true || paymentEntity?.status === "captured");
  if (!captured || orderEntity.status !== "paid") return jsonResponse({ received: true, pending: true });
  const verified = { ...verification, providerPaymentId: paymentEntity.id, status: "payment_verified" as const, verifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  await saveTrialVerification(env, verified);
  const provisioned = await activateVerifiedTrial(env, verified, paymentEntity.id);
  const refunded = await refundTrialVerification(env, provisioned);
  return jsonResponse({ received: true, trialActivated: true, status: refunded.status });
}

async function fulfillProposalFollowUpIntent(env: Env, intentId: string): Promise<BillingActionIntent> {
  const intent = await getBillingActionIntent(env, intentId);
  if (!intent) throw new Error("Billing action intent not found.");
  if (intent.status === "fulfilled") return intent;
  if (Date.parse(intent.expiresAt) < Date.now() && intent.status !== "paid") {
    return updateBillingActionIntent(env, intent, { status: "expired", failureCode: "BILLING_ACTION_INTENT_EXPIRED" });
  }
  const ctx = await getWorkspaceBillingContext(env, intent.workspaceId);
  if (!ctx.entitlements.automatedFollowUps) throw new Error("Payment has not been confirmed.");
  const store = createFirestoreGrowthStore(env);
  const proposal = (await store.listProposals(intent.workspaceId)).find((item) => item.id === intent.proposalId);
  if (!proposal) return updateBillingActionIntent(env, intent, { status: "fulfilled", fulfilledAt: new Date().toISOString() });
  if (!["sent"].includes(proposal.status) || !proposal.contactEmail) {
    return updateBillingActionIntent(env, intent, { status: "fulfilled", fulfilledAt: new Date().toISOString() });
  }
  const fulfilling = await updateBillingActionIntent(env, intent, { status: "fulfilling" });
  try {
    await enableProposalFollowUps(env, intent.workspaceId);
    return updateBillingActionIntent(env, fulfilling, { status: "fulfilled", fulfilledAt: new Date().toISOString() });
  } catch (error) {
    await updateBillingActionIntent(env, fulfilling, { status: "failed", failureCode: "FULFILLMENT_FAILED" }).catch(() => undefined);
    throw error;
  }
}

async function routeBillingActionIntent(request: Request, env: Env, user: any): Promise<Response | null> {
  const url = new URL(request.url);
  const workspaceId = user.workspaceId ?? user.username ?? user.uid;
  if (url.pathname === "/v1/billing/action-intents" && request.method === "POST") {
    const parsed = (await request.json().catch(() => null)) as any;
    if (!parsed || parsed.trigger !== "proposal_follow_up" || typeof parsed?.target?.proposalId !== "string") return errorResponse("validation_error", "Choose a valid proposal follow-up action.", 400);
    const store = createFirestoreGrowthStore(env);
    const proposal = (await store.listProposals(workspaceId)).find((item) => item.id === parsed.target.proposalId);
    if (!proposal) return errorResponse("not_found", "Proposal not found.", 404);
    if (proposal.status !== "sent" || !proposal.contactEmail) return errorResponse("validation_error", "This proposal is not eligible for follow-up automation.", 409);
    const existing = await findOpenBillingActionIntent(env, workspaceId, proposal.id);
    if (existing) return jsonResponse({ intent: existing, checkout: null, alreadyEntitled: false, fulfilled: existing.status === "fulfilled" });
    const intent = await createBillingActionIntent(env, {
      workspaceId, actorUserId: user.uid, trigger: "proposal_follow_up", proposalId: proposal.id,
      requestedPlanId: parsed.requestedPlanId === "pro" ? "pro" : "operational",
      requestedBillingInterval: parsed.requestedBillingInterval === "annual" ? "annual" : "monthly"
    });
    const ctx = await getWorkspaceBillingContext(env, workspaceId);
    if (ctx.entitlements.automatedFollowUps) {
      const fulfilled = await fulfillProposalFollowUpIntent(env, intent.id);
      return jsonResponse({ intent: fulfilled, checkout: null, alreadyEntitled: true, fulfilled: fulfilled.status === "fulfilled" });
    }
    if (user.role === "member") {
      await updateBillingActionIntent(env, intent, { status: "failed", failureCode: "BILLING_PERMISSION_REQUIRED" });
      return errorResponse("forbidden", "A workspace owner must upgrade before enabling proposal follow-ups.", 403);
    }
    if (!ctx.hasAccess) return errorResponse("forbidden", "Choose a plan before enabling proposal follow-ups.", 402);
    const provider = ctx.billingCountry === "IN" ? "razorpay" : "dodo";
    const record: BillingRecord = {
      workspaceId, userId: user.uid, provider, plan: intent.requestedPlanId as PlanId,
      interval: intent.requestedBillingInterval, billingCountry: ctx.billingCountry ?? "US", status: "pending",
      actionIntentId: intent.id, updatedAt: new Date().toISOString()
    };
    await saveBilling(env, record);
    try {
      const checkout: any = provider === "razorpay" ? await createRazorpayCheckout(env, record) : await createDodoCheckout(env, record, user.email);
      const providerId = provider === "razorpay" ? (("subscriptionId" in checkout.checkout ? checkout.checkout.subscriptionId : checkout.checkout.orderId) ?? "") : undefined;
      const updated = await updateBillingActionIntent(env, intent, { status: "checkout_created", provider, providerCheckoutId: providerId, providerSubscriptionId: providerId });
      return jsonResponse({ intent: updated, checkout, alreadyEntitled: false, fulfilled: false });
    } catch {
      await updateBillingActionIntent(env, intent, { status: "failed", failureCode: "CHECKOUT_CREATION_FAILED" });
      return errorResponse("provider_error", "The payment provider could not start checkout. Try again.", 502);
    }
  }
  const match = url.pathname.match(/^\/v1\/billing\/action-intents\/([^/]+)(?:\/fulfill)?$/);
  if (!match || (request.method !== "GET" && request.method !== "POST")) return null;
  const intent = await getBillingActionIntent(env, match[1]);
  if (!intent || intent.workspaceId !== workspaceId) return errorResponse("not_found", "Billing action intent not found.", 404);
  if (request.method === "POST" && url.pathname.endsWith("/fulfill")) {
    try { return jsonResponse({ intent: await fulfillProposalFollowUpIntent(env, intent.id), fulfilled: true }); }
    catch { return errorResponse("provider_error", "Payment is still being confirmed.", 202); }
  }
  return jsonResponse({ intent, entitlementActive: (await getWorkspaceBillingContext(env, workspaceId)).entitlements.automatedFollowUps, fulfillment: { completed: intent.status === "fulfilled" } });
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
  if (await webhookEventWasRecorded(env, provider, eventId)) return jsonResponse({ received: true, duplicate: true });
  if (provider === "razorpay") {
    const trialResponse = await handleTrialVerificationWebhook(env, eventType, body);
    if (trialResponse) {
      await recordWebhookEvent(env, provider, eventId, eventType);
      return trialResponse;
    }
    const reversalResponse = await handleRazorpayFinancialReversal(env, eventType, eventId, body);
    if (reversalResponse) return reversalResponse;
  }

  let patch = webhookRecord(env, provider, body);
  const subscriptionId = provider === "razorpay" ? (body as any)?.payload?.subscription?.entity?.id : undefined;
  if (subscriptionId) patch = razorpaySubscriptionPatch(env, await fetchRazorpaySubscription(env, subscriptionId));
  if (!patch.workspaceId) return jsonResponse({ received: true, ignored: true });
  const existing = await readBilling(env, patch.workspaceId);
  if (!existing || existing.provider !== provider) return jsonResponse({ received: true, ignored: true });
  if (provider === "razorpay" && (!patch.providerSubscriptionId || patch.providerSubscriptionId !== existing.providerSubscriptionId)) {
    return jsonResponse({ received: true, ignored: true });
  }
  if (provider === "razorpay" && existing.plan === "founder" && existing.founderPaymentReversed && patch.status === "active") {
    await recordWebhookEvent(env, provider, eventId, eventType);
    return jsonResponse({ received: true, ignored: true, reversed: true });
  }

  // Allocate founder seat on first activation
  let founderSeatNumber: string | undefined;
  if (existing.plan === "founder" && patch.status === "active" && existing.status !== "active") {
    founderSeatNumber = String(await allocateFounderSeat(env, existing));
  }

  const updated = {
    ...existing,
    ...patch,
    workspaceId: existing.workspaceId,
    ...(founderSeatNumber ? { founderSeatNumber } : {}),
    updatedAt: new Date().toISOString()
  } as BillingRecord;
  await saveBilling(env, updated);
  if (updated.actionIntentId && updated.status === "active") {
    const actionIntent = await getBillingActionIntent(env, updated.actionIntentId);
    if (actionIntent) await updateBillingActionIntent(env, actionIntent, { status: "paid", paidAt: new Date().toISOString() }).catch(() => undefined);
    await fulfillProposalFollowUpIntent(env, updated.actionIntentId).catch((error) => console.error("[billing/action-intent] fulfillment failed:", error instanceof Error ? error.message : error));
  }
  if (provider === "razorpay" ? hasCapturedRazorpayPayment(body) : patch.status === "active") {
    await recordPayment(env, updated, eventId, body);
  }
  // Mark completion last so a transient mutation failure remains retryable.
  const recorded = await recordWebhookEvent(env, provider, eventId, eventType);
  return jsonResponse({ received: true, ...(!recorded ? { duplicate: true } : {}) });
}


export async function routeBillingRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/v1/billing/webhooks/razorpay" && request.method === "POST") return handleWebhook(request, env, "razorpay");
  if (url.pathname === "/v1/billing/webhooks/dodo" && request.method === "POST") return handleWebhook(request, env, "dodo");

  const token = bearerToken(request);
  if (!token) return errorResponse("missing_authorization", "Sign in to manage billing.", 401);
  let user;
  try { user = await verifyFirebaseToken(env, token); } catch { return errorResponse("invalid_authorization", "Your session is invalid.", 401); }
  const actionIntentResponse = await routeBillingActionIntent(request, env, user);
  if (actionIntentResponse) return actionIntentResponse;
  const workspaceId = user.username ?? user.uid;

  if (url.pathname === "/v1/billing/trial-verification/status" && request.method === "GET") {
    const verification = await readTrialVerification(env, workspaceId);
    return jsonResponse(verification ? {
      status: verification.status,
      refundStatus: verification.refundStatus ?? null,
      trialStarted: ["provisioned", "refund_pending", "refund_processed", "refund_failed"].includes(verification.status),
      providerOrderId: verification.providerOrderId
    } : { status: "not_started", refundStatus: null, trialStarted: false });
  }

  if (url.pathname === "/v1/billing/trial-verification/intent" && request.method === "POST") {
    const parsed = trialVerificationIntentSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Choose a valid trial product.", 400);
    const billing = await readBilling(env, workspaceId);
    if (!billing || billing.status !== ("exploring" as BillingStatus)) {
      return errorResponse("validation_error", "This workspace is not waiting for trial verification.", 409);
    }
    const existing = await readTrialVerification(env, workspaceId);
    if (existing && existing.product === parsed.data.product && ["created", "payment_pending", "payment_verified", "provisioned", "refund_pending", "refund_processed", "refund_failed"].includes(existing.status)) {
      return jsonResponse({ provider: "razorpay", intentId: workspaceId, checkout: { keyId: env.RAZORPAY_KEY_ID, orderId: existing.providerOrderId, amount: TRIAL_VERIFICATION_AMOUNT_MINOR, currency: TRIAL_VERIFICATION_CURRENCY, name: "Centralee" }, status: existing.status });
    }
    if (existing && existing.product !== parsed.data.product) return errorResponse("validation_error", "A trial verification is already in progress for this workspace.", 409);
    try {
      const order = await createTrialVerificationOrder(env, workspaceId, user.uid, parsed.data.product);
      const now = new Date().toISOString();
      const verification: TrialVerification = {
        workspaceId,
        userId: user.uid,
        product: parsed.data.product,
        trialPlan: parsed.data.product === "agency" ? "agency" : "pro",
        trialDays: parsed.data.product === "agency" ? 7 : 15,
        amountMinor: TRIAL_VERIFICATION_AMOUNT_MINOR,
        currency: TRIAL_VERIFICATION_CURRENCY,
        provider: "razorpay",
        providerOrderId: order.id!,
        status: "payment_pending",
        createdAt: now,
        updatedAt: now
      };
      await createTrialVerification(env, verification);
      return jsonResponse({ provider: "razorpay", intentId: workspaceId, checkout: { keyId: env.RAZORPAY_KEY_ID, orderId: order.id, amount: TRIAL_VERIFICATION_AMOUNT_MINOR, currency: TRIAL_VERIFICATION_CURRENCY, name: "Centralee" }, status: verification.status });
    } catch (error) {
      return errorResponse("provider_error", error instanceof Error ? error.message : "Could not start trial verification.", 502);
    }
  }

  if (url.pathname === "/v1/billing/trial-verification/verify" && request.method === "POST") {
    const parsed = trialVerificationSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Invalid trial verification response.", 400);
    const verification = await readTrialVerification(env, workspaceId);
    if (!verification || verification.userId !== user.uid || verification.providerOrderId !== parsed.data.razorpay_order_id) return errorResponse("validation_error", "This verification payment does not match the current workspace.", 400);
    if (["provisioned", "refund_pending", "refund_processed", "refund_failed"].includes(verification.status)) return jsonResponse({ verified: true, status: verification.status });
    if (!env.RAZORPAY_KEY_SECRET) return errorResponse("provider_error", "Razorpay is not configured.", 503);
    if (!await verifyRazorpayCheckoutSignature(env.RAZORPAY_KEY_SECRET, verification.providerOrderId, parsed.data.razorpay_payment_id, parsed.data.razorpay_signature, "order")) return errorResponse("invalid_authorization", "Invalid payment signature.", 401);
    try {
      const [payment, order] = await Promise.all([
        fetchRazorpayEntity(env, `payments/${encodeURIComponent(parsed.data.razorpay_payment_id)}`, "trial verification payment"),
        fetchRazorpayEntity(env, `orders/${encodeURIComponent(verification.providerOrderId)}`, "trial verification order")
      ]);
      const captured = payment.order_id === verification.providerOrderId && Number(payment.amount) === TRIAL_VERIFICATION_AMOUNT_MINOR && payment.currency === TRIAL_VERIFICATION_CURRENCY && (payment.captured === true || payment.captured === 1 || payment.status === "captured");
      if (!captured || order.status !== "paid" || Number(order.amount_paid) !== TRIAL_VERIFICATION_AMOUNT_MINOR) {
        return jsonResponse({ verified: false, status: "payment_pending", confirmation: "capture_pending" }, { status: 202 });
      }
      const verified = { ...verification, providerPaymentId: payment.id, status: "payment_verified" as const, verifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await saveTrialVerification(env, verified);
      const provisioned = await activateVerifiedTrial(env, verified, payment.id);
      const refunded = await refundTrialVerification(env, provisioned);
      return jsonResponse({ verified: true, status: refunded.status, refundStatus: refunded.refundStatus ?? "pending", trialDays: verification.trialDays });
    } catch (error) {
      return errorResponse("provider_error", error instanceof Error ? error.message : "Payment confirmation is pending.", 202);
    }
  }

  if (url.pathname === "/v1/billing/razorpay-live-smoke" && request.method === "POST") {
    return createRazorpayLiveSmokeSubscription(env, workspaceId, user.uid);
  }
  if (url.pathname === "/v1/billing/razorpay-live-smoke/verify" && request.method === "POST") {
    return verifyRazorpayLiveSmokeSubscription(request, env, workspaceId, user.uid);
  }
  if (url.pathname === "/v1/billing/razorpay-test-order" && request.method === "POST") return createRazorpayTestOrder(request, env);
  if (url.pathname === "/v1/billing/razorpay-test-order/verify" && request.method === "POST") return verifyRazorpayTestOrder(request, env);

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
    try {
      const status = await reconcileRazorpayCheckout(env, billing, parsed.data.razorpay_payment_id);
      if (status === "cancelled") return errorResponse("validation_error", "This Founder payment was refunded or reversed and cannot reactivate access.", 409);
      return jsonResponse({ verified: true, status });
    } catch (error) {
      console.error("[billing/verify-razorpay] provider reconciliation delayed:", error instanceof Error ? error.message : error);
      return jsonResponse({ verified: true, status: "pending", confirmation: "webhook_pending" }, { status: 202 });
    }
  }

  if (url.pathname === "/v1/billing/checkout" && request.method === "DELETE") {
    const billing = await readBilling(env, workspaceId);
    // Only allow abandon if there is a pending Razorpay checkout (not active/past_due)
    if (!billing || billing.status !== "pending" || billing.provider !== "razorpay" || !billing.providerSubscriptionId) {
      return jsonResponse({ abandoned: true, reason: "no_pending_checkout" });
    }
    // Verify with Razorpay that the payment was NOT captured before clearing
    try {
      if (billing.plan === "founder") {
        const order = await fetchRazorpayEntity(env, `orders/${encodeURIComponent(billing.providerSubscriptionId)}`, "order");
        if (order.status === "paid") {
          return errorResponse("validation_error", "Payment was received for this checkout. Refresh billing to confirm your plan.", 409);
        }
      } else {
        const subscription = await fetchRazorpayEntity(env, `subscriptions/${encodeURIComponent(billing.providerSubscriptionId)}`, "subscription");
        if (["authenticated", "active"].includes(subscription.status)) {
          // Payment went through — update billing and tell frontend to refresh
          const patch = razorpaySubscriptionPatch(env, subscription);
          await saveBilling(env, { ...billing, ...patch, workspaceId: billing.workspaceId, updatedAt: new Date().toISOString() } as BillingRecord);
          return errorResponse("validation_error", "Payment was received for this checkout. Refresh billing to confirm your plan.", 409);
        }
      }
    } catch {
      // Cannot reach Razorpay — do not clear; safer to keep the record
      return errorResponse("provider_error", "Could not verify checkout state with Razorpay. Try again shortly.", 502);
    }
    // Safe to clear — subscription/order is unpaid. Preserve an unexpired trial.
    if (billing.trialEndsAt && billing.trialPlan) await restoreTrialAfterAbandonedCheckout(env, billing);
    else await deleteBilling(env, workspaceId);
    return jsonResponse({ abandoned: true });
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
      try {
        const cancellation = razorpayCancelRequest(billing.providerSubscriptionId);
        providerResponse = await razorpayRequest(env, cancellation.path, cancellation.init);
      } catch {
        return errorResponse("provider_error", "Razorpay could not schedule cancellation.", 502);
      }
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
      if (billing.status !== "active") return errorResponse("validation_error", "Resolve the failed Razorpay payment before changing plans.", 409);
      if (billing.interval !== newInterval) return errorResponse("validation_error", "Razorpay billing-interval changes are not available yet. Choose a plan with your current interval.", 409);
      try {
        const planId = await validatedRazorpayPlan(env, newPlan as BillingRecord["plan"], newInterval as BillingRecord["interval"]);
        response = await razorpayRequest(env, `subscriptions/${encodeURIComponent(billing.providerSubscriptionId)}`, {
          method: "PATCH",
          body: JSON.stringify({ plan_id: planId, schedule_change_at: upgrade ? "now" : "cycle_end", customer_notify: true })
        });
      } catch (error) {
        return errorResponse("provider_error", error instanceof Error ? error.message : "Razorpay could not change this plan.", 502);
      }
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
    return jsonResponse({ remaining: FOUNDER_MARKETING_SEATS_LEFT, available: true });
  }

  if (url.pathname === "/v1/billing/checkout" && request.method === "POST") {
    if (!checkoutEnabled) return errorResponse("provider_error", "Checkout is not available yet.", 503);
    const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return errorResponse("validation_error", "Choose a valid plan, interval, and billing country.", 400);
    const detectedCountry = request.cf?.country;
    const billingCountry = typeof detectedCountry === "string" && detectedCountry.length === 2
      ? detectedCountry.toUpperCase()
      : parsed.data.billingCountry;
    if (parsed.data.plan === "founder" && billingCountry !== "IN" && !env.DODO_FOUNDER_PRODUCT_ID) {
      return errorResponse("provider_error", "International Founders Edition checkout is not configured.", 503);
    }
    const provider: BillingProvider = billingCountry === "IN" ? "razorpay" : "dodo";
    if (provider === "razorpay" && !razorpayCheckoutEnabled) {
      return errorResponse("provider_error", "India checkout is temporarily unavailable while we finish payment setup.", 503);
    }
    const existing = await readBilling(env, workspaceId);
    if (existing && ["active", "past_due"].includes(existing.status)) {
      return errorResponse("validation_error", "This workspace already has a subscription.", 409);
    }
    const interval = parsed.data.plan === "founder" ? "lifetime" : parsed.data.interval;
    if (existing?.status === "pending" && existing.provider === "razorpay" && existing.providerSubscriptionId) {
      if (provider !== "razorpay" || existing.plan !== parsed.data.plan || existing.interval !== interval) {
        return errorResponse("validation_error", `Finish the pending ${existing.plan} ${existing.interval} Razorpay checkout before choosing another plan.`, 409);
      }
      try {
        return jsonResponse(await resumeRazorpayCheckout(env, existing));
      } catch (error) {
        return errorResponse("validation_error", error instanceof Error ? error.message : "The pending Razorpay checkout could not be resumed.", 409);
      }
    }
    const record: BillingRecord = { workspaceId, userId: user.uid, provider, ...parsed.data, billingCountry, interval, status: "pending", cancelAtPeriodEnd: false, updatedAt: new Date().toISOString() };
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
    await saveBilling(env, { ...record, providerSubscriptionId }, ["providerCustomerId", "currentPeriodEnd", "founderSeatNumber", "founderPaymentReversed", "reversedPaymentId"]);
    return jsonResponse(checkout);
  }

  return errorResponse("not_found", "Billing route not found.", 404);
}

/** Public pricing data for the landing page. */
export async function routePublicBillingRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/v1/public/billing/founder-availability" && request.method === "GET") {
    return new Response(JSON.stringify({ remaining: FOUNDER_MARKETING_SEATS_LEFT, available: true }), {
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
