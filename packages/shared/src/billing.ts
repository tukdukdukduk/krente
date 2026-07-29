import { z } from "zod";

export const planIds = ["basic", "operational", "pro", "founder", "agency"] as const;
export type PlanId = (typeof planIds)[number];

export type PlanEntitlements = {
  /** CRM, leads, pipeline, and client records (Basic+). */
  clientManagement: boolean;
  activeClients: number | null;
  monthlyDocuments: number | null;
  monthlyClientEmails: number;
  digitalSignatures: boolean;
  clientPortals: boolean;
  meetingScheduling: boolean;
  automatedFollowUps: boolean;
  recurringInvoices: boolean;
  /** Standard workflow recipes (Operational+). */
  workflowRecipes: boolean;
  /** Advanced workflow recipes (Pro, Founder, Agency). */
  advancedWorkflowRecipes: boolean;
  customBranding: boolean;
  advancedReports: boolean;
  collaborators: number;
  /** Kanban board, Gantt timeline, task phases & priorities (Operational+). */
  taskManagement: boolean;
};

export const planEntitlements: Record<PlanId, PlanEntitlements> = {
  basic:       { clientManagement: true,  activeClients: 10,   monthlyDocuments: null, monthlyClientEmails: 50,   digitalSignatures: true,  clientPortals: true,  meetingScheduling: false, automatedFollowUps: false, recurringInvoices: false, workflowRecipes: false, advancedWorkflowRecipes: false, customBranding: false, advancedReports: false, collaborators: 1, taskManagement: false },
  operational: { clientManagement: true,  activeClients: null, monthlyDocuments: null, monthlyClientEmails: 250,  digitalSignatures: true,  clientPortals: true,  meetingScheduling: true,  automatedFollowUps: true,  recurringInvoices: true,  workflowRecipes: true,  advancedWorkflowRecipes: false, customBranding: false, advancedReports: false, collaborators: 1, taskManagement: true  },
  pro:         { clientManagement: true,  activeClients: null, monthlyDocuments: null, monthlyClientEmails: 1000, digitalSignatures: true,  clientPortals: true,  meetingScheduling: true,  automatedFollowUps: true,  recurringInvoices: true,  workflowRecipes: true,  advancedWorkflowRecipes: true,  customBranding: true,  advancedReports: true,  collaborators: 1, taskManagement: true  },
  founder:     { clientManagement: true,  activeClients: null, monthlyDocuments: null, monthlyClientEmails: 1000, digitalSignatures: true,  clientPortals: true,  meetingScheduling: true,  automatedFollowUps: true,  recurringInvoices: true,  workflowRecipes: true,  advancedWorkflowRecipes: true,  customBranding: true,  advancedReports: true,  collaborators: 1, taskManagement: true  },
  agency:      { clientManagement: true,  activeClients: null, monthlyDocuments: null, monthlyClientEmails: 2500, digitalSignatures: true,  clientPortals: true,  meetingScheduling: true,  automatedFollowUps: true,  recurringInvoices: true,  workflowRecipes: true,  advancedWorkflowRecipes: true,  customBranding: true,  advancedReports: true,  collaborators: 5, taskManagement: true  },
};

export function canUse(plan: PlanId, feature: keyof PlanEntitlements) {
  return Boolean(planEntitlements[plan][feature]);
}

// ---------------------------------------------------------------------------
// Shared billing context type (returned by GET /v1/billing/context)
// ---------------------------------------------------------------------------

export type BillingProvider = "razorpay" | "dodo" | "system" | "admin";
export type BillingStatus = "exploring" | "pending" | "trialing" | "active" | "past_due" | "cancelled" | "expired";
export type BillingInterval = "monthly" | "annual" | "lifetime";

export const billingActionTriggerSchema = z.enum(["proposal_follow_up"]);
export type BillingActionTrigger = z.infer<typeof billingActionTriggerSchema>;
export const billingActionIntentStatusSchema = z.enum([
  "created", "checkout_created", "payment_pending", "paid", "fulfilling",
  "fulfilled", "cancelled", "expired", "failed"
]);
export type BillingActionIntentStatus = z.infer<typeof billingActionIntentStatusSchema>;
export const createBillingActionIntentSchema = z.object({
  trigger: billingActionTriggerSchema,
  target: z.object({ proposalId: z.string().min(1) }),
  requestedPlanId: z.enum(["operational", "pro", "founder"]).default("operational"),
  requestedBillingInterval: z.enum(["monthly", "annual"]).default("monthly")
});
export type CreateBillingActionIntent = z.infer<typeof createBillingActionIntentSchema>;

export type BillingUsage = {
  clientEmails: number;
  documents: number;
  activeClients: number;
};

export type BillingLimits = {
  monthlyClientEmails: number | null;
  monthlyDocuments: number | null;
  activeClients: number | null;
};

export type BillingRemaining = {
  monthlyClientEmails: number | null;
  monthlyDocuments: number | null;
  activeClients: number | null;
};

export type BillingContextResponse = {
  workspaceId: string;
  plan: PlanId;
  status: BillingStatus;
  provider: BillingProvider | null;
  interval: BillingInterval | null;
  billingCountry: string | null;
  entitlements: PlanEntitlements;
  usage: BillingUsage;
  limits: BillingLimits;
  remaining: BillingRemaining;
  founderSeatNumber: number | null;
  canManageBilling: boolean;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  pastDue: boolean;
  hasAccess: boolean;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
  // Seat tracking for agency mode
  seatsUsed?: number;       // current number of active team members
  seatLimit?: number;       // maxSeats set by admin (null = not agency mode)
};

// ---------------------------------------------------------------------------
// Structured entitlement error shapes (mirrors backend JSON)
// ---------------------------------------------------------------------------

export type EntitlementErrorDetails = {
  feature: keyof PlanEntitlements;
  currentPlan: PlanId;
  requiredPlans: PlanId[];
  upgradePath: string;
};

export type QuotaErrorDetails = {
  resource: "clientEmails" | "documents" | "activeClients";
  currentPlan: PlanId;
  used: number;
  limit: number;
  resetsAt: string | null;
  upgradePath: string;
};
