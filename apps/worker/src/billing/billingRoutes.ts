import { z } from "zod";
import { planEntitlements, type PlanId } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import { errorResponse, jsonResponse } from "../responses";
import { getWorkspaceBillingContext, toBillingContextResponse, getFounderSeatsRemaining } from "./entitlements";
import { getCommercialSettings } from "./commercialSettings";
import {
  cashfreeConfigured,
  cashfreeOrderStatus,
  cashfreeOrderWebhookStatus,
  cashfreePlanDefinition,
  cashfreePlanFromId,
  cashfreeStatus,
  createCashfreeCheckout,
  ensureCashfreePlan,
  fetchCashfreeOrder,
  fetchCashfreeSubscription,
  isValidIndianPhone,
  manageCashfreeSubscription,
  normalizeIndianPhone,
  verifyCashfreeWebhookSignature,
  type CashfreeInterval,
  type CashfreePlan
} from "./cashfree";

const checkoutSchema = z.object({
  billingCountry: z.string().trim().length(2).transform((value) => value.toUpperCase()),
  plan: z.enum(["basic", "operational", "pro", "founder"]),
  interval: z.enum(["monthly", "annual"]),
  customerPhone: z.string().trim().max(24).optional()
}).superRefine((value, context) => {
  if (value.billingCountry === "IN" && !isValidIndianPhone(value.customerPhone ?? "")) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["customerPhone"],
      message: "Enter a valid 10-digit Indian mobile number."
    });
  }
});

type BillingProvider = "cashfree" | "dodo";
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
  providerPlanId?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  founderSeatNumber?: string;
  providerEventTime?: string;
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

function effectiveStatus(record: Pick<BillingRecord, "status" | "cancelAtPeriodEnd" | "currentPeriodEnd">): BillingStatus {
  if (
    record.cancelAtPeriodEnd &&
    record.currentPeriodEnd &&
    Date.parse(record.currentPeriodEnd) <= Date.now() &&
    ["active", "past_due", "cancelled"].includes(record.status)
  ) return "expired";
  return record.status;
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
  const provider = stringField(fields, "provider");
  const plan = stringField(fields, "plan") as BillingRecord["plan"] | undefined;
  const interval = stringField(fields, "interval") as BillingRecord["interval"] | undefined;
  const status = stringField(fields, "status") as BillingStatus | undefined;
  if ((provider !== "cashfree" && provider !== "dodo") || !plan || !interval || !status) return null;
  const record: BillingRecord = {
    workspaceId,
    userId: stringField(fields, "userId") ?? "",
    provider,
    plan,
    interval,
    billingCountry: stringField(fields, "billingCountry") ?? "",
    status,
    providerSubscriptionId: stringField(fields, "providerSubscriptionId"),
    providerCustomerId: stringField(fields, "providerCustomerId"),
    providerPlanId: stringField(fields, "providerPlanId"),
    currentPeriodEnd: stringField(fields, "currentPeriodEnd"),
    cancelAtPeriodEnd: booleanField(fields, "cancelAtPeriodEnd"),
    founderSeatNumber: stringField(fields, "founderSeatNumber"),
    providerEventTime: stringField(fields, "providerEventTime"),
    updatedAt: stringField(fields, "updatedAt") ?? ""
  };
  return { ...record, status: effectiveStatus(record) };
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

function providerReferenceUrl(env: Env, provider: BillingProvider, providerId: string) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingProviderReferences/${safeId(`${provider}_${providerId}`)}`;
}

async function saveProviderReference(env: Env, provider: BillingProvider, providerId: string, workspaceId: string) {
  const fields = {
    provider: { stringValue: provider },
    providerId: { stringValue: providerId },
    workspaceId: { stringValue: workspaceId },
    updatedAt: { stringValue: new Date().toISOString() }
  };
  const response = await firestoreRequest(
    env,
    `${providerReferenceUrl(env, provider, providerId)}?updateMask.fieldPaths=${Object.keys(fields).join("&updateMask.fieldPaths=")}`,
    { method: "PATCH", body: JSON.stringify({ fields }) }
  );
  if (!response.ok) throw new Error(`Provider reference write failed with ${response.status}`);
}

async function workspaceForProviderReference(env: Env, provider: BillingProvider, providerId: string | undefined) {
  if (!providerId) return undefined;
  const response = await firestoreRequest(env, providerReferenceUrl(env, provider, providerId));
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`Provider reference read failed with ${response.status}`);
  const body = await response.json() as { fields?: Record<string, { stringValue?: string }> };
  return stringField(body.fields, "workspaceId");
}

function webhookEventUrl(env: Env, provider: BillingProvider, eventId: string) {
  const id = safeId(`${provider}_${eventId}`);
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingWebhookEvents/${id}`;
}

async function webhookEventRecorded(env: Env, provider: BillingProvider, eventId: string) {
  const response = await firestoreRequest(env, webhookEventUrl(env, provider, eventId));
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`Webhook event read failed with ${response.status}`);
  return true;
}

async function recordWebhookEvent(env: Env, provider: BillingProvider, eventId: string, eventType: string) {
  const eventUrl = webhookEventUrl(env, provider, eventId);
  const documentId = eventUrl.slice(eventUrl.lastIndexOf("/") + 1);
  const collection = eventUrl.slice(0, eventUrl.lastIndexOf("/"));
  const response = await firestoreRequest(env, `${collection}?documentId=${documentId}`, {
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
  const cashfreePayment = body?.data?.payment ?? body?.data;
  const payment = record.provider === "cashfree"
    ? cashfreePayment ?? {}
    : body?.data?.object ?? body?.data ?? {};
  const providerPaymentId = String(payment?.cf_payment_id ?? payment?.payment_id ?? payment?.id ?? eventId);
  const id = safeId(`${record.provider}_${providerPaymentId}`);
  const collection = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingTransactions`;
  const rawAmount = Number(payment?.payment_amount ?? payment?.amount ?? payment?.total_amount ?? 0);
  const amountMinor = record.provider === "cashfree" ? Math.round(rawAmount * 100) : Math.round(rawAmount);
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
      amountMinor: { integerValue: String(amountMinor) },
      currency: { stringValue: String(payment?.payment_currency ?? payment?.currency ?? (record.billingCountry === "IN" ? "INR" : "USD")) },
      paidAt: { timestampValue: new Date().toISOString() }
    } })
  });
  if (response.status !== 409 && !response.ok) throw new Error(`Payment ledger write failed with ${response.status}`);
}

async function existingFounderSeat(env: Env, workspaceId: string) {
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/founderSeats/${safeId(workspaceId)}`;
  const response = await firestoreRequest(env, url);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`Founder seat read failed with ${response.status}`);
  const body = await response.json() as { fields?: { seatNumber?: { integerValue?: string } } };
  const seat = Number(body.fields?.seatNumber?.integerValue ?? 0);
  return seat > 0 ? seat : undefined;
}

async function allocateFounderSeat(env: Env, record: BillingRecord) {
  const allocated = await existingFounderSeat(env, record.workspaceId);
  if (allocated) return allocated;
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
      throw new Error(`All ${seatLimit} Founder Edition seats have been claimed.`);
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
  const racedSeat = await existingFounderSeat(env, record.workspaceId);
  if (racedSeat) return racedSeat;
  throw new Error("Founder seat allocation was busy. The payment is safe and allocation will retry.");
}

function planKey(plan: string, interval: string) {
  return `${plan.toUpperCase()}_${interval.toUpperCase()}` as "BASIC_MONTHLY" | "BASIC_ANNUAL" | "OPERATIONAL_MONTHLY" | "OPERATIONAL_ANNUAL" | "PRO_MONTHLY" | "PRO_ANNUAL";
}

function configuredDodoProduct(env: Env, plan: string, interval: string) {
  const products = {
    BASIC_MONTHLY: env.DODO_BASIC_MONTHLY_PRODUCT_ID,
    BASIC_ANNUAL: env.DODO_BASIC_ANNUAL_PRODUCT_ID,
    OPERATIONAL_MONTHLY: env.DODO_OPERATIONAL_MONTHLY_PRODUCT_ID,
    OPERATIONAL_ANNUAL: env.DODO_OPERATIONAL_ANNUAL_PRODUCT_ID,
    PRO_MONTHLY: env.DODO_PRO_MONTHLY_PRODUCT_ID,
    PRO_ANNUAL: env.DODO_PRO_ANNUAL_PRODUCT_ID
  };
  const value = products[planKey(plan, interval)];
  if (!value) throw new Error(`Dodo Payments ${plan} ${interval} product is not configured.`);
  return value;
}

function planFromDodoProduct(env: Env, productId: string | undefined) {
  if (!productId) return undefined;
  const plans: Array<[BillingRecord["plan"], BillingRecord["interval"], string | undefined]> = [
    ["basic", "monthly", env.DODO_BASIC_MONTHLY_PRODUCT_ID], ["basic", "annual", env.DODO_BASIC_ANNUAL_PRODUCT_ID],
    ["operational", "monthly", env.DODO_OPERATIONAL_MONTHLY_PRODUCT_ID], ["operational", "annual", env.DODO_OPERATIONAL_ANNUAL_PRODUCT_ID],
    ["pro", "monthly", env.DODO_PRO_MONTHLY_PRODUCT_ID], ["pro", "annual", env.DODO_PRO_ANNUAL_PRODUCT_ID]
  ];
  const match = plans.find((entry) => entry[2] === productId);
  return match ? { plan: match[0], interval: match[1] } : undefined;
}

async function createDodoCheckout(env: Env, record: BillingRecord, email?: string) {
  if (!env.DODO_PAYMENTS_API_KEY) throw new Error("Dodo Payments is not configured.");
  const response = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/checkouts`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      product_cart: [{ product_id: record.plan === "founder" ? env.DODO_FOUNDER_PRODUCT_ID : configuredDodoProduct(env, record.plan, record.interval), quantity: 1 }],
      ...(email ? { customer: { email } } : {}),
      return_url: `${env.PUBLIC_APP_URL}/settings/account?billing=success&provider=dodo`,
      cancel_url: `${env.PUBLIC_APP_URL}/settings/account?billing=cancelled&provider=dodo`,
      metadata: { workspace_id: record.workspaceId, user_id: record.userId, plan: record.plan, interval: record.interval }
    })
  });
  const body = await response.json() as { checkout_url?: string; message?: string };
  if (!response.ok || !body.checkout_url) throw new Error(body.message ?? "Dodo Payments could not create checkout.");
  return { provider: "dodo" as const, checkoutUrl: body.checkout_url };
}

async function hmac(secret: Uint8Array, value: string) {
  const key = await crypto.subtle.importKey("raw", secret.buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
  return btoa(String.fromCharCode(...bytes));
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function verifyCashfreeWebhook(request: Request, env: Env, rawBody: string) {
  if (!env.CASHFREE_CLIENT_SECRET) return false;
  return verifyCashfreeWebhookSignature(
    env.CASHFREE_CLIENT_SECRET,
    request.headers.get("x-webhook-timestamp") ?? "",
    rawBody,
    request.headers.get("x-webhook-signature") ?? ""
  );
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
  const expected = await hmac(secret, `${id}.${timestamp}.${rawBody}`);
  return (request.headers.get("webhook-signature") ?? "")
    .split(" ")
    .some((signature) => timingSafeEqual(signature.replace(/^v1,/, ""), expected));
}

type WebhookPatch = Partial<BillingRecord> & { workspaceId?: string; providerReferenceId?: string };

function cashfreeWebhookRecord(body: any): WebhookPatch {
  const event = String(body?.type ?? "");
  const data = body?.data ?? {};
  const subscription = data?.subscription_details ?? data?.subscription_status_webhook?.subscription_details;
  const order = data?.order;
  const tags = subscription?.subscription_tags ?? data?.subscription_tags ?? order?.order_tags ?? {};
  const providerReferenceId = subscription?.subscription_id ?? data?.subscription_id ?? order?.order_id;

  if (order) {
    const orderStatus = cashfreeOrderWebhookStatus(event, data?.payment?.payment_status);
    return {
      workspaceId: tags?.workspace_id,
      providerReferenceId,
      providerSubscriptionId: order?.order_id,
      ...(orderStatus ? { status: orderStatus } : {})
    };
  }

  let statusValue = subscription?.subscription_status;
  if (event === "SUBSCRIPTION_AUTH_STATUS") {
    statusValue = data?.authorization_details?.authorization_status === "ACTIVE" ? "ACTIVE" : "INITIALIZED";
  }
  if (event === "SUBSCRIPTION_PAYMENT_SUCCESS") statusValue = "ACTIVE";
  if (event === "SUBSCRIPTION_PAYMENT_FAILED") statusValue = "ON_HOLD";
  const changedPlan = cashfreePlanFromId(data?.plan_details?.plan_id);
  return {
    workspaceId: tags?.workspace_id,
    providerReferenceId,
    providerSubscriptionId: providerReferenceId,
    providerCustomerId: subscription?.cf_subscription_id ?? data?.cf_subscription_id,
    providerPlanId: data?.plan_details?.plan_id,
    ...(statusValue ? { status: cashfreeStatus(statusValue) } : {}),
    currentPeriodEnd: subscription?.next_schedule_date ?? data?.next_schedule_date,
    ...changedPlan
  };
}

function dodoWebhookRecord(env: Env, body: any): WebhookPatch {
  const object = body?.data?.object ?? body?.data ?? {};
  const event = String(body?.type ?? "");
  const status: BillingStatus = event.includes("cancel") ? "cancelled" : event.includes("expired") ? "expired" : event.includes("hold") || event.includes("failed") ? "past_due" : event.includes("active") || event.includes("renewed") || event.includes("success") || event.includes("succeeded") ? "active" : "pending";
  const changedPlan = planFromDodoProduct(env, object?.product_id ?? object?.product?.product_id);
  return {
    workspaceId: object?.metadata?.workspace_id,
    providerReferenceId: object?.subscription_id ?? object?.id,
    providerSubscriptionId: object?.subscription_id ?? object?.id,
    providerCustomerId: object?.customer?.customer_id ?? object?.customer_id,
    status,
    currentPeriodEnd: object?.next_billing_date ?? object?.current_period_end,
    ...changedPlan
  };
}

function isPaymentSuccess(provider: BillingProvider, eventType: string, body: any) {
  if (provider === "cashfree") {
    if (eventType === "PAYMENT_SUCCESS_WEBHOOK") return body?.data?.payment?.payment_status === "SUCCESS";
    return eventType === "SUBSCRIPTION_PAYMENT_SUCCESS" && body?.data?.payment_status === "SUCCESS" && body?.data?.payment_type === "CHARGE";
  }
  return /success|succeeded|renewed/i.test(eventType);
}

async function handleWebhook(request: Request, env: Env, provider: BillingProvider) {
  const rawBody = await request.text();
  const verified = provider === "cashfree"
    ? await verifyCashfreeWebhook(request, env, rawBody)
    : await verifyDodoWebhook(request, env, rawBody);
  if (!verified) return errorResponse("invalid_authorization", "Invalid webhook signature.", 401);
  let body: any;
  try { body = JSON.parse(rawBody); } catch { return errorResponse("validation_error", "Invalid webhook payload.", 400); }
  const eventType = String(body?.type ?? body?.event ?? "unknown");
  const patch = provider === "cashfree" ? cashfreeWebhookRecord(body) : dodoWebhookRecord(env, body);
  patch.workspaceId ??= await workspaceForProviderReference(env, provider, patch.providerReferenceId);
  if (!patch.workspaceId) {
    console.error(`[billing/webhook] ${provider} reference is not registered yet`, patch.providerReferenceId);
    return errorResponse("provider_error", "Billing reference is not ready. Retry the webhook.", 503);
  }

  const eventId = request.headers.get("x-idempotency-key")
    ?? request.headers.get("webhook-id")
    ?? `${eventType}_${body?.data?.cf_payment_id ?? body?.event_time ?? rawBody.length}`;
  if (await webhookEventRecorded(env, provider, eventId)) {
    return jsonResponse({ received: true, duplicate: true });
  }

  const existing = await readBilling(env, patch.workspaceId);
  if (!existing) return errorResponse("provider_error", "Billing record is not ready. Retry the webhook.", 503);
  if (existing.provider !== provider) {
    await recordWebhookEvent(env, provider, eventId, eventType);
    return jsonResponse({ received: true, ignored: true });
  }
  const providerEventTime = typeof body?.event_time === "string" && Number.isFinite(Date.parse(body.event_time))
    ? body.event_time
    : undefined;
  if (
    providerEventTime &&
    existing.providerEventTime &&
    Date.parse(providerEventTime) < Date.parse(existing.providerEventTime)
  ) {
    await recordWebhookEvent(env, provider, eventId, eventType);
    return jsonResponse({ received: true, ignored: true, reason: "out_of_order" });
  }
  if (
    provider === "cashfree" &&
    patch.status === "cancelled" &&
    existing.cancelAtPeriodEnd &&
    existing.currentPeriodEnd &&
    Date.parse(existing.currentPeriodEnd) > Date.now()
  ) patch.status = "active";

  let founderSeatNumber = existing.founderSeatNumber;
  if (existing.plan === "founder" && patch.status === "active" && existing.status !== "active") {
    founderSeatNumber = String(await allocateFounderSeat(env, existing));
  }

  const { providerReferenceId: _, ...billingPatch } = patch;
  const updated: BillingRecord = {
    ...existing,
    ...billingPatch,
    workspaceId: existing.workspaceId,
    ...(founderSeatNumber ? { founderSeatNumber } : {}),
    ...(providerEventTime ? { providerEventTime } : {}),
    updatedAt: new Date().toISOString()
  };
  await saveBilling(env, updated);
  if (isPaymentSuccess(provider, eventType, body)) await recordPayment(env, updated, eventId, body);
  await recordWebhookEvent(env, provider, eventId, eventType);
  return jsonResponse({ received: true });
}

async function providerErrorMessage(response: Response, fallback: string) {
  const body = await response.json().catch(() => null) as { message?: string; error?: { description?: string } } | null;
  return body?.message ?? body?.error?.description ?? fallback;
}

export async function routeBillingRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/v1/billing/webhooks/cashfree" && request.method === "POST") return handleWebhook(request, env, "cashfree");
  if (url.pathname === "/v1/billing/webhooks/dodo" && request.method === "POST") return handleWebhook(request, env, "dodo");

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
    const googleToken = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingTransactions?pageSize=50`,
      { headers: { authorization: `Bearer ${googleToken}` } }
    );
    if (!response.ok) return jsonResponse([]);
    const body = await response.json() as { documents?: Array<{ fields?: Record<string, { stringValue?: string; integerValue?: string }> }> };
    const transactions = (body.documents ?? [])
      .filter((document) => document.fields?.workspaceId?.stringValue === workspaceId)
      .map((document) => ({
        plan: document.fields?.plan?.stringValue,
        interval: document.fields?.interval?.stringValue,
        provider: document.fields?.provider?.stringValue,
        status: document.fields?.status?.stringValue,
        amountMinor: Number(document.fields?.amountMinor?.integerValue ?? 0),
        currency: document.fields?.currency?.stringValue,
        paidAt: document.fields?.paidAt?.stringValue
      }));
    return jsonResponse(transactions);
  }

  if (url.pathname === "/v1/billing/verify-cashfree" && request.method === "POST") {
    if (!cashfreeConfigured(env)) return errorResponse("provider_error", "Cashfree Payments is not configured.", 503);
    const billing = await readBilling(env, workspaceId);
    if (!billing || billing.provider !== "cashfree" || !billing.providerSubscriptionId) {
      return errorResponse("validation_error", "No Cashfree checkout is waiting for verification.", 400);
    }
    try {
      if (billing.interval === "lifetime") {
        const order = await fetchCashfreeOrder(env, billing.providerSubscriptionId);
        if (order?.order_id !== billing.providerSubscriptionId) {
          return errorResponse("invalid_authorization", "Cashfree returned a different order.", 401);
        }
        const status = cashfreeOrderStatus(order?.order_status);
        if (status === "active") {
          const founderSeatNumber = String(await allocateFounderSeat(env, billing));
          await saveBilling(env, { ...billing, status: "active", founderSeatNumber, updatedAt: new Date().toISOString() });
        }
        return jsonResponse({ verified: status === "active", status });
      }

      const subscription = await fetchCashfreeSubscription(env, billing.providerSubscriptionId);
      if (subscription?.subscription_id !== billing.providerSubscriptionId) {
        return errorResponse("invalid_authorization", "Cashfree returned a different subscription.", 401);
      }
      const status = cashfreeStatus(subscription?.subscription_status);
      const changedPlan = cashfreePlanFromId(subscription?.plan_details?.plan_id);
      await saveBilling(env, {
        ...billing,
        status,
        providerCustomerId: subscription?.cf_subscription_id ?? billing.providerCustomerId,
        providerPlanId: subscription?.plan_details?.plan_id ?? billing.providerPlanId,
        currentPeriodEnd: subscription?.next_schedule_date ?? billing.currentPeriodEnd,
        ...changedPlan,
        updatedAt: new Date().toISOString()
      });
      return jsonResponse({ verified: status === "active", status });
    } catch (error) {
      console.error("[billing/verify-cashfree]", error instanceof Error ? error.message : error);
      return errorResponse("provider_error", "Cashfree could not confirm this checkout yet. Refresh in a moment.", 502);
    }
  }

  if (url.pathname === "/v1/billing/cancel" && request.method === "POST") {
    const billing = await readBilling(env, workspaceId);
    if (!billing || !["active", "past_due"].includes(billing.status)) {
      return errorResponse("validation_error", "No active subscription to cancel.", 400);
    }
    if (billing.plan === "founder") return errorResponse("validation_error", "Founder Edition is lifetime and cannot be cancelled.", 400);
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    let periodEnd = billing.currentPeriodEnd;
    try {
      if (billing.provider === "cashfree") {
        if (!cashfreeConfigured(env)) return errorResponse("provider_error", "Cashfree Payments is not configured.", 503);
        const subscription = await fetchCashfreeSubscription(env, billing.providerSubscriptionId);
        periodEnd = subscription?.next_schedule_date ?? periodEnd ?? new Date().toISOString();
        await manageCashfreeSubscription(env, billing.providerSubscriptionId, "CANCEL");
      } else {
        if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
        const providerResponse = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}`, {
          method: "PATCH",
          headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ cancel_at_next_billing_date: true })
        });
        if (!providerResponse.ok) throw new Error(await providerErrorMessage(providerResponse, "The provider could not schedule cancellation."));
      }
    } catch (error) {
      return errorResponse("provider_error", error instanceof Error ? error.message : "The payment provider could not schedule cancellation.", 502);
    }
    await saveBilling(env, { ...billing, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: true, updatedAt: new Date().toISOString() });
    return jsonResponse({ scheduled: true, currentPeriodEnd: periodEnd });
  }

  if (url.pathname === "/v1/billing/resume" && request.method === "POST") {
    const billing = await readBilling(env, workspaceId);
    if (!billing || !billing.cancelAtPeriodEnd) {
      return errorResponse("validation_error", "No pending cancellation to resume.", 400);
    }
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    try {
      if (billing.provider === "cashfree") {
        if (!cashfreeConfigured(env)) return errorResponse("provider_error", "Cashfree Payments is not configured.", 503);
        await manageCashfreeSubscription(env, billing.providerSubscriptionId, "ACTIVATE");
      } else {
        if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
        const providerResponse = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}`, {
          method: "PATCH",
          headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ cancel_at_next_billing_date: false })
        });
        if (!providerResponse.ok) throw new Error(await providerErrorMessage(providerResponse, "The provider could not resume this subscription."));
      }
    } catch (error) {
      return errorResponse("provider_error", error instanceof Error ? error.message : "The payment provider could not resume this subscription.", 502);
    }
    await saveBilling(env, { ...billing, status: "active", cancelAtPeriodEnd: false, updatedAt: new Date().toISOString() });
    return jsonResponse({ resumed: true });
  }

  if (url.pathname === "/v1/billing/change-plan" && request.method === "POST") {
    const body = await request.json().catch(() => null) as { plan?: string; interval?: string } | null;
    const newPlan = body?.plan;
    const newInterval = body?.interval ?? "monthly";
    if (!newPlan || !["basic", "operational", "pro"].includes(newPlan)) {
      return errorResponse("validation_error", "Choose basic, operational, or pro.", 400);
    }
    if (!["monthly", "annual"].includes(newInterval)) return errorResponse("validation_error", "Choose monthly or annual billing.", 400);
    const billing = await readBilling(env, workspaceId);
    if (!billing || !["active", "past_due"].includes(billing.status)) {
      return errorResponse("validation_error", "No active subscription to change.", 400);
    }
    if (billing.plan === "founder") return errorResponse("validation_error", "Founder Edition cannot be changed.", 400);
    if (!billing.providerSubscriptionId) return errorResponse("provider_error", "The provider subscription is missing.", 502);
    if (billing.plan === newPlan && billing.interval === newInterval) return errorResponse("validation_error", "That is already your current plan.", 400);
    const rank = { basic: 1, operational: 2, pro: 3 } as const;
    const upgrade = rank[newPlan as keyof typeof rank] > rank[billing.plan as keyof typeof rank] || (billing.interval === "monthly" && newInterval === "annual");
    try {
      if (billing.provider === "cashfree") {
        if (!cashfreeConfigured(env)) return errorResponse("provider_error", "Cashfree Payments is not configured.", 503);
        const settings = await getCommercialSettings(env);
        const definition = cashfreePlanDefinition(settings, newPlan as CashfreePlan, newInterval as CashfreeInterval);
        await ensureCashfreePlan(env, definition);
        await manageCashfreeSubscription(env, billing.providerSubscriptionId, "CHANGE_PLAN", definition.id);
        await saveBilling(env, {
          ...billing,
          plan: newPlan as BillingRecord["plan"],
          interval: newInterval as BillingRecord["interval"],
          providerPlanId: definition.id,
          status: "active",
          updatedAt: new Date().toISOString()
        });
        return jsonResponse({ changed: true, scheduled: false, plan: newPlan, interval: newInterval });
      }

      if (!env.DODO_PAYMENTS_API_KEY) return errorResponse("provider_error", "Dodo Payments is not configured.", 503);
      const providerResponse = await fetch(`${env.DODO_API_BASE_URL ?? "https://test.dodopayments.com"}/subscriptions/${billing.providerSubscriptionId}/change-plan`, {
        method: "POST",
        headers: { authorization: `Bearer ${env.DODO_PAYMENTS_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          product_id: configuredDodoProduct(env, newPlan, newInterval),
          quantity: 1,
          proration_billing_mode: upgrade ? "prorated_immediately" : "prorated_next_billing",
          metadata: { workspace_id: workspaceId, plan: newPlan, interval: newInterval }
        })
      });
      if (!providerResponse.ok) throw new Error(await providerErrorMessage(providerResponse, "The payment provider could not change this plan."));
      return jsonResponse({ changed: true, scheduled: !upgrade, plan: newPlan, interval: newInterval });
    } catch (error) {
      return errorResponse("provider_error", error instanceof Error ? error.message : "The payment provider could not change this plan.", 502);
    }
  }

  if (url.pathname === "/v1/billing/founder-availability" && request.method === "GET") {
    const [remaining, settings] = await Promise.all([getFounderSeatsRemaining(env), getCommercialSettings(env)]);
    return jsonResponse({ remaining, total: settings.founderSeatLimit });
  }

  if (url.pathname === "/v1/billing/checkout" && request.method === "POST") {
    const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const phoneIssue = parsed.error.issues.find((issue) => issue.path[0] === "customerPhone");
      return errorResponse("validation_error", phoneIssue?.message ?? "Choose a valid plan, interval, and billing country.", 400);
    }
    if (parsed.data.plan === "founder" && parsed.data.billingCountry !== "IN" && !env.DODO_FOUNDER_PRODUCT_ID) {
      return errorResponse("provider_error", "International Founder Edition checkout is not configured.", 503);
    }
    if (parsed.data.plan === "founder" && await getFounderSeatsRemaining(env) === 0) {
      const settings = await getCommercialSettings(env);
      return errorResponse("validation_error", `All ${settings.founderSeatLimit} Founder Edition seats have been claimed.`, 409);
    }
    const provider: BillingProvider = parsed.data.billingCountry === "IN" ? "cashfree" : "dodo";
    if (provider === "cashfree" && !cashfreeConfigured(env)) {
      return errorResponse("provider_error", "India checkout is waiting for Cashfree production credentials.", 503);
    }
    const existing = await readBilling(env, workspaceId);
    if (existing && ["active", "past_due"].includes(existing.status)) {
      return errorResponse("validation_error", "This workspace already has a subscription.", 409);
    }
    const interval = parsed.data.plan === "founder" ? "lifetime" : parsed.data.interval;
    const record: BillingRecord = {
      workspaceId,
      userId: user.uid,
      provider,
      plan: parsed.data.plan,
      interval,
      billingCountry: parsed.data.billingCountry,
      status: "pending",
      cancelAtPeriodEnd: false,
      updatedAt: new Date().toISOString()
    };
    try {
      if (provider === "cashfree") {
        if (!user.email) return errorResponse("validation_error", "Add a verified email before checkout.", 400);
        const checkout = await createCashfreeCheckout(env, await getCommercialSettings(env), {
          workspaceId,
          userId: user.uid,
          plan: record.plan,
          interval: record.interval,
          customer: {
            name: user.name ?? user.email.split("@")[0] ?? "Centralee customer",
            email: user.email,
            phone: normalizeIndianPhone(parsed.data.customerPhone ?? "")
          }
        });
        await saveBilling(env, {
          ...record,
          providerSubscriptionId: checkout.providerId,
          ...(checkout.planId ? { providerPlanId: checkout.planId } : {})
        });
        await saveProviderReference(env, "cashfree", checkout.providerId, workspaceId);
        return jsonResponse(checkout);
      }

      const checkout = await createDodoCheckout(env, record, user.email);
      await saveBilling(env, record);
      return jsonResponse(checkout);
    } catch (error) {
      console.error("[billing/checkout] provider error:", error instanceof Error ? error.message : error);
      return errorResponse("provider_error", error instanceof Error ? error.message : "The payment provider could not start checkout. Try again.", 502);
    }
  }

  return errorResponse("not_found", "Billing route not found.", 404);
}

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
