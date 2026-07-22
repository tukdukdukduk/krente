import type { PlanId } from "@centralee/shared";
import { verifyFirebaseToken, type VerifiedFirebaseUser } from "../auth/firebaseIdentity";
import { getGoogleAccessToken } from "../auth/googleAccessToken";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import {
  getAdminDocument,
  addAdminDocument,
  listAdminCollection,
  queryCollectionGroup,
  recordAdminAudit,
  setAdminDocument,
  type AdminRecord
} from "./adminStore";
import { defaultCommercialSettings, getCommercialSettings } from "../billing/commercialSettings";

const DEFAULT_ADMIN_UID = "BqNpD84mRTZCdo1gpvTmlfBDlHq2";
const PLANS = new Set<PlanId>(["free", "basic", "operational", "pro", "founder"]);
const STATUSES = new Set(["active", "trialing", "past_due", "cancelled", "expired"]);

type FirebaseAccount = {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  disabled?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
};

function bearer(request: Request) {
  const value = request.headers.get("authorization") ?? "";
  return value.toLowerCase().startsWith("bearer ") ? value.slice(7).trim() : "";
}

export function isAdminUid(uid: string, configuredUid?: string) {
  return uid === (configuredUid || DEFAULT_ADMIN_UID);
}

export async function requireAdmin(request: Request, env: Env): Promise<VerifiedFirebaseUser | Response> {
  const token = bearer(request);
  if (!token) return errorResponse("missing_authorization", "Sign in with the Centralee administrator account.", 401);
  let user: VerifiedFirebaseUser;
  try {
    user = await verifyFirebaseToken(env, token);
  } catch {
    return errorResponse("invalid_authorization", "Your administrator session is invalid.", 401);
  }
  if (!isAdminUid(user.uid, env.ADMIN_UID)) {
    return errorResponse("forbidden", "This account is not permitted to access Centralee administration.", 403);
  }
  return user;
}

async function listFirebaseAccounts(env: Env) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/identitytoolkit");
  const users: FirebaseAccount[] = [];
  let nextPageToken = "";
  do {
    const query = new URLSearchParams({ maxResults: "1000" });
    if (nextPageToken) query.set("nextPageToken", nextPageToken);
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:batchGet?${query}`, {
      headers: { authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error(`Firebase account list failed with ${response.status}`);
    const body = await response.json() as { users?: FirebaseAccount[]; nextPageToken?: string };
    users.push(...(body.users ?? []));
    nextPageToken = body.nextPageToken ?? "";
  } while (nextPageToken && users.length < 10000);
  return users;
}

function dateNumber(value: unknown) {
  const parsed = typeof value === "string" ? Date.parse(value) : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function recent(records: AdminRecord[], count = 100) {
  return [...records].sort((a, b) => dateNumber(b.createdAt ?? b.updateTime) - dateNumber(a.createdAt ?? a.updateTime)).slice(0, count);
}

function workspaceIdFor(profile: AdminRecord | undefined) {
  return typeof profile?.workspaceId === "string" ? profile.workspaceId : typeof profile?.username === "string" ? profile.username : undefined;
}

async function allUserRows(env: Env) {
  const [accounts, profiles, billing] = await Promise.all([
    listFirebaseAccounts(env),
    listAdminCollection(env, "users", 1000),
    listAdminCollection(env, "billingSubscriptions", 1000)
  ]);
  const profilesByUid = new Map(profiles.map((profile) => [String(profile.uid ?? profile.id), profile]));
  const billingByWorkspace = new Map(billing.map((record) => [record.id, record]));
  return accounts.map((account) => {
    const profile = profilesByUid.get(account.localId);
    const workspaceId = workspaceIdFor(profile);
    const subscription = workspaceId ? billingByWorkspace.get(workspaceId) : undefined;
    return {
      uid: account.localId,
      email: account.email,
      emailVerified: account.emailVerified ?? false,
      displayName: account.displayName ?? profile?.name,
      disabled: account.disabled ?? false,
      createdAt: account.createdAt ? new Date(Number(account.createdAt)).toISOString() : profile?.createTime,
      lastLoginAt: account.lastLoginAt ? new Date(Number(account.lastLoginAt)).toISOString() : undefined,
      workspaceId,
      username: profile?.username,
      onboardingStatus: profile?.onboardingStatus,
      freelancerType: profile?.freelancerType,
      plan: subscription?.plan ?? "free",
      subscriptionStatus: subscription?.status ?? "active",
      billing: subscription ?? null
    };
  });
}

async function getSettings(env: Env) {
  return getCommercialSettings(env);
}

async function overview(env: Env) {
  const [users, workspaces, emails, transactions, invoices, contracts, proposals, settings] = await Promise.all([
    allUserRows(env),
    listAdminCollection(env, "workspaces", 1000),
    listAdminCollection(env, "emailEvents", 1000),
    listAdminCollection(env, "billingTransactions", 1000),
    queryCollectionGroup(env, "invoices", 1000),
    queryCollectionGroup(env, "contracts", 1000),
    queryCollectionGroup(env, "proposals", 1000),
    getSettings(env)
  ]);
  const activeSubscriptions = users.filter((user) => user.plan !== "free" && ["active", "trialing"].includes(String(user.subscriptionStatus))).length;
  const successfulTransactions = transactions.filter((item) => ["paid", "completed", "succeeded", "active"].includes(String(item.status).toLowerCase()));
  const grossRevenue = successfulTransactions.reduce((sum, item) => sum + (typeof item.amount === "number" ? item.amount : 0), 0);
  return {
    metrics: {
      users: users.length,
      workspaces: workspaces.length,
      activeSubscriptions,
      emailsSent: emails.filter((item) => item.status === "sent").length,
      invoices: invoices.length,
      contracts: contracts.length,
      proposals: proposals.length,
      transactions: transactions.length,
      grossRevenue
    },
    plans: Object.entries(users.reduce<Record<string, number>>((acc, user) => {
      const plan = String(user.plan ?? "free");
      acc[plan] = (acc[plan] ?? 0) + 1;
      return acc;
    }, {})).map(([plan, count]) => ({ plan, count })),
    recentUsers: users.sort((a, b) => dateNumber(b.createdAt) - dateNumber(a.createdAt)).slice(0, 8),
    recentEmails: recent(emails, 8),
    recentTransactions: recent(transactions, 8),
    settings
  };
}

function cleanSettings(input: Record<string, unknown>) {
  const next: Record<string, unknown> = {};
  for (const key of Object.keys(defaultCommercialSettings) as Array<keyof typeof defaultCommercialSettings>) {
    if (!(key in input)) continue;
    const value = input[key];
    if (typeof defaultCommercialSettings[key] === "number") {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) throw new Error(`${key} must be a non-negative number.`);
      next[key] = number;
    } else if (typeof defaultCommercialSettings[key] === "boolean") {
      if (typeof value !== "boolean") throw new Error(`${key} must be true or false.`);
      next[key] = value;
    } else {
      next[key] = String(value ?? "").slice(0, 500);
    }
  }
  return next;
}

export async function routeAdminRequest(request: Request, env: Env): Promise<Response> {
  const admin = await requireAdmin(request, env);
  if (admin instanceof Response) return admin;
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const section = parts[2];

  try {
    if (section === "overview" && request.method === "GET") return jsonResponse(await overview(env));

    if (section === "community" && parts[3] === "posts" && request.method === "GET") {
      return jsonResponse(recent(await listAdminCollection(env, "communityPosts", 500), 500));
    }
    if (section === "community" && parts[3] === "posts" && request.method === "POST") {
      const input = await request.json() as Record<string, unknown>;
      const title = String(input.title ?? "").trim();
      const body = String(input.body ?? "").trim();
      if (!title || title.length > 160 || !body || body.length > 20000) return errorResponse("validation_error", "Title and body are required within their character limits.", 400);
      const slug = String(input.slug ?? title).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || crypto.randomUUID();
      const status = input.status === "published" ? "published" : "draft";
      const now = new Date().toISOString();
      const post = await addAdminDocument(env, "communityPosts", { slug, title, body, coverImageUrl: input.coverImageUrl ? String(input.coverImageUrl).slice(0, 1000) : undefined, status, publishedAt: status === "published" ? now : undefined, upvotes: 0, downvotes: 0, commentCount: 0, createdAt: now, updatedAt: now, authorUid: admin.uid });
      await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "community.post.create", targetType: "communityPost", targetId: post.id, after: post });
      return jsonResponse(post, { status: 201 });
    }
    if (section === "community" && parts[3] === "posts" && parts[4] && request.method === "PATCH") {
      const path = `communityPosts/${parts[4]}`;
      const before = await getAdminDocument(env, path);
      if (!before) return errorResponse("not_found", "Community post not found.", 404);
      const input = await request.json() as Record<string, unknown>;
      const title = input.title === undefined ? String(before.title ?? "") : String(input.title).trim();
      const body = input.body === undefined ? String(before.body ?? "") : String(input.body).trim();
      if (!title || title.length > 160 || !body || body.length > 20000) return errorResponse("validation_error", "Title and body are required within their character limits.", 400);
      const status = input.status === undefined ? String(before.status ?? "draft") : input.status === "published" ? "published" : "draft";
      const now = new Date().toISOString();
      const after = await setAdminDocument(env, path, { ...before, title, body, slug: input.slug ? String(input.slug).trim() : before.slug, coverImageUrl: input.coverImageUrl === undefined ? before.coverImageUrl : String(input.coverImageUrl).slice(0, 1000), status, publishedAt: status === "published" ? (before.publishedAt ?? now) : null, updatedAt: now, updatedBy: admin.uid });
      await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "community.post.update", targetType: "communityPost", targetId: before.id, before, after });
      return jsonResponse(after);
    }
    if (section === "community" && parts[3] === "flags" && request.method === "GET") {
      return jsonResponse(recent(await listAdminCollection(env, "communityFlags", 500), 500));
    }
    if (section === "community" && parts[3] === "flags" && parts[4] && request.method === "PATCH") {
      const path = `communityFlags/${parts[4]}`;
      const before = await getAdminDocument(env, path);
      if (!before) return errorResponse("not_found", "Flag not found.", 404);
      const after = await setAdminDocument(env, path, { ...before, status: "reviewed", reviewedAt: new Date().toISOString(), reviewedBy: admin.uid });
      await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "community.flag.review", targetType: "communityFlag", targetId: before.id, before, after });
      return jsonResponse(after);
    }

    if (section === "users" && parts.length === 3 && request.method === "GET") {
      const query = (url.searchParams.get("q") ?? "").trim().toLowerCase();
      const users = await allUserRows(env);
      return jsonResponse(query ? users.filter((user) => [user.email, user.displayName, user.workspaceId, user.uid].some((item) => String(item ?? "").toLowerCase().includes(query))) : users);
    }

    if (section === "users" && parts[3] && parts[4] === "subscription" && request.method === "PATCH") {
      const users = await allUserRows(env);
      const target = users.find((user) => user.uid === parts[3]);
      if (!target) return errorResponse("not_found", "User not found.", 404);
      if (!target.workspaceId) return errorResponse("validation_error", "This user has not completed workspace setup.", 409);
      const input = await request.json() as Record<string, unknown>;
      const plan = String(input.plan ?? "") as PlanId;
      const status = String(input.status ?? "active");
      if (!PLANS.has(plan)) return errorResponse("validation_error", "Choose a valid plan.", 400);
      if (!STATUSES.has(status)) return errorResponse("validation_error", "Choose a valid subscription status.", 400);
      const before = await getAdminDocument(env, `billingSubscriptions/${target.workspaceId}`);
      const after = await setAdminDocument(env, `billingSubscriptions/${target.workspaceId}`, {
        ...(before ?? {}),
        workspaceId: target.workspaceId,
        userId: target.uid,
        plan,
        status,
        interval: input.interval === "annual" ? "annual" : input.interval === "monthly" ? "monthly" : null,
        provider: input.provider ? String(input.provider) : "admin",
        currentPeriodEnd: input.currentPeriodEnd ? String(input.currentPeriodEnd) : null,
        cancelAtPeriodEnd: Boolean(input.cancelAtPeriodEnd),
        updatedAt: new Date().toISOString(),
        updatedBy: admin.uid
      });
      await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "subscription.update", targetType: "user", targetId: target.uid, before, after });
      return jsonResponse(after);
    }

    if (section === "users" && parts[3] && parts[4] === "access" && request.method === "PATCH") {
      if (parts[3] === admin.uid) return errorResponse("validation_error", "The active administrator account cannot suspend itself.", 400);
      const input = await request.json() as { disabled?: unknown };
      if (typeof input.disabled !== "boolean") return errorResponse("validation_error", "disabled must be true or false.", 400);
      const users = await allUserRows(env);
      const target = users.find((user) => user.uid === parts[3]);
      if (!target) return errorResponse("not_found", "User not found.", 404);
      const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/identitytoolkit");
      const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ localId: target.uid, disableUser: input.disabled })
      });
      if (!response.ok) return errorResponse("provider_error", "Firebase could not update this account.", 502);
      await recordAdminAudit(env, {
        actorUid: admin.uid, actorEmail: admin.email, action: input.disabled ? "user.suspend" : "user.restore",
        targetType: "user", targetId: target.uid, before: { disabled: target.disabled }, after: { disabled: input.disabled }
      });
      return jsonResponse({ uid: target.uid, disabled: input.disabled });
    }

    if (section === "emails" && request.method === "GET") return jsonResponse(recent(await listAdminCollection(env, "emailEvents", 1000), 500));
    if (section === "transactions" && request.method === "GET") return jsonResponse(recent(await listAdminCollection(env, "billingTransactions", 1000), 500));
    if (section === "audit" && request.method === "GET") return jsonResponse(recent(await listAdminCollection(env, "adminAudit", 1000), 500));

    if (section === "documents" && request.method === "GET") {
      const type = url.searchParams.get("type") ?? "invoices";
      if (!["invoices", "contracts", "proposals"].includes(type)) return errorResponse("validation_error", "Unsupported document type.", 400);
      return jsonResponse(recent(await queryCollectionGroup(env, type, 1000), 500));
    }

    if (section === "settings" && request.method === "GET") return jsonResponse(await getSettings(env));
    if (section === "settings" && request.method === "PATCH") {
      const before = await getSettings(env);
      let changes: Record<string, unknown>;
      try { changes = cleanSettings(await request.json() as Record<string, unknown>); }
      catch (error) { return errorResponse("validation_error", error instanceof Error ? error.message : "Invalid settings.", 400); }
      const after = await setAdminDocument(env, "adminSettings/commercial", { ...before, ...changes, updatedAt: new Date().toISOString(), updatedBy: admin.uid });
      await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "settings.update", targetType: "settings", targetId: "commercial", before, after });
      return jsonResponse(after);
    }

    return errorResponse("not_found", "Admin API route not found.", 404);
  } catch (error) {
    console.error("[admin] request failed:", error instanceof Error ? error.message : error);
    return errorResponse("internal_error", "The administrative request could not be completed.", 500);
  }
}
