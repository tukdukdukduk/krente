import { z } from "zod";

export * from "./auth";

export const requestIdSchema = z.string().min(1);

export const apiSuccessSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    data,
    requestId: requestIdSchema
  });

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.record(z.unknown()).optional()
  }),
  requestId: requestIdSchema
});

export const clientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  companyName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  status: z.enum(["lead", "active", "archived"]).default("active"),
  projectNames: z.array(z.string()).default([])
});

export const leadSourceCategorySchema = z.enum(["social", "marketplace", "referral", "ads", "organic", "outbound", "other"]);
export const leadSourceCostTypeSchema = z.enum(["free", "paid", "mixed"]);
export const leadSourceStatusSchema = z.enum(["active", "archived"]);
export const sourceSpendFrequencySchema = z.enum(["one_time", "daily", "weekly", "monthly"]);
export const sourceSpendPlanStatusSchema = z.enum(["active", "archived"]);

export const leadSourceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: leadSourceCategorySchema.default("other"),
  costType: leadSourceCostTypeSchema.default("free"),
  defaultCurrency: z.string().length(3).default("INR"),
  defaultCost: z.number().nonnegative().default(0),
  status: leadSourceStatusSchema.default("active"),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createLeadSourceSchema = z.object({
  name: z.string().trim().min(1),
  category: leadSourceCategorySchema.default("other"),
  costType: leadSourceCostTypeSchema.default("free"),
  defaultCurrency: z.string().trim().length(3).default("INR"),
  defaultCost: z.number().nonnegative().default(0)
});

export const updateLeadSourceSchema = createLeadSourceSchema.partial().extend({
  status: leadSourceStatusSchema.optional()
});

export const sourceSpendPlanSchema = z.object({
  id: z.string().min(1),
  sourceId: z.string().min(1),
  frequency: sourceSpendFrequencySchema,
  amount: z.number().nonnegative(),
  currency: z.string().length(3).default("INR"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().optional(),
  status: sourceSpendPlanStatusSchema.default("active"),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createSourceSpendPlanSchema = z.object({
  frequency: sourceSpendFrequencySchema,
  amount: z.number().nonnegative(),
  currency: z.string().trim().length(3).default("INR"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().trim().optional()
});

export const updateSourceSpendPlanSchema = createSourceSpendPlanSchema.partial().extend({
  status: sourceSpendPlanStatusSchema.optional()
});

export const sourceSpendSummaryItemSchema = z.object({
  sourceId: z.string().min(1),
  sourceName: z.string().min(1),
  totalPlanned: z.number().nonnegative(),
  activePlans: z.number().int().nonnegative()
});

export const sourceSpendSummarySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  currency: z.string().length(3).default("INR"),
  totalPlanned: z.number().nonnegative(),
  items: z.array(sourceSpendSummaryItemSchema)
});

export const leadStatusSchema = z.enum(["new", "contacted", "qualified", "proposal_sent", "closed", "lost", "archived"]);
export const pipelineStageSchema = z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]);
export const pipelineStatusSchema = z.enum(["not_started", "active", "won", "lost"]);

export const leadSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  contactName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  sourceId: z.string().optional(),
  sourceName: z.string().min(1),
  sourceCostType: leadSourceCostTypeSchema,
  acquisitionCost: z.number().nonnegative().default(0),
  value: z.number().nonnegative().default(0),
  currency: z.string().length(3).default("INR"),
  notes: z.string().optional(),
  leadStatus: leadStatusSchema.default("new"),
  pipelineStatus: pipelineStatusSchema.default("not_started"),
  pipelineStage: pipelineStageSchema.nullable().default(null),
  enteredPipelineAt: z.string().nullable().default(null),
  nextFollowUpAt: z.string().optional(),
  lostReason: z.string().optional(),
  clientId: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createLeadSchema = z.object({
  title: z.string().trim().min(1),
  contactName: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(1).optional(),
  sourceId: z.string().trim().min(1).optional(),
  sourceName: z.string().trim().min(1),
  sourceCostType: leadSourceCostTypeSchema,
  acquisitionCost: z.number().nonnegative().default(0),
  value: z.number().nonnegative().default(0),
  currency: z.string().trim().length(3).default("INR"),
  notes: z.string().trim().optional(),
  leadStatus: leadStatusSchema.default("new"),
  nextFollowUpAt: z.string().trim().optional()
});

export const updateLeadSchema = createLeadSchema.partial().extend({
  leadStatus: leadStatusSchema.optional(),
  pipelineStatus: pipelineStatusSchema.optional(),
  pipelineStage: pipelineStageSchema.nullable().optional(),
  lostReason: z.string().trim().optional(),
  clientId: z.string().trim().min(1).optional()
});

export const updatePipelineLeadSchema = z.object({
  pipelineStage: pipelineStageSchema.optional(),
  pipelineStatus: z.enum(["active", "won", "lost"]).optional(),
  nextFollowUpAt: z.string().trim().optional(),
  lostReason: z.string().trim().optional()
});

export const invoiceSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientId: z.string().min(1),
  status: z.enum(["draft", "sent", "paid", "overdue", "void"]),
  currency: z.string().length(3).default("INR"),
  total: z.number().nonnegative(),
  paymentMethodIds: z.array(z.string()).default([])
});

export const imageKitSignatureRequestSchema = z.object({
  workspaceId: z.string().min(1),
  context: z.enum(["client-logo", "invoice-attachment", "contract-attachment", "project-file"])
});

export type Client = z.infer<typeof clientSchema>;
export type LeadSource = z.infer<typeof leadSourceSchema>;
export type CreateLeadSource = z.infer<typeof createLeadSourceSchema>;
export type UpdateLeadSource = z.infer<typeof updateLeadSourceSchema>;
export type SourceSpendPlan = z.infer<typeof sourceSpendPlanSchema>;
export type CreateSourceSpendPlan = z.infer<typeof createSourceSpendPlanSchema>;
export type UpdateSourceSpendPlan = z.infer<typeof updateSourceSpendPlanSchema>;
export type SourceSpendSummary = z.infer<typeof sourceSpendSummarySchema>;
export type Lead = z.infer<typeof leadSchema>;
export type CreateLead = z.infer<typeof createLeadSchema>;
export type UpdateLead = z.infer<typeof updateLeadSchema>;
export type UpdatePipelineLead = z.infer<typeof updatePipelineLeadSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type ImageKitSignatureRequest = z.infer<typeof imageKitSignatureRequestSchema>;
