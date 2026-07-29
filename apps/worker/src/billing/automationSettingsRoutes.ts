import { z } from "zod";
import type { Env } from "../env";
import { verifyFirebaseToken } from "../auth/firebaseIdentity";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import { errorResponse, jsonResponse } from "../responses";
import { getWorkspaceBillingContext, checkBillingAccess, checkEntitlement } from "./entitlements";

const dayOffsets = z.array(z.number().int().min(1).max(30)).max(5);

const automationSettingsSchema = z.object({
  invoiceDueSoonEnabled: z.boolean().optional(),
  invoiceDueSoonDays: z.number().int().min(1).max(30).optional(),
  invoiceOverdueEnabled: z.boolean().optional(),
  invoiceOverdueDays: dayOffsets.optional(),
  proposalFollowUpEnabled: z.boolean().optional(),
  proposalFollowUpEnabledAt: z.string().datetime().nullable().optional(),
  proposalFollowUpDays: dayOffsets.optional(),
  contractReminderEnabled: z.boolean().optional(),
  contractReminderDays: dayOffsets.optional(),
  recurringInvoicesEnabled: z.boolean().optional(),
  meetingReminderMinutes: z.number().int().min(10).max(120).optional()
});

export type AutomationSettings = z.infer<typeof automationSettingsSchema>;

const DEFAULTS: Required<AutomationSettings> = {
  invoiceDueSoonEnabled: true,
  invoiceDueSoonDays: 3,
  invoiceOverdueEnabled: true,
  invoiceOverdueDays: [1, 3, 7],
  proposalFollowUpEnabled: true,
  proposalFollowUpEnabledAt: null,
  proposalFollowUpDays: [2, 5],
  contractReminderEnabled: true,
  contractReminderDays: [2, 5],
  recurringInvoicesEnabled: true,
  meetingReminderMinutes: 20
};

const safeId = (v: string) => v.replace(/[^a-zA-Z0-9_-]/g, "_");

async function fsGet(env: Env, path: string) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const r = await fetch(
    `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`,
    { headers: { authorization: `Bearer ${token}` } }
  );
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Firestore get ${path} failed with ${r.status}`);
  return r.json() as Promise<{ fields?: Record<string, any> }>;
}

async function fsSave(env: Env, path: string, fields: Record<string, any>) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await fetch(
    `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}?${mask}`,
    { method: "PATCH", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ fields }) }
  );
  if (!r.ok) throw new Error(`Firestore patch ${path} failed with ${r.status}`);
}

function str(f: Record<string, any> | undefined, k: string) { return f?.[k]?.stringValue as string | undefined; }
function timestamp(f: Record<string, any> | undefined, k: string) { return (f?.[k]?.timestampValue ?? str(f, k)) as string | undefined; }
function int(f: Record<string, any> | undefined, k: string): number | undefined {
  const v = f?.[k];
  if (!v) return undefined;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  return undefined;
}
function bool(f: Record<string, any> | undefined, k: string): boolean | undefined {
  const v = f?.[k];
  return v !== undefined ? v.booleanValue === true : undefined;
}
function jsonParse<T>(f: Record<string, any> | undefined, k: string, fallback: T): T {
  const v = str(f, k);
  if (!v) return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
}

function readSettings(f: Record<string, any> | undefined): Required<AutomationSettings> {
  return {
    invoiceDueSoonEnabled: bool(f, "invoiceDueSoonEnabled") ?? DEFAULTS.invoiceDueSoonEnabled,
    invoiceDueSoonDays: int(f, "invoiceDueSoonDays") ?? DEFAULTS.invoiceDueSoonDays,
    invoiceOverdueEnabled: bool(f, "invoiceOverdueEnabled") ?? DEFAULTS.invoiceOverdueEnabled,
    invoiceOverdueDays: jsonParse(f, "invoiceOverdueDaysJson", DEFAULTS.invoiceOverdueDays),
    proposalFollowUpEnabled: bool(f, "proposalFollowUpEnabled") ?? DEFAULTS.proposalFollowUpEnabled,
    proposalFollowUpEnabledAt: timestamp(f, "proposalFollowUpEnabledAt") ?? null,
    proposalFollowUpDays: jsonParse(f, "proposalFollowUpDaysJson", DEFAULTS.proposalFollowUpDays),
    contractReminderEnabled: bool(f, "contractReminderEnabled") ?? DEFAULTS.contractReminderEnabled,
    contractReminderDays: jsonParse(f, "contractReminderDaysJson", DEFAULTS.contractReminderDays),
    recurringInvoicesEnabled: bool(f, "recurringInvoicesEnabled") ?? DEFAULTS.recurringInvoicesEnabled,
    meetingReminderMinutes: int(f, "meetingReminderMinutes") ?? DEFAULTS.meetingReminderMinutes
  };
}

export async function getAutomationActivationAt(env: Env, workspaceId: string): Promise<Date | null> {
  const settings = await getAutomationSettings(env, workspaceId);
  return settings.proposalFollowUpEnabledAt ? new Date(settings.proposalFollowUpEnabledAt) : null;
}

export async function enableProposalFollowUps(env: Env, workspaceId: string): Promise<Required<AutomationSettings>> {
  const current = await getAutomationSettings(env, workspaceId);
  const enabledAt = current.proposalFollowUpEnabledAt ?? new Date().toISOString();
  const merged = { ...current, proposalFollowUpEnabled: true, proposalFollowUpEnabledAt: enabledAt };
  await fsSave(env, `workspaceSettings/${safeId(workspaceId)}/automation/preferences`, {
    workspaceId: { stringValue: workspaceId },
    proposalFollowUpEnabled: { booleanValue: true },
    proposalFollowUpDaysJson: { stringValue: JSON.stringify(merged.proposalFollowUpDays) },
    proposalFollowUpEnabledAt: { timestampValue: enabledAt },
    updatedAt: { timestampValue: new Date().toISOString() }
  });
  return merged;
}

export async function getAutomationSettings(env: Env, workspaceId: string): Promise<Required<AutomationSettings>> {
  const doc = await fsGet(env, `workspaceSettings/${safeId(workspaceId)}/automation/preferences`);
  return readSettings(doc?.fields);
}

export async function routeAutomationSettingsRequest(request: Request, env: Env): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "").trim();
  if (!token) return errorResponse("missing_authorization", "Sign in to manage automation settings.", 401);
  let user;
  try { user = await verifyFirebaseToken(env, token); } catch { return errorResponse("invalid_authorization", "Your session is invalid.", 401); }
  const workspaceId = user.username ?? user.uid;

  if (request.method === "GET") {
    const settings = await getAutomationSettings(env, workspaceId);
    return jsonResponse(settings);
  }

  if (request.method === "PATCH") {
    const body = await request.json().catch(() => null);
    const parsed = automationSettingsSchema.safeParse(body);
    if (!parsed.success) return errorResponse("validation_error", "Check automation settings fields and try again.", 400);

    const ctx = await getWorkspaceBillingContext(env, workspaceId);
    const billingAccessError = checkBillingAccess(ctx);
    if (billingAccessError) return billingAccessError;
    const entitlementErr = checkEntitlement(ctx, "automatedFollowUps", "Automation settings");
    if (entitlementErr) return entitlementErr;

    const current = await getAutomationSettings(env, workspaceId);
    const merged: Required<AutomationSettings> = { ...current, ...parsed.data } as Required<AutomationSettings>;
    if (parsed.data.proposalFollowUpEnabled === true && !current.proposalFollowUpEnabledAt) {
      merged.proposalFollowUpEnabledAt = new Date().toISOString();
    }

    const path = `workspaceSettings/${safeId(workspaceId)}/automation/preferences`;
    await fsSave(env, path, {
      workspaceId: { stringValue: workspaceId },
      invoiceDueSoonEnabled: { booleanValue: merged.invoiceDueSoonEnabled },
      invoiceDueSoonDays: { integerValue: String(merged.invoiceDueSoonDays) },
      invoiceOverdueEnabled: { booleanValue: merged.invoiceOverdueEnabled },
      invoiceOverdueDaysJson: { stringValue: JSON.stringify(merged.invoiceOverdueDays) },
      proposalFollowUpEnabled: { booleanValue: merged.proposalFollowUpEnabled },
      proposalFollowUpEnabledAt: merged.proposalFollowUpEnabledAt ? { timestampValue: merged.proposalFollowUpEnabledAt } : { nullValue: null },
      proposalFollowUpDaysJson: { stringValue: JSON.stringify(merged.proposalFollowUpDays) },
      contractReminderEnabled: { booleanValue: merged.contractReminderEnabled },
      contractReminderDaysJson: { stringValue: JSON.stringify(merged.contractReminderDays) },
      recurringInvoicesEnabled: { booleanValue: merged.recurringInvoicesEnabled },
      meetingReminderMinutes: { integerValue: String(merged.meetingReminderMinutes) },
      updatedAt: { timestampValue: new Date().toISOString() }
    });

    return jsonResponse(merged);
  }

  return errorResponse("method_not_allowed", "Use GET or PATCH for automation settings.", 405);
}
