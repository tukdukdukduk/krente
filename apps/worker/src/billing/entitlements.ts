import { planEntitlements, type PlanId, type PlanEntitlements, type BillingContextResponse } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { entitlementErrorResponse, errorResponse, quotaErrorResponse } from "../responses";
import { getAgencyConfig } from "../agency/agencyStore";

const safeId = (v: string) => v.replace(/[^a-zA-Z0-9_-]/g, "_");
const root = (env: Env) =>
  `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)`;
const docs = (env: Env) => `${root(env)}/documents`;

async function fsGet(env: Env, path: string) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const r = await fetch(`${docs(env)}/${path}`, { headers: { authorization: `Bearer ${token}` } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Firestore get ${path} failed with ${r.status}`);
  return r.json() as Promise<{ fields?: Record<string, any> }>;
}

async function fsPatch(env: Env, path: string, fields: Record<string, any>, mask?: string[]) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const maskParam = (mask ?? Object.keys(fields)).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await fetch(`${docs(env)}/${path}?${maskParam}`, {
    method: "PATCH",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ fields })
  });
  if (!r.ok) throw new Error(`Firestore patch ${path} failed with ${r.status}`);
}

function str(fields: Record<string, any> | undefined, k: string): string | undefined {
  return fields?.[k]?.stringValue;
}
function int(fields: Record<string, any> | undefined, k: string): number {
  const v = fields?.[k];
  if (!v) return 0;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  return 0;
}
function bool(fields: Record<string, any> | undefined, k: string): boolean {
  return fields?.[k]?.booleanValue === true || fields?.[k]?.stringValue === "true";
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function nextMonthStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

function upgradePath(feature: string) {
  return `/settings/account?section=billing&feature=${feature}`;
}

// ── resolve plan from billing record ─────────────────────────────────────────

export type BillingStatus = "exploring" | "pending" | "trialing" | "active" | "past_due" | "cancelled" | "expired";

export function billingStatusAtPeriodEnd(status: BillingStatus, plan: PlanId, currentPeriodEnd?: string | null): BillingStatus {
  if (
    plan !== "founder" &&
    (status === "trialing" || status === "active" || status === "past_due") &&
    currentPeriodEnd &&
    Date.parse(currentPeriodEnd) <= Date.now()
  ) return "expired";
  return status;
}

export interface WorkspaceBillingContext {
  workspaceId: string;
  plan: PlanId;
  status: BillingStatus;
  provider: string | null;
  interval: string | null;
  billingCountry: string | null;
  entitlements: PlanEntitlements;
  // usage this month
  usedEmails: number;
  usedDocuments: number;
  activeClients: number;
  // founderSeatNumber if applicable
  founderSeatNumber: number | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  pastDue: boolean;
  hasAccess: boolean;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
}

const paidPlans = new Set<PlanId>(["basic", "operational", "pro", "founder", "agency"]);
const fallbackPlan: PlanId = "pro";

function validPlan(value: string | undefined): value is PlanId {
  return Boolean(value && paidPlans.has(value as PlanId));
}

function trialDaysRemaining(trialEndsAt: string | null, now = Date.now()) {
  if (!trialEndsAt) return null;
  return Math.max(0, Math.ceil((Date.parse(trialEndsAt) - now) / 86_400_000));
}

export async function getWorkspaceBillingContext(env: Env, workspaceId: string): Promise<WorkspaceBillingContext> {
  // read billing record
  const billingDoc = await fsGet(env, `billingSubscriptions/${safeId(workspaceId)}`);
  const bf = billingDoc?.fields;
  const storedStatus = (str(bf, "status") ?? "expired") as BillingStatus | "free";
  const provider = str(bf, "provider") ?? null;
  const rawPlan = str(bf, "plan");
  const currentPeriodEnd = str(bf, "currentPeriodEnd") ?? null;
  const trialStartedAt = str(bf, "trialStartedAt") ?? null;
  const trialEndsAt = str(bf, "trialEndsAt") ?? null;
  const trialPlan = validPlan(str(bf, "trialPlan")) ? str(bf, "trialPlan") as PlanId : null;
  const agency = await getAgencyConfig(env, workspaceId);
  const plan = agency ? "agency" : validPlan(rawPlan) ? rawPlan : fallbackPlan;
  let status = billingStatusAtPeriodEnd(storedStatus === "free" ? "expired" : storedStatus, plan, currentPeriodEnd);
  const paidAccess = plan === "founder"
    ? status === "active"
    : ["active", "past_due"].includes(status) && (!currentPeriodEnd || Date.parse(currentPeriodEnd) > Date.now());
  if (!paidAccess && trialEndsAt && Date.parse(trialEndsAt) > Date.now() && trialPlan) {
    status = "trialing";
  } else if (!paidAccess && status === "pending") {
    status = "expired";
  }
  const hasAccess = paidAccess || status === "trialing";
  const interval = str(bf, "interval") ?? null;
  const billingCountry = str(bf, "billingCountry") ?? null;
  const cancelAtPeriodEnd = bool(bf, "cancelAtPeriodEnd");
  const pastDue = status === "past_due";

  // read this-month usage
  const month = currentMonth();
  const usageId = safeId(`${workspaceId}_${month}`);
  const usageDoc = await fsGet(env, `billingUsage/${usageId}`);
  const uf = usageDoc?.fields;
  const usedEmails = int(uf, "clientEmails");
  const usedDocuments = int(uf, "documents");
  const activeClients = int(uf, "activeClients");

  // founder seat
  let founderSeatNumber: number | null = null;
  if (plan === "founder") {
    const seatDoc = await fsGet(env, `founderSeats/${safeId(workspaceId)}`);
    const sf = seatDoc?.fields;
    const sn = sf ? int(sf, "seatNumber") : 0;
    founderSeatNumber = sn > 0 ? sn : null;
  }

  return {
    workspaceId, plan, status, provider, interval, billingCountry,
    entitlements: planEntitlements[status === "trialing" && trialPlan ? trialPlan : plan],
    usedEmails, usedDocuments, activeClients,
    founderSeatNumber, currentPeriodEnd: status === "trialing" ? trialEndsAt : currentPeriodEnd,
    cancelAtPeriodEnd, pastDue, hasAccess, trialStartedAt, trialEndsAt,
    trialDaysRemaining: trialDaysRemaining(trialEndsAt)
  };
}

export function toBillingContextResponse(ctx: WorkspaceBillingContext): BillingContextResponse {
  const e = ctx.entitlements;
  const emailLimit = e.monthlyClientEmails === 0 ? 0 : e.monthlyClientEmails;
  const docLimit = e.monthlyDocuments;
  const clientLimit = e.activeClients;
  return {
    workspaceId: ctx.workspaceId,
    plan: ctx.plan,
    status: ctx.status,
    provider: ctx.provider as any,
    interval: ctx.interval as any,
    billingCountry: ctx.billingCountry,
    entitlements: e,
    usage: { clientEmails: ctx.usedEmails, documents: ctx.usedDocuments, activeClients: ctx.activeClients },
    limits: { monthlyClientEmails: emailLimit === 0 ? 0 : emailLimit, monthlyDocuments: docLimit, activeClients: clientLimit },
    remaining: {
      monthlyClientEmails: emailLimit === 0 ? 0 : Math.max(0, emailLimit - ctx.usedEmails),
      monthlyDocuments: docLimit === null ? null : Math.max(0, docLimit - ctx.usedDocuments),
      activeClients: clientLimit === null ? null : Math.max(0, clientLimit - ctx.activeClients)
    },
    founderSeatNumber: ctx.founderSeatNumber,
    canManageBilling: true,
    currentPeriodEnd: ctx.currentPeriodEnd,
    cancelAtPeriodEnd: ctx.cancelAtPeriodEnd,
    pastDue: ctx.pastDue
    ,hasAccess: ctx.hasAccess
    ,trialStartedAt: ctx.trialStartedAt
    ,trialEndsAt: ctx.trialEndsAt
    ,trialDaysRemaining: ctx.trialDaysRemaining
  };
}

// ── enforcement helpers ───────────────────────────────────────────────────────

export function checkBillingAccess(ctx: WorkspaceBillingContext): Response | undefined {
  if (ctx.hasAccess) return undefined;
  const exploring = ctx.status === "exploring";
  return errorResponse("forbidden", exploring ? "Start your trial to continue with real workspace data." : "Your trial or subscription has ended. Choose a plan to continue.", 402, {
    reason: exploring ? "trial_not_started" : "trial_expired",
    trialPlan: ctx.plan === "agency" ? "agency" : "pro",
    trialDays: ctx.plan === "agency" ? 7 : 15,
    verificationAmountMinor: 200,
    currency: "INR",
    upgradePath: "/pricing"
  });
}

/** Returns an error Response if the workspace does not have a boolean entitlement, or undefined if allowed. */
export function checkEntitlement(
  ctx: WorkspaceBillingContext,
  feature: keyof PlanEntitlements,
  featureLabel: string
): Response | undefined {
  if (ctx.entitlements[feature]) return undefined;
  const required = (Object.keys(planEntitlements) as PlanId[]).filter(
    (p) => planEntitlements[p][feature]
  );
  return entitlementErrorResponse(feature, featureLabel, ctx.plan, required, upgradePath(feature));
}

/** Returns an error Response if the workspace has exhausted a quota, or undefined if allowed. */
export function checkEmailQuota(ctx: WorkspaceBillingContext): Response | undefined {
  const limit = ctx.entitlements.monthlyClientEmails;
  if (limit === 0) {
    return entitlementErrorResponse(
      "monthlyClientEmails",
      "Client email delivery",
      ctx.plan,
      (Object.keys(planEntitlements) as PlanId[]).filter((p) => planEntitlements[p].monthlyClientEmails > 0),
      upgradePath("monthlyClientEmails")
    );
  }
  if (ctx.usedEmails >= limit) {
    return quotaErrorResponse("clientEmails", "client emails", ctx.plan, ctx.usedEmails, limit, nextMonthStart(), upgradePath("monthlyClientEmails"));
  }
  return undefined;
}

export function checkDocumentQuota(ctx: WorkspaceBillingContext, additionalDocuments = 1): Response | undefined {
  const limit = ctx.entitlements.monthlyDocuments;
  if (limit === null) return undefined;
  if (ctx.usedDocuments + additionalDocuments > limit) {
    return quotaErrorResponse("documents", "monthly documents", ctx.plan, ctx.usedDocuments, limit, nextMonthStart(), upgradePath("monthlyDocuments"));
  }
  return undefined;
}

export function checkActiveClientQuota(ctx: WorkspaceBillingContext): Response | undefined {
  const limit = ctx.entitlements.activeClients;
  if (limit === null) return undefined;
  if (ctx.activeClients >= limit) {
    return quotaErrorResponse("activeClients", "active clients", ctx.plan, ctx.activeClients, limit, null, upgradePath("activeClients"));
  }
  return undefined;
}

// ── usage mutations ───────────────────────────────────────────────────────────

/** Atomically increment a usage counter with 3-retry optimistic locking. Returns new count. */
async function incrementUsage(env: Env, workspaceId: string, field: string, by = 1): Promise<number> {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const month = currentMonth();
  const id = safeId(`${workspaceId}_${month}`);
  const docName = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/billingUsage/${id}`;

  for (let i = 0; i < 3; i++) {
    const tRes = await fetch(`${root(env)}/documents:beginTransaction`, {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}"
    });
    if (!tRes.ok) throw new Error("Could not begin usage transaction.");
    const { transaction } = await tRes.json() as { transaction: string };

    const uRes = await fetch(`${docs(env)}/billingUsage/${id}?transaction=${encodeURIComponent(transaction)}`, {
      headers: { authorization: `Bearer ${token}` }
    });
    const uDoc = uRes.ok ? await uRes.json() as { fields?: Record<string, any> } : null;
    const current = int(uDoc?.fields, field);
    const next = current + by;

    const cRes = await fetch(`${root(env)}/documents:commit`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        transaction,
        writes: [{
          update: {
            name: docName,
            fields: {
              workspaceId: { stringValue: workspaceId },
              month: { stringValue: month },
              [field]: { integerValue: String(next) },
              updatedAt: { timestampValue: new Date().toISOString() }
            }
          },
          updateMask: { fieldPaths: ["workspaceId", "month", field, "updatedAt"] }
        }]
      })
    });
    if (cRes.ok) return next;
    if (cRes.status !== 409) throw new Error(`Usage increment failed with ${cRes.status}`);
  }
  throw new Error("Usage counter was busy. Please retry.");
}

/** Consume one client email. Throws if quota exceeded (should be checked first). */
export async function consumeEmail(env: Env, workspaceId: string): Promise<void> {
  await incrementUsage(env, workspaceId, "clientEmails");
}

/** Consume N documents (default 1). */
export async function consumeDocument(env: Env, workspaceId: string, count = 1): Promise<void> {
  await incrementUsage(env, workspaceId, "documents", count);
}

/** Increment active client count (on activate/create). */
export async function incrementActiveClients(env: Env, workspaceId: string): Promise<void> {
  await incrementUsage(env, workspaceId, "activeClients");
}

/** Decrement active client count (on archive). Never goes below 0. */
export async function decrementActiveClients(env: Env, workspaceId: string): Promise<void> {
  const month = currentMonth();
  const id = safeId(`${workspaceId}_${month}`);
  const usageDoc = await fsGet(env, `billingUsage/${id}`);
  const current = int(usageDoc?.fields, "activeClients");
  if (current <= 0) return;
  await fsPatch(env, `billingUsage/${id}`, {
    activeClients: { integerValue: String(current - 1) },
    updatedAt: { timestampValue: new Date().toISOString() }
  });
}

/** Release an email usage unit on send failure (idempotent by eventKey). */
export async function releaseEmail(env: Env, workspaceId: string): Promise<void> {
  try {
    const month = currentMonth();
    const id = safeId(`${workspaceId}_${month}`);
    const usageDoc = await fsGet(env, `billingUsage/${id}`);
    const current = int(usageDoc?.fields, "clientEmails");
    if (current <= 0) return;
    await fsPatch(env, `billingUsage/${id}`, {
      clientEmails: { integerValue: String(current - 1) },
      updatedAt: { timestampValue: new Date().toISOString() }
    });
  } catch {
    // Best-effort; usage will reset at month end
  }
}
