import { planEntitlements, type BillingContextResponse, type PlanEntitlements, type PlanId } from "@centralee/shared";

export const PLAN_LABELS: Record<PlanId, string> = {
  free: "Free",
  basic: "Basic",
  operational: "Operational",
  pro: "Pro",
  founder: "Founder Edition",
  agency: "Agency"
};

export const PLAN_COLORS: Record<PlanId, string> = {
  free:        "var(--plan-free, #6b7280)",
  basic:       "var(--plan-basic, #3b82f6)",
  operational: "var(--plan-op, #10b981)",
  pro:         "var(--plan-pro, #8b5cf6)",
  founder:     "var(--plan-founder, #f59e0b)",
  agency:      "var(--plan-agency, #6366f1)"
};

export const FEATURE_LABELS: Partial<Record<keyof BillingContextResponse["entitlements"], string>> = {
  clientManagement:     "CRM, Pipeline & Clients",
  digitalSignatures:    "Digital Signatures & Contracts",
  clientPortals:        "Client Portals",
  meetingScheduling:    "Meeting Scheduling",
  automatedFollowUps:   "Automated Follow-Ups",
  recurringInvoices:    "Recurring Invoices",
  workflowRecipes:      "Workflow Automations",
  advancedWorkflowRecipes: "Advanced Workflow Recipes",
  customBranding:       "Custom Branding",
  advancedReports:      "Advanced Reports",
  collaborators:        "Team Collaborators",
  taskManagement:       "Task Board & Project Views"
};

export function planLabel(planId: PlanId): string {
  return PLAN_LABELS[planId] ?? planId;
}

export function featureLabel(feature: keyof BillingContextResponse["entitlements"]): string {
  return FEATURE_LABELS[feature] ?? feature;
}

export function upgradeUrl(feature?: string, resource?: string): string {
  const params = new URLSearchParams();
  const paidPlans = ["basic", "operational", "pro"] as const;
  const entitlement = feature && feature in planEntitlements.basic ? feature as keyof PlanEntitlements : null;
  const plan = entitlement ? paidPlans.find((planId) => Boolean(planEntitlements[planId][entitlement])) : "basic";
  params.set("plan", plan ?? "basic");
  if (feature) params.set("feature", feature);
  if (resource) params.set("resource", resource);
  return `/pricing${params.size ? `?${params.toString()}` : ""}`;
}
