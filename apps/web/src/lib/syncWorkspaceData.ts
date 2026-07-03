import { apiGet } from "./apiClient";
import { saveWorkspaceSnapshot } from "./workspaceSnapshots";

import { loadStoredSessionSnapshot } from "../auth/sessionSnapshot";

let syncInProgress = false;
let lastSyncTime = 0;
const MIN_SYNC_INTERVAL_MS = 3000; // Throttle background syncs

export async function syncAllWorkspaceData(token: string, workspaceScope = "default") {
  if (!token || syncInProgress) return;
  const session = loadStoredSessionSnapshot()?.session;
  if (!session || session.profile?.onboardingStatus !== "complete") return;
  if (Date.now() - lastSyncTime < MIN_SYNC_INTERVAL_MS) return;

  syncInProgress = true;
  lastSyncTime = Date.now();

  try {
    const endpoints: Array<{ path: string; snapshotName: string }> = [
      { path: "/v1/projects", snapshotName: "projects.v1" },
      { path: "/v1/clients", snapshotName: "clients.v1" },
      { path: "/v1/invoices", snapshotName: "invoices.v1" },
      { path: "/v1/contracts", snapshotName: "contracts.v1" },
      { path: "/v1/leads", snapshotName: "leads.v1" },
      { path: "/v1/pipeline", snapshotName: "pipeline.v1" },
      { path: "/v1/proposals", snapshotName: "proposals.v1" },
      { path: "/v1/crm", snapshotName: "crm.v1" },
      { path: "/v1/dashboard", snapshotName: "dashboard.v1" },
      { path: "/v1/money", snapshotName: "money.v1" },
      { path: "/v1/pipeline/performance", snapshotName: "pipeline-performance.v1" }
    ];

    // Fetch all endpoints in parallel in background
    await Promise.all(
      endpoints.map(async ({ path, snapshotName }) => {
        try {
          const data = await apiGet(path, token);
          saveWorkspaceSnapshot(workspaceScope, snapshotName, data);
        } catch {
          // Ignore individual fetch failure in background sync
        }
      })
    );
  } finally {
    syncInProgress = false;
  }
}

export function triggerBackgroundSync(token: string | undefined | null, workspaceScope = "default") {
  if (!token) return;

  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(() => {
      void syncAllWorkspaceData(token, workspaceScope);
    });
  } else {
    setTimeout(() => {
      void syncAllWorkspaceData(token, workspaceScope);
    }, 100);
  }
}
