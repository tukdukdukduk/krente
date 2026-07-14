import { planEntitlements } from "@centralee/shared";
import { billingStatusAtPeriodEnd, checkActiveClientQuota, checkDocumentQuota, checkEmailQuota, checkEntitlement, type WorkspaceBillingContext } from "./entitlements";

function context(plan: WorkspaceBillingContext["plan"], usage: Partial<Pick<WorkspaceBillingContext, "usedEmails" | "usedDocuments" | "activeClients">> = {}): WorkspaceBillingContext {
  return {
    workspaceId: "workspace_test",
    plan,
    status: plan === "free" ? "free" : "active",
    provider: plan === "free" ? null : "razorpay",
    interval: plan === "founder" ? "lifetime" : plan === "free" ? null : "monthly",
    billingCountry: "IN",
    entitlements: planEntitlements[plan],
    usedEmails: usage.usedEmails ?? 0,
    usedDocuments: usage.usedDocuments ?? 0,
    activeClients: usage.activeClients ?? 0,
    founderSeatNumber: plan === "founder" ? 1 : null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    pastDue: false
  };
}

export function runEntitlementChecks() {
  const equal = (actual: unknown, expected: unknown, message: string) => {
    if (actual !== expected) throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`);
  };
  equal(checkDocumentQuota(context("free", { usedDocuments: 2 })), undefined, "Free document allowance below limit");
  equal(checkDocumentQuota(context("free", { usedDocuments: 3 }))?.status, 403, "Free document allowance at limit");
  equal(checkDocumentQuota(context("basic", { usedDocuments: 10_000 })), undefined, "Basic document allowance is unlimited");
  equal(checkActiveClientQuota(context("free", { activeClients: 3 }))?.status, 403, "Free client allowance at limit");
  equal(checkActiveClientQuota(context("free", { activeClients: 2 })), undefined, "Free client allowance below limit");
  equal(checkEmailQuota(context("free"))?.status, 403, "Free email delivery is unavailable");
  equal(checkEmailQuota(context("basic", { usedEmails: 49 })), undefined, "Basic email allowance below limit");
  equal(checkEmailQuota(context("basic", { usedEmails: 50 }))?.status, 403, "Basic email allowance at limit");
  equal(checkEntitlement(context("free"), "clientManagement", "CRM")?.status, 403, "Free CRM is unavailable");
  equal(checkEntitlement(context("basic"), "clientManagement", "CRM"), undefined, "Basic CRM is available");
  equal(JSON.stringify(planEntitlements.founder), JSON.stringify(planEntitlements.pro), "Founder matches Pro entitlements");
  equal(billingStatusAtPeriodEnd("active", "basic", "2000-01-01T00:00:00.000Z"), "expired", "Ended one-time access expires");
  equal(billingStatusAtPeriodEnd("active", "founder", "2000-01-01T00:00:00.000Z"), "active", "Founder access never expires");
}
