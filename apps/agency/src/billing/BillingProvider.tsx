import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { BillingContextResponse, PlanEntitlements } from "@centralee/shared";
import { apiGet } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";
import { getHostMode } from "../routes/hostMode";

type BillingState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; context: BillingContextResponse }
  | { status: "error"; message: string };

export type UpgradeTarget = {
  feature?: keyof PlanEntitlements;
  featureLabel?: string;
  resource?: string;
  resourceLabel?: string;
  used?: number;
  limit?: number;
  resetsAt?: string | null;
};

type BillingContextValue = {
  state: BillingState;
  context: BillingContextResponse | null;
  can: (feature: keyof PlanEntitlements) => boolean;
  hasEmailQuota: () => boolean;
  refreshBilling: () => void;
  upgradeTarget: UpgradeTarget | null;
  openUpgrade: (target: UpgradeTarget) => void;
  closeUpgrade: () => void;
};

const SESSION_KEY = "centralee_billing_ctx";
const STALE_MS = 5 * 60 * 1000; // 5-min session cache

function loadCached(): BillingContextResponse | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw) as { data: BillingContextResponse; ts: number };
    if (Date.now() - ts > STALE_MS) return null;
    return data;
  } catch {
    return null;
  }
}

function saveCache(ctx: BillingContextResponse) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ data: ctx, ts: Date.now() }));
  } catch { /* ignore quota errors */ }
}

const BillingCtx = createContext<BillingContextValue | null>(null);

export function BillingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BillingState>(() => {
    const cached = loadCached();
    return cached ? { status: "ready", context: cached } : { status: "idle" };
  });
  const [upgradeTarget, setUpgradeTarget] = useState<UpgradeTarget | null>(null);
  const fetchRef = useRef(0);

  const load = useCallback(async () => {
    const token = await firebaseAuth.currentUser?.getIdToken().catch(() => null);
    if (!token) { setState({ status: "idle" }); return; }
    const seq = ++fetchRef.current;
    setState((s) => s.status === "ready" ? s : { status: "loading" });
    try {
      const ctx = await apiGet<BillingContextResponse>("/v1/billing/context", token);
      if (seq !== fetchRef.current) return;
      saveCache(ctx);
      setState({ status: "ready", context: ctx });
    } catch (err) {
      if (seq !== fetchRef.current) return;
      setState({ status: "error", message: err instanceof Error ? err.message : "Could not load billing." });
    }
  }, []);

  // Load on auth state change
  useEffect(() => {
    const unsub = firebaseAuth.onAuthStateChanged((user) => {
      if (user) {
        const cached = loadCached();
        if (cached && cached.workspaceId) {
          setState({ status: "ready", context: cached });
        } else {
          load();
        }
      } else {
        setState({ status: "idle" });
        sessionStorage.removeItem(SESSION_KEY);
      }
    });
    return unsub;
  }, [load]);

  useEffect(() => {
    const openTrialGate = (event: Event) => {
      const details = (event as CustomEvent<Record<string, unknown>>).detail ?? {};
      setUpgradeTarget({ featureLabel: typeof details.actionLabel === "string" ? details.actionLabel : "this action" });
    };
    window.addEventListener("centralee:trial-required", openTrialGate);
    return () => window.removeEventListener("centralee:trial-required", openTrialGate);
  }, []);

  const context = state.status === "ready" ? state.context : null;

  const can = useCallback((feature: keyof PlanEntitlements): boolean => {
    if (getHostMode(window.location.hostname) === "agency") return true;
    if (!context) return true; // optimistic before load
    return Boolean(context.entitlements[feature]);
  }, [context]);

  const hasEmailQuota = useCallback((): boolean => {
    if (getHostMode(window.location.hostname) === "agency") return true;
    if (!context) return true;
    const limit = context.limits.monthlyClientEmails;
    if (limit === null) return true;
    if (limit === 0) return false;
    return context.usage.clientEmails < limit;
  }, [context]);

  const refreshBilling = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    load();
  }, [load]);

  const openUpgrade = useCallback((target: UpgradeTarget) => setUpgradeTarget(target), []);
  const closeUpgrade = useCallback(() => setUpgradeTarget(null), []);

  return (
    <BillingCtx.Provider value={{ state, context, can, hasEmailQuota, refreshBilling, upgradeTarget, openUpgrade, closeUpgrade }}>
      {children}
    </BillingCtx.Provider>
  );
}

export function useBilling() {
  const ctx = useContext(BillingCtx);
  if (!ctx) throw new Error("useBilling must be used inside <BillingProvider>");
  return ctx;
}
