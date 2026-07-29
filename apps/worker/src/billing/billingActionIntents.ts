import type { BillingActionIntentStatus, BillingActionTrigger } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "../auth/googleAccessToken";

export type BillingActionIntent = {
  id: string;
  workspaceId: string;
  actorUserId: string;
  trigger: BillingActionTrigger;
  proposalId: string;
  requestedPlanId: string;
  requestedBillingInterval: "monthly" | "annual";
  status: BillingActionIntentStatus;
  provider?: "razorpay" | "dodo";
  providerCheckoutId?: string;
  providerSubscriptionId?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  paidAt?: string;
  fulfilledAt?: string;
  failureCode?: string;
};

const safeId = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "_");
const base = (env: Env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

async function request(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  return fetch(`${base(env)}/${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers }
  });
}

function str(fields: Record<string, any> | undefined, key: string) { return fields?.[key]?.stringValue as string | undefined; }
function read(document: any, id?: string): BillingActionIntent | null {
  const f = document?.fields;
  const workspaceId = str(f, "workspaceId");
  const proposalId = str(f, "proposalId");
  if (!workspaceId || !proposalId) return null;
  return {
    id: str(f, "id") ?? id ?? "",
    workspaceId,
    actorUserId: str(f, "actorUserId") ?? "",
    trigger: (str(f, "trigger") ?? "proposal_follow_up") as BillingActionTrigger,
    proposalId,
    requestedPlanId: str(f, "requestedPlanId") ?? "operational",
    requestedBillingInterval: (str(f, "requestedBillingInterval") ?? "monthly") as "monthly" | "annual",
    status: (str(f, "status") ?? "created") as BillingActionIntentStatus,
    provider: str(f, "provider") as BillingActionIntent["provider"],
    providerCheckoutId: str(f, "providerCheckoutId"),
    providerSubscriptionId: str(f, "providerSubscriptionId"),
    createdAt: str(f, "createdAt") ?? new Date(0).toISOString(),
    updatedAt: str(f, "updatedAt") ?? new Date(0).toISOString(),
    expiresAt: str(f, "expiresAt") ?? new Date(0).toISOString(),
    paidAt: str(f, "paidAt"),
    fulfilledAt: str(f, "fulfilledAt"),
    failureCode: str(f, "failureCode")
  };
}

function fields(intent: BillingActionIntent) {
  return Object.fromEntries(Object.entries(intent).map(([key, value]) => [key, value === undefined ? { nullValue: null } : { stringValue: String(value) }]));
}

export async function getBillingActionIntent(env: Env, id: string) {
  const response = await request(env, `billingActionIntents/${safeId(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Billing action intent read failed with ${response.status}`);
  return read(await response.json(), id);
}

export async function findOpenBillingActionIntent(env: Env, workspaceId: string, proposalId: string) {
  // ponytail: bounded collection scan avoids a new Firestore index; add a query/index if intent volume grows.
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const response = await fetch(`${base(env)}/billingActionIntents?pageSize=100`, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) return null;
  const body = await response.json() as { documents?: any[] };
  return (body.documents ?? []).map((doc) => read(doc)).find((intent) => intent?.workspaceId === workspaceId && intent.proposalId === proposalId && ["created", "checkout_created", "payment_pending", "paid", "fulfilling"].includes(intent.status) && Date.parse(intent.expiresAt) > Date.now()) ?? null;
}

export async function createBillingActionIntent(env: Env, input: Omit<BillingActionIntent, "id" | "status" | "createdAt" | "updatedAt" | "expiresAt">) {
  const now = new Date().toISOString();
  const intent: BillingActionIntent = { ...input, id: crypto.randomUUID(), status: "created", createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() };
  const response = await request(env, `billingActionIntents/${safeId(intent.id)}`, { method: "PATCH", body: JSON.stringify({ fields: fields(intent) }) });
  if (!response.ok) throw new Error(`Billing action intent create failed with ${response.status}`);
  return intent;
}

export async function updateBillingActionIntent(env: Env, intent: BillingActionIntent, patch: Partial<BillingActionIntent>) {
  const next = { ...intent, ...patch, updatedAt: new Date().toISOString() };
  const response = await request(env, `billingActionIntents/${safeId(intent.id)}`, { method: "PATCH", body: JSON.stringify({ fields: fields(next) }) });
  if (!response.ok) throw new Error(`Billing action intent update failed with ${response.status}`);
  return next;
}
