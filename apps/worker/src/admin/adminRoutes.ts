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
const PLANS = new Set<PlanId>(["basic", "operational", "pro", "founder", "agency"]);
const STATUSES = new Set(["active", "trialing", "past_due", "cancelled", "expired"]);
const AGENCY_TRIAL_DAYS = 7;

type FirebaseAccount = {
  localId: string;
  email?: string;
  phoneNumber?: string;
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

type AudienceRow = {
  id: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  workspaceId?: string;
  createdAt?: string;
  lastLoginAt?: string;
  paymentMethod: string;
  subscriptionStatus: string;
  plan: string;
  currentPaid: boolean;
  lifetimePaid: boolean;
  inTrial: boolean;
  suspended?: boolean;
  disabled?: boolean;
};

type AudienceCounts = {
  registered: number;
  activeRegistered: number;
  lifetimePaid: number;
  currentPaid: number;
  activePaid: number;
  lifetimeUnpaid: number;
  currentUnpaid: number;
  activeUnpaid: number;
  lifetimeTrial: number;
  currentTrial: number;
  activeTrial: number;
  suspended?: number;
};

function rangeBounds(from?: string | null, to?: string | null) {
  const parse = (value: string | null | undefined, end = false) => {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Dates must use YYYY-MM-DD.");
    const timestamp = Date.parse(`${value}T00:00:00.000Z`);
    if (!Number.isFinite(timestamp)) throw new Error("Choose a valid date range.");
    return timestamp + (end ? 86_400_000 : 0);
  };
  const start = parse(from);
  const end = parse(to, true);
  if ((start !== null && !Number.isFinite(start)) || (end !== null && !Number.isFinite(end)) || (start !== null && end !== null && start >= end)) throw new Error("Choose a valid date range.");
  return { start, end };
}

function withinRange(value: unknown, bounds: ReturnType<typeof rangeBounds>) {
  const timestamp = dateNumber(value);
  return timestamp > 0 && (bounds.start === null || timestamp >= bounds.start) && (bounds.end === null || timestamp < bounds.end);
}

function successfulPayment(transaction: AdminRecord) {
  return ["paid", "completed", "succeeded", "active"].includes(String(transaction.status ?? "").toLowerCase());
}

function paymentMethod(subscription: AdminRecord | undefined, transactions: AdminRecord[]) {
  const payment = transactions.filter(successfulPayment).sort((a, b) => dateNumber(b.paidAt ?? b.createdAt) - dateNumber(a.paidAt ?? a.createdAt))[0];
  const provider = String(payment?.provider ?? subscription?.provider ?? "").toLowerCase();
  if (!provider || provider === "system") return "No payment yet";
  return provider === "admin" ? "Admin override" : titleCaseProvider(provider);
}

function titleCaseProvider(provider: string) {
  return provider.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function audienceCounts(rows: AudienceRow[], bounds: ReturnType<typeof rangeBounds>, activityFor = (row: AudienceRow) => row.lastLoginAt) : AudienceCounts {
  const registered = rows.filter((row) => withinRange(row.createdAt, bounds));
  const active = (row: AudienceRow) => !row.disabled && !row.suspended && withinRange(activityFor(row), bounds);
  const currentUnpaid = (row: AudienceRow) => !row.currentPaid && !row.inTrial;
  return {
    registered: registered.length,
    activeRegistered: rows.filter(active).length,
    lifetimePaid: registered.filter((row) => row.lifetimePaid).length,
    currentPaid: registered.filter((row) => row.currentPaid).length,
    activePaid: rows.filter((row) => row.currentPaid && active(row)).length,
    lifetimeUnpaid: registered.filter((row) => !row.lifetimePaid && !row.inTrial).length,
    currentUnpaid: registered.filter(currentUnpaid).length,
    activeUnpaid: rows.filter((row) => currentUnpaid(row) && active(row)).length,
    lifetimeTrial: registered.filter((row) => row.inTrial).length,
    currentTrial: registered.filter((row) => row.inTrial).length,
    activeTrial: rows.filter((row) => row.inTrial && active(row)).length
  };
}

async function allUserRows(env: Env) {
  console.log("[admin] allUserRows: fetching Firebase accounts...");
  const accounts = await listFirebaseAccounts(env);
  console.log(`[admin] allUserRows: got ${accounts.length} accounts. Fetching profiles+billing...`);
  const [profiles, billing] = await Promise.all([
    listAdminCollection(env, "users", 1000),
    listAdminCollection(env, "billingSubscriptions", 1000)
  ]);
  console.log(`[admin] allUserRows: got ${profiles.length} profiles, ${billing.length} billing records.`);
  const profilesByUid = new Map(profiles.map((profile) => [String(profile.uid ?? profile.id), profile]));
  const billingByWorkspace = new Map(billing.map((record) => [record.id, record]));
  return accounts.map((account) => {
    const profile = profilesByUid.get(account.localId);
    const workspaceId = workspaceIdFor(profile);
    const subscription = workspaceId ? billingByWorkspace.get(workspaceId) : undefined;
    return {
      uid: account.localId,
      email: account.email,
      phoneNumber: account.phoneNumber,
      emailVerified: account.emailVerified ?? false,
      displayName: account.displayName ?? profile?.name,
      disabled: account.disabled ?? false,
      createdAt: account.createdAt ? new Date(Number(account.createdAt)).toISOString() : profile?.createTime,
      lastLoginAt: account.lastLoginAt ? new Date(Number(account.lastLoginAt)).toISOString() : undefined,
      workspaceId,
      username: profile?.username,
      onboardingStatus: profile?.onboardingStatus,
      freelancerType: profile?.freelancerType,
      plan: subscription?.plan ?? "basic",
      subscriptionStatus: subscription?.status ?? "expired",
      billing: subscription ?? null
    };
  });
}

async function audienceReport(env: Env, from?: string | null, to?: string | null) {
  const bounds = rangeBounds(from, to);
  const [users, workspaces, agencyConfigs, subscriptions, transactions] = await Promise.all([
    allUserRows(env),
    listAdminCollection(env, "workspaces", 5000),
    listAdminCollection(env, "agencyConfig", 5000),
    listAdminCollection(env, "billingSubscriptions", 5000),
    listAdminCollection(env, "billingTransactions", 5000)
  ]);
  const subscriptionsByWorkspace = new Map(subscriptions.map((subscription) => [subscription.id, subscription]));
  const paymentsByWorkspace = new Map<string, AdminRecord[]>();
  for (const transaction of transactions) {
    const workspaceId = String(transaction.workspaceId ?? "");
    if (workspaceId) paymentsByWorkspace.set(workspaceId, [...(paymentsByWorkspace.get(workspaceId) ?? []), transaction]);
  }
  const toAudienceRow = (input: { id: string; name?: string; email?: string; phoneNumber?: string; workspaceId?: string; createdAt?: string; lastLoginAt?: string; suspended?: boolean; disabled?: boolean }) => {
    const subscription = input.workspaceId ? subscriptionsByWorkspace.get(input.workspaceId) : undefined;
    const workspacePayments = input.workspaceId ? paymentsByWorkspace.get(input.workspaceId) ?? [] : [];
    const status = String(subscription?.status ?? "expired");
    const provider = String(subscription?.provider ?? "").toLowerCase();
    const lifetimePaid = workspacePayments.some(successfulPayment) || (provider !== "" && provider !== "system" && ["active", "past_due", "cancelled", "expired"].includes(status));
    const currentPaid = lifetimePaid && ["active", "past_due"].includes(status);
    const inTrial = status === "trialing" && (!subscription?.trialEndsAt || dateNumber(subscription.trialEndsAt) > Date.now());
    return {
      ...input,
      paymentMethod: paymentMethod(subscription, workspacePayments),
      subscriptionStatus: status,
      plan: String(subscription?.plan ?? "—"),
      currentPaid,
      lifetimePaid,
      inTrial
    } satisfies AudienceRow;
  };
  const freelancers = users
    .filter((user) => !workspaces.some((workspace) => workspace.id === user.workspaceId && workspace.agencyMode === true))
    .map((user) => toAudienceRow({ id: user.uid, name: typeof user.displayName === "string" ? user.displayName : undefined, email: user.email, phoneNumber: typeof user.phoneNumber === "string" ? user.phoneNumber : undefined, workspaceId: user.workspaceId, createdAt: user.createdAt, lastLoginAt: user.lastLoginAt, disabled: user.disabled }));
  const usersByWorkspace = new Map<string, typeof users>();
  for (const user of users) if (user.workspaceId) usersByWorkspace.set(user.workspaceId, [...(usersByWorkspace.get(user.workspaceId) ?? []), user]);
  const configsByWorkspace = new Map(agencyConfigs.map((config) => [config.id, config]));
  const agencies = workspaces.filter((workspace) => workspace.agencyMode === true).map((workspace) => {
    const config = configsByWorkspace.get(workspace.id);
    const members = usersByWorkspace.get(workspace.id) ?? [];
    const ownerEmail = String(config?.ownerEmail ?? "");
    const owner = members.find((member) => member.email?.toLowerCase() === ownerEmail.toLowerCase()) ?? members[0];
    return toAudienceRow({
      id: workspace.id,
      name: String(config?.brandName ?? workspace.brandName ?? workspace.id),
      email: ownerEmail || owner?.email,
      phoneNumber: owner?.phoneNumber,
      workspaceId: workspace.id,
      createdAt: String(workspace.createdAt ?? config?.createdAt ?? workspace.createTime ?? ""),
      lastLoginAt: members.map((member) => member.lastLoginAt).filter(Boolean).sort((a, b) => dateNumber(b) - dateNumber(a))[0],
      suspended: config?.suspended === true
    });
  });
  const agencyActivity = (agency: AudienceRow) => agency.lastLoginAt;
  return {
    dateRange: { from: from ?? null, to: to ?? null },
    freelancers: { metrics: audienceCounts(freelancers, bounds), rows: freelancers.sort((a, b) => dateNumber(b.createdAt) - dateNumber(a.createdAt)) },
    agencies: {
      metrics: { ...audienceCounts(agencies, bounds, agencyActivity), suspended: agencies.filter((agency) => agency.suspended && withinRange(agency.createdAt, bounds)).length },
      rows: agencies.sort((a, b) => dateNumber(b.createdAt) - dateNumber(a.createdAt))
    }
  };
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
  const activeSubscriptions = users.filter((user) => ["active", "trialing"].includes(String(user.subscriptionStatus))).length;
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
      const plan = String(user.plan ?? "basic");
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
    // Temporary diagnostic endpoint — remove after debugging
    if (section === "diag" && request.method === "GET") {
      const steps: string[] = [];
      try {
        steps.push("getting google token...");
        const { getGoogleAccessToken } = await import("../auth/googleAccessToken");
        const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
        steps.push(`token ok (${token.slice(0, 12)}...)`);
        steps.push("reading firestore workspaces...");
        const resp = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/workspaces?pageSize=1`, {
          headers: { authorization: `Bearer ${token}` }
        });
        steps.push(`firestore -> ${resp.status}`);
        if (!resp.ok) { const body = await resp.text(); steps.push(`body: ${body.slice(0, 300)}`); }
        return jsonResponse({ ok: resp.ok, steps });
      } catch (err) {
        steps.push(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
        return jsonResponse({ ok: false, steps }, { status: 500 });
      }
    }

    if (section === "overview" && request.method === "GET") {
      try {
        const result = await overview(env);
        return jsonResponse(result);
      } catch (overviewErr) {
        console.error("[admin] overview failed:", overviewErr instanceof Error ? overviewErr.stack ?? overviewErr.message : overviewErr);
        throw overviewErr;
      }
    }

    if (section === "audience" && request.method === "GET") {
      return jsonResponse(await audienceReport(env, url.searchParams.get("from"), url.searchParams.get("to")));
    }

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

    if (section === "migrate-trials" && request.method === "POST") {
      const dryRun = url.searchParams.get("dryRun") === "1";
      const now = new Date().toISOString();
      const trialEndsAt = new Date(Date.parse(now) + 15 * 86_400_000).toISOString();
      const [workspaces, billing, agencies] = await Promise.all([
        listAdminCollection(env, "workspaces", 5000),
        listAdminCollection(env, "billingSubscriptions", 5000),
        listAdminCollection(env, "agencyConfig", 5000)
      ]);
      const billingByWorkspace = new Map(billing.map((record) => [record.id, record]));
      const agencyIds = new Set(agencies.map((record) => record.id));
      const result = { scanned: workspaces.length, migrated: 0, skippedPaid: 0, skippedAgency: 0, failed: 0 };
      for (const workspace of workspaces) {
        const workspaceId = workspace.id;
        const current = billingByWorkspace.get(workspaceId);
        if (agencyIds.has(workspaceId)) { result.skippedAgency += 1; continue; }
        if (current && String(current.plan ?? "") !== "free") { result.skippedPaid += 1; continue; }
        if (!dryRun) {
          try {
            await setAdminDocument(env, `billingSubscriptions/${workspaceId}`, {
              ...(current ?? {}), workspaceId, userId: String(current?.userId ?? workspace.ownerUserId ?? ""),
              plan: "pro", trialPlan: "pro", status: "trialing", provider: "system", interval: "monthly",
              trialStartedAt: now, trialEndsAt, currentPeriodEnd: trialEndsAt, updatedAt: now, migratedBy: admin.uid
            });
            result.migrated += 1;
          } catch { result.failed += 1; }
        } else result.migrated += 1;
      }
      if (!dryRun) await recordAdminAudit(env, { actorUid: admin.uid, actorEmail: admin.email, action: "billing.free_to_trial_migration", targetType: "billing", targetId: "all", after: result });
      return jsonResponse({ dryRun, ...result });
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

    if (section === "users" && parts[3] && parts[4] === "convert-to-agency" && request.method === "POST") {
      const uid = parts[3];
      const profiles = await listAdminCollection(env, "users", 1000);
      const profile = profiles.find(p => String(p.uid ?? p.id) === uid);
      if (!profile) return errorResponse("not_found", "User profile not found.", 404);
      const workspaceId = String(profile.workspaceId ?? "").trim();
      if (!workspaceId) return errorResponse("validation_error", "This user does not have a workspace yet.", 400);
      const input = await request.json() as Record<string, unknown>;
      const brandName = String(input.brandName ?? profile.name ?? "Agency").trim();
      const maxSeats = Number(input.maxSeats) || 3;
      const ownerEmail = String(input.ownerEmail ?? profile.email ?? "").trim();
      const now = new Date().toISOString();
      const trialEndsAt = new Date(Date.parse(now) + AGENCY_TRIAL_DAYS * 86_400_000).toISOString();
      const workspace = await getAdminDocument(env, `workspaces/${workspaceId}`);
      if (!workspace) return errorResponse("not_found", "Workspace document not found.", 404);
      await setAdminDocument(env, `workspaces/${workspaceId}`, {
        ...workspace, agencyMode: true, maxSeats, brandName,
        agencyEnabledAt: now, agencyEnabledBy: admin.uid
      });
      const existingBilling = await getAdminDocument(env, `billingSubscriptions/${workspaceId}`);
      const existingStatus = String(existingBilling?.status ?? "");
      await setAdminDocument(env, `billingSubscriptions/${workspaceId}`, existingBilling && ["active", "past_due"].includes(existingStatus)
        ? { ...existingBilling, plan: "agency", updatedAt: now }
        : {
            plan: "agency", trialPlan: "agency", status: "trialing", provider: "system", interval: "monthly",
            trialStartedAt: now, trialEndsAt, currentPeriodEnd: trialEndsAt, createdAt: now, updatedAt: now
          });
      const existing = await getAdminDocument(env, `agencyConfig/${workspaceId}`);
      await setAdminDocument(env, `agencyConfig/${workspaceId}`, {
        ...(existing ?? {}), agencyMode: true, maxSeats, brandName, ownerEmail, ownerUid: uid,
        suspended: false, updatedAt: now, ...(!existing ? { createdAt: now } : {})
      });
      await recordAdminAudit(env, {
        actorUid: admin.uid, actorEmail: admin.email,
        action: "agency.convert", targetType: "workspace", targetId: workspaceId,
        after: { workspaceId, brandName, maxSeats, ownerEmail }
      });
      return jsonResponse({ workspaceId, brandName, maxSeats });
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

    if (section === "agencies" && parts.length === 3 && request.method === "GET") {
      const agencies = await listAdminCollection(env, "workspaces", 1000);
      const agencyConfigs = await listAdminCollection(env, "agencyConfig", 1000);
      const agencyWorkspaces = agencies.filter(w => w.agencyMode === true);
      const configsByWorkspace = new Map(agencyConfigs.map(c => [c.id, c]));
      
      const response = agencyWorkspaces.map(workspace => {
        const config = configsByWorkspace.get(workspace.id) || ({} as Record<string, any>);
        const maxSeats = Number((workspace as Record<string, any>).maxSeats) || Number((config as Record<string, any>).maxSeats) || 3;
        const monthlyCostInr = 2500 + Math.max(0, maxSeats - 3) * 150;
        return {
          ...workspace,
          ...config,
          maxSeats,
          monthlyCostInr
        };
      });
      return jsonResponse(response);
    }

    if (section === "agencies" && parts.length === 3 && request.method === "POST") {
      const input = await request.json() as Record<string, unknown>;
      const brandName = String(input.brandName ?? "Agency Name").trim();
      // Auto-generate a stable workspace ID from the brand name + short random suffix
      const slugBase = brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "agency";
      const suffix = crypto.randomUUID().slice(0, 6);
      const subdomain = `${slugBase}-${suffix}`;

      const maxSeats = Number(input.maxSeats) || 3;
      const brandNameFinal = brandName;
      const ownerEmail = String(input.ownerEmail ?? "");
      const ownerName = String(input.ownerName ?? "");
      const notes = input.notes ? String(input.notes) : undefined;
      const now = new Date().toISOString();

      const workspace = await setAdminDocument(env, `workspaces/${subdomain}`, {
        agencyMode: true,
        maxSeats,
        brandName: brandNameFinal,
        agencyEnabledAt: now,
        agencyEnabledBy: admin.uid,
        createdAt: now
      });

      const trialEndsAt = new Date(Date.parse(now) + AGENCY_TRIAL_DAYS * 86_400_000).toISOString();
      await setAdminDocument(env, `billingSubscriptions/${subdomain}`, {
        plan: "agency", trialPlan: "agency", status: "trialing", provider: "system", interval: "monthly",
        trialStartedAt: now, trialEndsAt, currentPeriodEnd: trialEndsAt,
        createdAt: now
      });

      const configDoc = {
        agencyMode: true,
        maxSeats,
        brandName: brandNameFinal,
        ownerEmail,
        ownerName,
        notes,
        suspended: false,
        createdAt: now
      };
      await setAdminDocument(env, `agencyConfig/${subdomain}`, configDoc);

      await recordAdminAudit(env, {
        actorUid: admin.uid,
        actorEmail: admin.email,
        action: "agency.provision",
        targetType: "agency",
        targetId: subdomain,
        after: { workspace, config: configDoc }
      });

      return jsonResponse({ workspaceId: subdomain, ownerEmail, setupRequired: true }, { status: 201 });
    }

    if (section === "agencies" && parts.length === 4 && request.method === "GET") {
      const workspaceId = parts[3];
      const workspace = await getAdminDocument(env, `workspaces/${workspaceId}`);
      if (!workspace) return errorResponse("not_found", "Agency workspace not found.", 404);
      const config = await getAdminDocument(env, `agencyConfig/${workspaceId}`) || ({} as Record<string, any>);
      const users = await allUserRows(env);
      const members = users.filter(u => u.workspaceId === workspaceId);

      const maxSeats = Number((workspace as Record<string, any>).maxSeats) || Number((config as Record<string, any>).maxSeats) || 3;
      const monthlyCostInr = 2500 + Math.max(0, maxSeats - 3) * 150;

      return jsonResponse({
        ...workspace,
        ...config,
        maxSeats,
        monthlyCostInr,
        members
      });
    }

    if (section === "agencies" && parts.length === 4 && request.method === "PATCH") {
      const workspaceId = parts[3];
      const workspace = await getAdminDocument(env, `workspaces/${workspaceId}`);
      if (!workspace) return errorResponse("not_found", "Agency workspace not found.", 404);
      const config = await getAdminDocument(env, `agencyConfig/${workspaceId}`) || {};
      
      const input = await request.json() as Record<string, unknown>;
      const changes: Record<string, unknown> = {};
      const configChanges: Record<string, unknown> = {};
      
      if (input.maxSeats !== undefined) {
        const maxSeats = Number(input.maxSeats);
        changes.maxSeats = maxSeats;
        configChanges.maxSeats = maxSeats;
      }
      if (input.brandName !== undefined) {
        changes.brandName = String(input.brandName);
        configChanges.brandName = String(input.brandName);
      }
      if (input.logoUrl !== undefined) configChanges.logoUrl = input.logoUrl ? String(input.logoUrl) : null;
      if (input.brandColor !== undefined) configChanges.brandColor = input.brandColor ? String(input.brandColor) : null;
      if (input.emailFooter !== undefined) configChanges.emailFooter = input.emailFooter ? String(input.emailFooter) : null;
      if (input.suspended !== undefined) configChanges.suspended = Boolean(input.suspended);
      
      const afterWorkspace = await setAdminDocument(env, `workspaces/${workspaceId}`, {
        ...workspace,
        ...changes,
        updatedAt: new Date().toISOString()
      });
      const afterConfig = await setAdminDocument(env, `agencyConfig/${workspaceId}`, {
        ...config,
        ...configChanges,
        updatedAt: new Date().toISOString()
      });

      await recordAdminAudit(env, {
        actorUid: admin.uid,
        actorEmail: admin.email,
        action: "agency.update",
        targetType: "agency",
        targetId: workspaceId,
        before: { workspace, config },
        after: { workspace: afterWorkspace, config: afterConfig }
      });

      return jsonResponse({ ...afterWorkspace, ...afterConfig });
    }

    return errorResponse("not_found", "Admin API route not found.", 404);
  } catch (error) {
    console.error("[admin] request failed:", error instanceof Error ? error.message : error);
    return errorResponse("internal_error", "The administrative request could not be completed.", 500);
  }
}
