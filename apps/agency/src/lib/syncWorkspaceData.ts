import { loadStoredSessionSnapshot } from "../auth/sessionSnapshot";
import type { BillingContextResponse } from "@centralee/shared";
import { apiGet } from "./apiClient";
import { saveWorkspaceSnapshot } from "./workspaceSnapshots";

let syncInProgress = false;
let lastSyncTime = 0;
const MIN_SYNC_INTERVAL_MS = 3000;

function activeWorkspaceScope(fallback = "default") {
  const session = loadStoredSessionSnapshot()?.session;
  return session?.workspace?.id ?? session?.user.uid ?? fallback;
}

export async function syncAllWorkspaceData(token: string, workspaceScope = "default") {
  if (!token || syncInProgress) return;
  const session = loadStoredSessionSnapshot()?.session;
  if (!session || session.profile?.onboardingStatus !== "complete") return;
  if (Date.now() - lastSyncTime < MIN_SYNC_INTERVAL_MS) return;

  syncInProgress = true;
  lastSyncTime = Date.now();
  const scope = workspaceScope === "default" ? activeWorkspaceScope(workspaceScope) : workspaceScope;

  try {
    const billing = await apiGet<BillingContextResponse>("/v1/billing/context", token);
    const endpoints: string[] = [
      "/v1/dashboard",
      "/v1/notifications",
      "/v1/proposals",
      "/v1/projects",
      "/v1/invoices",
      "/v1/settings"
    ];
    if (billing.entitlements.meetingScheduling) endpoints.push("/v1/meetings");
    if (billing.entitlements.clientManagement) endpoints.push(
      "/v1/crm",
      "/v1/clients",
      "/v1/lead-sources",
      "/v1/leads",
      "/v1/pipeline",
      "/v1/pipeline/performance",
      "/v1/money",
      "/v1/money/entries",
      "/v1/money/accounts",
      "/v1/money/journal-entries"
    );
    if (billing.entitlements.digitalSignatures) endpoints.push("/v1/contracts");

    const settled = await Promise.allSettled(endpoints.map(async (path) => [path, await apiGet<unknown>(path, token)] as const));
    const data = new Map<string, unknown>();
    for (const result of settled) {
      if (result.status === "fulfilled") data.set(result.value[0], result.value[1]);
    }

    const value = <T,>(path: string, fallback: T): T => (data.get(path) as T | undefined) ?? fallback;
    const clients = value<{ items?: unknown[] }>("/v1/clients", { items: [] });
    const leads = value<unknown[]>("/v1/leads", []);
    const sources = value<unknown[]>("/v1/lead-sources", []);
    const projects = value<unknown[]>("/v1/projects", []);
    const proposals = value<unknown[]>("/v1/proposals", []);
    const contracts = value<unknown[]>("/v1/contracts", []);
    const invoices = value<unknown[]>("/v1/invoices", []);
    const meetings = value<Array<{ status?: string; requestedStartAt?: string }>>("/v1/meetings", []);

    for (const [path, endpointData] of data) {
      saveWorkspaceSnapshot(scope, `endpoint:${path}`, endpointData);
    }

    if (data.has("/v1/dashboard")) saveWorkspaceSnapshot(scope, "dashboard-page-v3", {
      dashboard: value("/v1/dashboard", {}),
      notifications: meetings.filter((meeting) => meeting.status === "pending").sort((left, right) => (left.requestedStartAt ?? "").localeCompare(right.requestedStartAt ?? "")),
      tasks: []
    });
    if (data.has("/v1/crm")) saveWorkspaceSnapshot(scope, "crm-page-v2", value("/v1/crm", {}));
    if (data.has("/v1/clients")) saveWorkspaceSnapshot(scope, "clients-page-v1", { summary: clients, sources, leads });
    if (data.has("/v1/leads")) saveWorkspaceSnapshot(scope, "leads-page-v1", { sources, leads });
    if (data.has("/v1/pipeline/performance")) saveWorkspaceSnapshot(scope, "pipeline-page-v2", {
      sources,
      performance: value("/v1/pipeline/performance", {})
    });
    if (data.has("/v1/proposals")) saveWorkspaceSnapshot(scope, "proposals-page-v1", { leads, proposals });
    if (data.has("/v1/projects") && data.has("/v1/clients")) saveWorkspaceSnapshot(scope, "projects-page-v2", {
      clients: clients.items ?? [],
      projects,
      proposals,
      contracts
    });
    if (data.has("/v1/contracts")) saveWorkspaceSnapshot(scope, "contracts-page-v2", {
      contracts,
      clients: clients.items ?? [],
      projects,
      invoices,
      proposals
    });
    if (data.has("/v1/settings") && data.has("/v1/invoices")) saveWorkspaceSnapshot(scope, "invoices-page-v2", {
      settings: value("/v1/settings", {}),
      invoices,
      projects,
      contracts,
      proposals
    });
    if (data.has("/v1/money")) saveWorkspaceSnapshot(scope, "payments-page-v3", {
      summary: value("/v1/money", {}),
      entries: value("/v1/money/entries", []),
      accounts: value("/v1/money/accounts", []),
      journals: value("/v1/money/journal-entries", [])
    });
    if (data.has("/v1/notifications")) saveWorkspaceSnapshot(scope, "notifications-page-v1", value("/v1/notifications", []));
  } finally {
    syncInProgress = false;
  }
}

export function triggerBackgroundSync(token: string | undefined | null, workspaceScope = "default") {
  if (!token) return;
  const scope = workspaceScope === "default" ? activeWorkspaceScope(workspaceScope) : workspaceScope;

  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(() => void syncAllWorkspaceData(token, scope), { timeout: 600 });
  } else {
    setTimeout(() => void syncAllWorkspaceData(token, scope), 100);
  }
}
