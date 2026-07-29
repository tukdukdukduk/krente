import { z } from "zod";

export * from "./auth";
export * from "./billing";
export * from "./agency";

const personNameInputSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[\p{L}\p{M}.'’ -]+$/u, "Use letters, spaces, apostrophes, periods, or hyphens only.");

const emailInputSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .refine((value) => value.split("@")[1]?.includes("."), "Enter a complete email address.");

const phoneInputSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s().-]+$/, "Use numbers and standard phone formatting only.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15 && !/^(0+|1+)$/.test(digits);
  }, "Enter a valid phone number.")
  .transform((value) => `${value.startsWith("+") ? "+" : ""}${value.replace(/\D/g, "")}`);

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
  projectNames: z.array(z.string()).default([]),
  monthlyFeedbackEnabled: z.boolean().default(false),
  projectCompletionFeedbackEnabled: z.boolean().default(false)
});

export const createClientSchema = z.object({
  name: personNameInputSchema,
  companyName: z.string().trim().min(1).optional(),
  email: emailInputSchema.optional(),
  phone: phoneInputSchema.optional(),
  sourceName: z.string().trim().min(1).default("Manual"),
  sourceCostType: z.enum(["free", "paid", "mixed"]).default("free"),
  acquisitionCost: z.number().nonnegative().default(0),
  totalExpectedRevenue: z.number().nonnegative().default(0),
  notes: z.string().trim().optional()
});

export const updateClientSchema = createClientSchema.partial().extend({
  status: z.enum(["lead", "active", "archived"]).optional(),
  monthlyFeedbackEnabled: z.boolean().optional(),
  projectCompletionFeedbackEnabled: z.boolean().optional()
});

export const feedbackTriggerSchema = z.enum(["manual", "monthly", "project_completed"]);
export const feedbackRequestStatusSchema = z.enum(["pending", "sent", "responded", "failed"]);
export const feedbackResponseSchema = z.object({
  rating: z.number().int().min(1).max(5),
  whatWentWell: z.string().trim().min(1).max(4000),
  whatCouldImprove: z.string().trim().max(4000).optional(),
  testimonial: z.string().trim().max(4000).optional(),
  testimonialPermission: z.boolean().default(false),
  submittedAt: z.string().optional()
});
export const feedbackRequestSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  clientName: z.string().min(1),
  projectId: z.string().optional(),
  projectName: z.string().optional(),
  trigger: feedbackTriggerSchema,
  status: feedbackRequestStatusSchema,
  publicToken: z.string().min(20),
  createdAt: z.string(),
  sentAt: z.string().optional(),
  expiresAt: z.string(),
  respondedAt: z.string().optional(),
  error: z.string().optional(),
  response: feedbackResponseSchema.optional()
});
export const createFeedbackRequestSchema = z.object({
  projectId: z.string().trim().min(1).optional()
});
export const feedbackFormFieldTypeSchema = z.enum(["rating", "short_text", "long_text"]);
export const feedbackFormFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(120),
  type: feedbackFormFieldTypeSchema,
  required: z.boolean().default(true)
});
export const feedbackFormSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  fields: z.array(feedbackFormFieldSchema).min(1),
  publicToken: z.string().min(20),
  responseCount: z.number().int().nonnegative().default(0),
  createdAt: z.string(),
  updatedAt: z.string()
});
export const createFeedbackFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  fields: z.array(feedbackFormFieldSchema).min(1).max(20)
});
export const feedbackFormSubmissionSchema = z.object({
  id: z.string().min(1),
  formId: z.string().min(1),
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  answers: z.record(z.union([z.string(), z.number()])),
  submittedAt: z.string()
});
export const submitFeedbackFormSchema = z.object({
  clientId: z.string().trim().min(1).optional(),
  answers: z.record(z.union([z.string(), z.number()]))
});

export const clientQualitySchema = z.enum(["new", "active", "paid"]);
export const projectTaskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export const projectStatusSchema = z.enum(["new", "active", "on_hold", "completed", "archived"]);
export const projectKindSchema = z.enum(["client_linked", "standalone"]);
export const invoiceStatusSchema = z.enum(["draft", "sent", "paid", "overdue", "void"]);
export const invoiceLinkedModeSchema = z.enum(["standalone", "proposal", "project", "contract", "project_and_contract"]);
export const paymentMethodTypeSchema = z.enum(["bank_transfer", "upi", "paypal", "card", "cash", "other"]);
export const proposalStatusSchema = z.enum(["draft", "sent", "accepted", "declined", "archived"]);
export const proposalConversionTaskStatusSchema = z.enum(["none", "open", "completed"]);
export const contractStatusSchema = z.enum(["draft", "ready_to_send", "sent", "viewed", "signed", "voided"]);
export const contractTemplateIdSchema = z.enum(["general_service", "statement_of_work", "retainer", "nda"]);
export const contractLinkedModeSchema = z.enum(["standalone", "proposal", "project", "invoice", "project_and_invoice"]);
export const contractAuditEventTypeSchema = z.enum(["created", "updated", "sent", "viewed", "signed_by_sender", "signed", "voided"]);
export const moneyEntryTypeSchema = z.enum(["income", "payment", "expense", "tax", "write_off", "adjustment"]);
export const accountingAccountTypeSchema = z.enum(["asset", "liability", "equity", "income", "expense"]);
export const meetingStatusSchema = z.enum(["pending", "confirmed", "declined", "auto_declined", "cancelled", "completed"]);
export const notificationTypeSchema = z.enum(["meeting_request", "contract_signed", "proposal_accepted"]);
export const dashboardEventTypeSchema = z.enum([
  "project_deadline",
  "invoice_due",
  "invoice_overdue",
  "invoice_paid",
  "meeting",
  "manual_reminder"
]);
export const dashboardEventStatusSchema = z.enum(["upcoming", "due_today", "overdue", "done"]);
export const dashboardEventPrioritySchema = z.enum(["low", "medium", "high"]);
export const dashboardReminderStatusSchema = z.enum(["open", "done"]);

const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const timeStringSchema = z.string().regex(/^\d{2}:\d{2}$/);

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

export const pipelineSourcePerformanceMoneyItemSchema = z.object({
  sourceId: z.string().min(1),
  sourceName: z.string().min(1),
  amount: z.number().nonnegative()
});

export const pipelineSourcePerformanceMonthSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  spend: z.number().nonnegative(),
  revenueWon: z.number().nonnegative(),
  roas: z.number().nonnegative().nullable()
});

export const pipelineSourcePerformanceRowSchema = z.object({
  sourceId: z.string().min(1),
  sourceName: z.string().min(1),
  category: leadSourceCategorySchema,
  costType: leadSourceCostTypeSchema,
  spend: z.number().nonnegative(),
  revenueWon: z.number().nonnegative(),
  clientsWon: z.number().int().nonnegative(),
  totalPipelineLeads: z.number().int().nonnegative(),
  conversionRate: z.number().nonnegative(),
  roas: z.number().nonnegative().nullable(),
  averageDealValue: z.number().nonnegative().nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  monthlyRoas: z.array(pipelineSourcePerformanceMonthSchema)
});

export const pipelineSourcePerformanceSchema = z.object({
  window: z.object({
    label: z.literal("last_3_months"),
    startMonth: z.string().regex(/^\d{4}-\d{2}$/),
    endMonth: z.string().regex(/^\d{4}-\d{2}$/)
  }),
  totals: z.object({
    totalPipelineLeads: z.number().int().nonnegative(),
    conversionRate: z.number().nonnegative(),
    revenueWon: z.number().nonnegative(),
    bestSourceByRoi: z.string().nullable()
  }),
  spendDistribution: z.array(pipelineSourcePerformanceMoneyItemSchema),
  revenueDistribution: z.array(pipelineSourcePerformanceMoneyItemSchema),
  rows: z.array(pipelineSourcePerformanceRowSchema)
});

export type PipelineSourcePerformance = z.infer<typeof pipelineSourcePerformanceSchema>;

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
  wonAt: z.string().nullable().default(null),
  nextFollowUpAt: z.string().optional(),
  lostReason: z.string().optional(),
  clientId: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createLeadSchema = z.object({
  title: z.string().trim().min(1),
  contactName: personNameInputSchema.optional(),
  email: emailInputSchema.optional(),
  phone: phoneInputSchema.optional(),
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

export const leadClientConversionSchema = z.object({
  lead: leadSchema,
  client: clientSchema
});

export const clientSummaryItemSchema = clientSchema.extend({
  sourceName: z.string().default("Unknown"),
  sourceCostType: leadSourceCostTypeSchema.default("free"),
  acquisitionCost: z.number().nonnegative().default(0),
  totalExpectedRevenue: z.number().nonnegative().default(0),
  totalPaid: z.number().nonnegative().default(0),
  totalOutstanding: z.number().nonnegative().default(0),
  quality: clientQualitySchema.default("new")
});

export const clientRevenueMixItemSchema = z.object({
  clientId: z.string().min(1),
  clientName: z.string().min(1),
  value: z.number().nonnegative()
});

export const clientSummarySchema = z.object({
  items: z.array(clientSummaryItemSchema),
  totals: z.object({
    totalClients: z.number().int().nonnegative(),
    totalExpectedRevenue: z.number().nonnegative(),
    totalPaid: z.number().nonnegative(),
    totalOutstanding: z.number().nonnegative()
  }),
  revenueMix: z.array(clientRevenueMixItemSchema)
});

export const projectSubtaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  status: projectTaskStatusSchema.default("todo"),
  estimatedHours: z.number().nonnegative().default(0),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
});

export const createProjectSubtaskSchema = z.object({
  title: z.string().trim().min(1),
  estimatedHours: z.number().nonnegative().default(0),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
});

export const updateProjectSubtaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  status: projectTaskStatusSchema.optional(),
  estimatedHours: z.number().nonnegative().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()
});

export const projectTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  status: projectTaskStatusSchema.default("todo"),
  estimatedHours: z.number().nonnegative().default(0),
  subtasks: z.array(projectSubtaskSchema).default([]),
  /** Optional due date for timeline / Gantt views (YYYY-MM-DD). */
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Phase label (e.g. "Design", "Development", "Review"). */
  phase: z.string().trim().optional(),
  /** Task priority level. */
  priority: taskPrioritySchema.default("medium"),
  /** IDs of tasks that must be completed before this one can start. */
  dependsOnTaskIds: z.array(z.string()).default([]),
  /** Free-text assignee label (for future collaborator support). */
  assignedTo: z.string().trim().optional()
});

export const createProjectTaskSchema = z.object({
  title: z.string().trim().min(1),
  estimatedHours: z.number().nonnegative().default(0),
  subtasks: z.array(createProjectSubtaskSchema).default([]),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  phase: z.string().trim().optional(),
  priority: taskPrioritySchema.default("medium"),
  dependsOnTaskIds: z.array(z.string()).default([]),
  assignedTo: z.string().trim().optional()
});

export const updateProjectTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  status: projectTaskStatusSchema.optional(),
  estimatedHours: z.number().nonnegative().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  phase: z.string().trim().nullable().optional(),
  priority: taskPrioritySchema.optional(),
  dependsOnTaskIds: z.array(z.string()).optional(),
  assignedTo: z.string().trim().nullable().optional()
});

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  clientId: z.string().optional(),
  proposalId: z.string().optional(),
  contractId: z.string().optional(),
  clientName: z.string().optional(),
  kind: projectKindSchema.default("standalone"),
  worth: z.number().nonnegative().default(0),
  currency: z.string().length(3).default("INR"),
  dueDate: dateStringSchema.optional(),
  estimatedHours: z.number().nonnegative().default(0),
  status: projectStatusSchema.default("new"),
  description: z.string().optional(),
  tasks: z.array(projectTaskSchema).default([]),
  linkedContractCount: z.number().int().nonnegative().default(0),
  linkedInvoiceCount: z.number().int().nonnegative().default(0),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

const projectInputSchema = z.object({
  name: z.string().trim().min(1),
  clientId: z.string().trim().min(1).optional(),
  proposalId: z.string().trim().min(1).optional(),
  contractId: z.string().trim().min(1).optional(),
  kind: projectKindSchema.default("standalone"),
  worth: z.number().nonnegative().default(0),
  currency: z.string().trim().length(3).default("INR"),
  dueDate: dateStringSchema.optional(),
  estimatedHours: z.number().nonnegative().default(0),
  description: z.string().trim().optional(),
  tasks: z.array(createProjectTaskSchema).default([])
});

export const createProjectSchema = projectInputSchema.superRefine((input, ctx) => {
    if (input.kind === "client_linked" && !input.clientId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Linked projects must reference a client.",
        path: ["clientId"]
      });
    }
  });

export const updateProjectSchema = projectInputSchema
  .partial()
  .extend({
    status: projectStatusSchema.optional()
  })
  .superRefine((input, ctx) => {
    if (input.kind === "client_linked" && input.clientId === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Linked projects must reference a client.",
        path: ["clientId"]
      });
    }
  });

export const paymentMethodSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: paymentMethodTypeSchema.default("other"),
  details: z.string().min(1),
  instructions: z.string().optional()
});

export const meetingAvailabilityDaySchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday"
]);

export const meetingAvailabilityWindowSchema = z
  .object({
    id: z.string().min(1),
    day: meetingAvailabilityDaySchema,
    startTime: timeStringSchema,
    endTime: timeStringSchema
  })
  .superRefine((input, ctx) => {
    if (input.startTime >= input.endTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Meeting availability windows must end after they start.",
        path: ["endTime"]
      });
    }
  });

export const invoicePartySchema = z.object({
  name: z.string().trim().min(1),
  companyName: z.string().trim().optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional()
});

export const invoiceTaxRateSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1),
  rate: z.number().nonnegative()
});

export const invoiceLineItemSchema = z.object({
  id: z.string().min(1),
  description: z.string().trim().min(1),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  total: z.number().nonnegative(),
  sourceProposalLineItemId: z.string().min(1).optional()
});

export const createInvoiceLineItemSchema = invoiceLineItemSchema.omit({ id: true }).extend({
  id: z.string().min(1).optional()
});

export const proposalLineItemSchema = invoiceLineItemSchema;
export const createProposalLineItemSchema = createInvoiceLineItemSchema;

export const proposalQuestionSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1)
});

export const proposalConversionSchema = z
  .object({
    project: z.boolean().default(false),
    contract: z.boolean().default(false),
    invoice: z.boolean().default(false)
  })
  .superRefine((input, ctx) => {
    if (!input.project && !input.contract && !input.invoice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose at least one next step.",
        path: ["project"]
      });
    }
  });

export const proposalSchema = z.object({
  id: z.string().min(1),
  leadId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  title: z.string().min(1),
  status: proposalStatusSchema.default("draft"),
  contactName: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  sourceName: z.string().optional(),
  sourceCostType: leadSourceCostTypeSchema.optional(),
  value: z.number().nonnegative().default(0),
  currency: z.string().length(3).default("INR"),
  scope: z.string().optional(),
  timeline: z.string().optional(),
  terms: z.string().optional(),
  engagementType: z.enum(["one_time", "monthly_retainer"]).default("one_time"),
  serviceCommitment: z.string().optional(),
  startDate: z.string().optional(),
  validUntil: z.string().optional(),
  clientResponsibilities: z.string().optional(),
  revisionPolicy: z.string().optional(),
  cancellationTerms: z.string().optional(),
  communicationCadence: z.string().optional(),
  questions: z.array(proposalQuestionSchema).default([]),
  creatorName: z.string().optional(),
  creatorCentraleeId: z.string().optional(),
  lineItems: z.array(proposalLineItemSchema).default([]),
  publicToken: z.string().min(1).optional(),
  acceptedAt: z.string().datetime().optional(),
  declinedAt: z.string().datetime().optional(),
  conversionTaskStatus: proposalConversionTaskStatusSchema.default("none"),
  conversionSelection: proposalConversionSchema.optional(),
  templateCategory: z.string().optional(),
  signerName: z.string().optional(),
  signerEmail: z.string().optional(),
  signedAt: z.string().optional(),
  typedSignature: z.string().optional(),
  signatureIp: z.string().optional(),
  sentAt: z.string().datetime().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createProposalSchema = proposalSchema.omit({
  id: true,
  status: true,
  lineItems: true,
  publicToken: true,
  acceptedAt: true,
  declinedAt: true,
  conversionTaskStatus: true,
  conversionSelection: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true
}).extend({
  contactName: personNameInputSchema.optional(),
  contactEmail: emailInputSchema.optional(),
  contactPhone: phoneInputSchema.optional(),
  creatorName: personNameInputSchema.optional(),
  status: proposalStatusSchema.default("draft"),
  lineItems: z.array(createProposalLineItemSchema).default([]),
  conversionTaskStatus: proposalConversionTaskStatusSchema.default("none")
});

export const updateProposalSchema = createProposalSchema.partial().extend({
  status: proposalStatusSchema.optional(),
  conversionTaskStatus: proposalConversionTaskStatusSchema.optional(),
  conversionSelection: proposalConversionSchema.optional(),
  acceptedAt: z.string().optional(),
  signerName: z.string().optional(),
  signerEmail: z.string().optional(),
  signedAt: z.string().optional(),
  typedSignature: z.string().optional(),
  signatureIp: z.string().optional()
});

export const publicProposalSignatureSchema = z.object({
  signerName: personNameInputSchema,
  signerEmail: emailInputSchema,
  typedSignature: personNameInputSchema
});

export const invoiceDefaultsSnapshotSchema = z.object({
  invoicePrefix: z.string().trim().min(1).default("INV"),
  defaultDueDays: z.number().int().nonnegative().default(7),
  defaultNotes: z.string().trim().optional(),
  taxRates: z.array(invoiceTaxRateSchema).default([])
});

export const invoiceSettingsSchema = z.object({
  businessName: z.string().trim().optional(),
  contactName: z.string().trim().optional(),
  email: z.union([z.string().email(), z.literal("")]).optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  legalName: z.string().trim().optional(),
  worksSolo: z.boolean().default(false),
  currency: z.string().trim().length(3).default("INR"),
  invoicePrefix: z.string().trim().min(1).default("INV"),
  defaultDueDays: z.number().int().nonnegative().default(7),
  defaultNotes: z.string().trim().optional(),
  taxRates: z.array(invoiceTaxRateSchema).default([]),
  paymentMethods: z.array(paymentMethodSchema).default([]),
  meetingBookingEnabled: z.boolean().default(false),
  meetingAvailability: z.array(meetingAvailabilityWindowSchema).default([])
});

export const updateInvoiceSettingsSchema = invoiceSettingsSchema.partial().extend({
  contactName: z.union([personNameInputSchema, z.literal("")]).optional(),
  email: z.union([emailInputSchema, z.literal("")]).optional(),
  phone: z.union([phoneInputSchema, z.literal("")]).optional()
});

export const meetingNotificationSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  projectName: z.string().min(1),
  projectSlug: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  requestedStartAt: z.string().datetime(),
  requestedEndAt: z.string().datetime(),
  requestedTimezone: z.string().trim().min(1),
  status: meetingStatusSchema.default("pending"),
  googleMeetUrl: z.string().url().optional(),
  reminderSent20m: z.boolean().default(false)
});

export const platformNotificationSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  type: notificationTypeSchema,
  title: z.string().min(1),
  message: z.string().min(1),
  isRead: z.boolean().default(false),
  createdAt: z.string().datetime(),
  linkUrl: z.string().optional(),
  metadata: z.record(z.unknown()).optional()
});

export const createMeetingRequestSchema = z
  .object({
    clientName: personNameInputSchema,
    clientEmail: emailInputSchema,
    requestedStartAt: z.string().datetime(),
    requestedEndAt: z.string().datetime(),
    requestedTimezone: z.string().trim().min(1)
  })
  .superRefine((input, ctx) => {
    const start = new Date(input.requestedStartAt).getTime();
    const end = new Date(input.requestedEndAt).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Meeting requests must end after they start.",
        path: ["requestedEndAt"]
      });
      return;
    }

    const durationMinutes = Math.round((end - start) / 60000);

    if (durationMinutes < 15) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Meeting requests must be at least 15 minutes long.",
        path: ["requestedEndAt"]
      });
    }

    if (durationMinutes > 120) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Meeting requests cannot be longer than 2 hours.",
        path: ["requestedEndAt"]
      });
    }
  });

export const paymentPartSchema = z.object({
  id: z.string(),
  amount: z.number().nonnegative(),
  dueDate: z.string(),
  status: z.enum(["pending", "paid"]).default("pending"),
  title: z.string().optional()
});

export const invoiceSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string().min(1),
  status: invoiceStatusSchema.default("draft"),
  paymentParts: z.array(paymentPartSchema).default([]),
  linkedMode: invoiceLinkedModeSchema.default("standalone"),
  clientId: z.string().min(1).optional(),
  proposalId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  contractId: z.string().min(1).optional(),
  issueDate: dateStringSchema,
  dueDate: dateStringSchema,
  currency: z.string().length(3).default("INR"),
  lineItems: z.array(invoiceLineItemSchema).default([]),
  subtotal: z.number().nonnegative().default(0),
  taxTotal: z.number().nonnegative().default(0),
  discountTotal: z.number().nonnegative().default(0),
  total: z.number().nonnegative().default(0),
  notes: z.string().optional(),
  selectedPaymentMethodIds: z.array(z.string()).default([]),
  recipientSnapshot: invoicePartySchema,
  senderSnapshot: invoicePartySchema,
  paymentMethodsSnapshot: z.array(paymentMethodSchema).default([]),
  defaultsSnapshot: invoiceDefaultsSnapshotSchema.default({}),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  sentAt: z.string().optional(),
  paidAt: z.string().optional(),
  recurrence: z.enum(["none", "monthly", "quarterly", "annual"]).default("none"),
  recurringActive: z.boolean().default(false),
  nextIssueDate: dateStringSchema.optional(),
  recurringSourceId: z.string().min(1).optional()
});

export const createInvoiceSchema = invoiceSchema.omit({
  id: true,
  invoiceNumber: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  sentAt: true,
  paidAt: true
}).extend({
  recipientSnapshot: invoicePartySchema.extend({
    name: personNameInputSchema,
    email: emailInputSchema.optional(),
    phone: phoneInputSchema.optional()
  }),
  senderSnapshot: invoicePartySchema.extend({
    email: emailInputSchema.optional(),
    phone: phoneInputSchema.optional()
  }),
  invoiceNumber: z.string().min(1).optional(),
  status: invoiceStatusSchema.default("draft"),
  lineItems: z.array(createInvoiceLineItemSchema).default([])
});

export const updateInvoiceSchema = createInvoiceSchema.partial().extend({
  status: invoiceStatusSchema.optional()
});

export const contractLinkedSnapshotSchema = z.object({
  clientName: z.string().optional(),
  projectName: z.string().optional(),
  invoiceNumber: z.string().optional(),
  invoiceTotal: z.number().nonnegative().optional(),
  currency: z.string().length(3).optional()
});

export const contractAuditEventSchema = z.object({
  id: z.string().min(1),
  type: contractAuditEventTypeSchema,
  occurredAt: z.string().datetime(),
  actorName: z.string().min(1).optional(),
  actorEmail: z.string().email().optional(),
  ipAddress: z.string().min(1).optional(),
  userAgent: z.string().min(1).optional(),
  previousHash: z.string().min(1).optional(),
  hash: z.string().min(1),
  metadata: z.record(z.unknown()).optional()
});

export const contractSignatureCertificateSchema = z.object({
  signerName: z.string().min(1),
  signerEmail: z.string().email(),
  signedAt: z.string().datetime(),
  ipAddress: z.string().min(1),
  userAgent: z.string().min(1),
  contentHash: z.string(),
  signatureHash: z.string().min(1),
  auditHash: z.string().min(1),
  drawnSignatureBase64: z.string().optional(),
  deviceFingerprint: z.string().optional(),
  typedSignature: z.string().optional()
});

export const contractSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  status: contractStatusSchema.default("draft"),
  templateId: contractTemplateIdSchema,
  linkedMode: contractLinkedModeSchema.default("standalone"),
  clientId: z.string().min(1).optional(),
  proposalId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  invoiceId: z.string().min(1).optional(),
  content: z.string().min(1),
  frozenContent: z.string().min(1).optional(),
  contentHash: z.string().min(1).optional(),
  recipientName: z.string().min(1).optional(),
  recipientEmail: z.string().email().optional(),
  linkedSnapshot: contractLinkedSnapshotSchema.default({}),
  signingTokenHash: z.string().min(1).optional(),
  signingToken: z.string().optional(),
  signingTokenExpiresAt: z.string().datetime().optional(),
  sentAt: z.string().datetime().optional(),
  viewedAt: z.string().datetime().optional(),
  signedAt: z.string().datetime().optional(),
  signatureCertificate: contractSignatureCertificateSchema.optional(),
  senderSignatureCertificate: contractSignatureCertificateSchema.optional(),
  auditTrail: z.array(contractAuditEventSchema).default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const contractSendResponseSchema = z.object({
  contract: contractSchema,
  signingPath: z.string().min(1),
  expiresAt: z.string().datetime()
});

export const createContractSchema = contractSchema.omit({
  id: true,
  status: true,
  frozenContent: true,
  contentHash: true,
  signingTokenHash: true,
  signingTokenExpiresAt: true,
  sentAt: true,
  viewedAt: true,
  signedAt: true,
  signatureCertificate: true,
  senderSignatureCertificate: true,
  auditTrail: true,
  createdAt: true,
  updatedAt: true
}).extend({
  recipientName: personNameInputSchema.optional(),
  recipientEmail: emailInputSchema.optional(),
  status: contractStatusSchema.default("draft")
});

export const updateContractSchema = createContractSchema.partial().extend({
  status: contractStatusSchema.optional()
});

export const publicContractSigningSchema = z.object({
  contractId: z.string().min(1),
  title: z.string().min(1),
  content: z.string().min(1),
  recipientName: z.string().min(1).optional(),
  recipientEmail: z.string().email().optional(),
  senderName: z.string().min(1),
  contentHash: z.string().min(1),
  expiresAt: z.string().datetime(),
  status: contractStatusSchema.optional(),
  signatureCertificate: contractSignatureCertificateSchema.optional(),
  senderSignatureCertificate: contractSignatureCertificateSchema.optional()
});

export const senderContractSigningSchema = z
  .object({
    signerName: personNameInputSchema,
    signerEmail: emailInputSchema,
    typedSignature: personNameInputSchema,
    drawnSignatureBase64: z.string().optional(),
    deviceFingerprint: z.string().optional(),
    consentAccepted: z.boolean()
  })
  .superRefine((input, ctx) => {
    if (!input.consentAccepted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Electronic signature consent must be accepted."
      });
    }
  });

export const publicContractSignatureSchema = z
  .object({
    signerName: personNameInputSchema,
    signerEmail: emailInputSchema,
    typedSignature: personNameInputSchema,
    drawnSignatureBase64: z.string().optional(),
    deviceFingerprint: z.string().optional(),
    consentAccepted: z.boolean()
  })
  .superRefine((input, ctx) => {
    if (!input.consentAccepted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Electronic signature consent must be accepted.",
        path: ["consentAccepted"]
      });
    }
  });

export const moneyEntrySchema = z.object({
  id: z.string().min(1),
  type: moneyEntryTypeSchema,
  amount: z.number().nonnegative(),
  currency: z.string().length(3).default("INR"),
  occurredOn: dateStringSchema,
  description: z.string().min(1),
  clientId: z.string().min(1).optional(),
  leadId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  contractId: z.string().min(1).optional(),
  invoiceId: z.string().min(1).optional(),
  category: z.string().optional(),
  taxRate: z.number().nonnegative().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createMoneyEntrySchema = moneyEntrySchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const accountingAccountSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  type: accountingAccountTypeSchema,
  status: z.enum(["active", "archived"]).default("active")
});

export const createAccountingAccountSchema = accountingAccountSchema.omit({
  id: true,
  status: true
}).extend({
  status: z.enum(["active", "archived"]).default("active")
});

export const journalEntryLineSchema = z.object({
  accountId: z.string().min(1),
  debit: z.number().nonnegative().default(0),
  credit: z.number().nonnegative().default(0),
  description: z.string().optional()
});

export const journalEntrySchema = z.object({
  id: z.string().min(1),
  occurredOn: dateStringSchema,
  memo: z.string().min(1),
  sourceType: z.string().optional(),
  sourceId: z.string().optional(),
  lines: z.array(journalEntryLineSchema).min(2),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createJournalEntrySchema = journalEntrySchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true
}).superRefine((input, ctx) => {
  const debitTotal = input.lines.reduce((sum, line) => sum + line.debit, 0);
  const creditTotal = input.lines.reduce((sum, line) => sum + line.credit, 0);

  if (Math.abs(debitTotal - creditTotal) > 0.000001) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Journal entries must be balanced.",
      path: ["lines"]
    });
  }
});

export const moneySummarySchema = z.object({
  currency: z.string().length(3).default("INR"),
  receivables: z.number().nonnegative(),
  overdue: z.number().nonnegative(),
  paidThisMonth: z.number().nonnegative(),
  expensesThisMonth: z.number().nonnegative(),
  taxLiability: z.number().nonnegative(),
  profitThisMonth: z.number(),
  cashPosition: z.number(),
  forecastPipelineValue: z.number().nonnegative(),
  forecastLeadValue: z.number().nonnegative(),
  accounts: z.array(accountingAccountSchema),
  profitAndLoss: z.object({
    income: z.number().nonnegative(),
    expenses: z.number().nonnegative(),
    netProfit: z.number()
  }),
  balanceSheet: z.object({
    assets: z.number(),
    liabilities: z.number(),
    equity: z.number()
  }),
  cashFlow: z.object({
    inflows: z.number().nonnegative(),
    outflows: z.number().nonnegative(),
    netCashFlow: z.number()
  })
});

export const crmRelationshipSchema = z.object({
  id: z.string().min(1),
  leadId: z.string().min(1).optional(),
  clientId: z.string().min(1).optional(),
  kind: z.enum(["lead", "pipeline", "client"]),
  name: z.string().min(1),
  sourceName: z.string().optional(),
  status: z.string().min(1),
  expectedValue: z.number().nonnegative().default(0),
  paidValue: z.number().nonnegative().default(0),
  outstandingValue: z.number().nonnegative().default(0),
  projectNames: z.array(z.string()).default([])
});

export const crmTimelineEventSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "lead_created",
    "pipeline_updated",
    "client_created",
    "project_created",
    "invoice_created",
    "invoice_paid",
    "contract_sent",
    "contract_signed",
    "payment_recorded",
    "meeting_requested"
  ]),
  title: z.string().min(1),
  occurredAt: z.string(),
  relationshipName: z.string().optional(),
  amount: z.number().nonnegative().optional(),
  sourcePath: z.string().min(1)
});

export const crmSummarySchema = z.object({
  metrics: z.object({
    totalRelationships: z.number().int().nonnegative(),
    activeClients: z.number().int().nonnegative(),
    pipelineValue: z.number().nonnegative(),
    outstandingValue: z.number().nonnegative()
  }),
  relationships: z.array(crmRelationshipSchema),
  timeline: z.array(crmTimelineEventSchema)
});

export const clientWorkspaceSchema = z.object({
  client: clientSummaryItemSchema,
  lead: leadSchema.optional(),
  proposals: z.array(proposalSchema),
  contracts: z.array(contractSchema),
  projects: z.array(projectSchema),
  invoices: z.array(invoiceSchema),
  payments: z.array(moneyEntrySchema),
  meetings: z.array(meetingNotificationSchema)
});

export const dashboardEventSchema = z.object({
  id: z.string().min(1),
  type: dashboardEventTypeSchema,
  title: z.string().min(1),
  date: dateStringSchema,
  status: dashboardEventStatusSchema,
  priority: dashboardEventPrioritySchema,
  sourceLabel: z.string().min(1),
  sourcePath: z.string().min(1),
  sourceId: z.string().min(1).optional(),
  description: z.string().optional()
});

export const dashboardMetricsSchema = z.object({
  activeClients: z.number().int().nonnegative(),
  openInvoices: z.number().int().nonnegative(),
  overdueInvoices: z.number().int().nonnegative(),
  pipelineValue: z.number().nonnegative(),
  upcomingMeetings: z.number().int().nonnegative(),
  dueThisWeek: z.number().int().nonnegative()
});

export const dashboardReminderSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  date: dateStringSchema,
  notes: z.string().trim().optional(),
  status: dashboardReminderStatusSchema.default("open"),
  priority: dashboardEventPrioritySchema.default("medium"),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createDashboardReminderSchema = dashboardReminderSchema.omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true
}).extend({
  status: dashboardReminderStatusSchema.default("open")
});

export const updateDashboardReminderSchema = createDashboardReminderSchema.partial().extend({
  status: dashboardReminderStatusSchema.optional()
});

export const dashboardSummarySchema = z.object({
  metrics: dashboardMetricsSchema,
  urgentItems: z.array(dashboardEventSchema),
  calendarEvents: z.array(dashboardEventSchema),
  upcomingEvents: z.array(dashboardEventSchema),
  manualReminders: z.array(dashboardReminderSchema)
});

export const imageKitSignatureRequestSchema = z.object({
  workspaceId: z.string().min(1),
  context: z.enum(["client-logo", "invoice-attachment", "contract-attachment", "project-file"])
});

export type Client = z.infer<typeof clientSchema>;
export type CreateClient = z.infer<typeof createClientSchema>;
export type UpdateClient = z.infer<typeof updateClientSchema>;
export type FeedbackTrigger = z.infer<typeof feedbackTriggerSchema>;
export type FeedbackRequestStatus = z.infer<typeof feedbackRequestStatusSchema>;
export type FeedbackResponse = z.infer<typeof feedbackResponseSchema>;
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
export type CreateFeedbackRequest = z.infer<typeof createFeedbackRequestSchema>;
export type FeedbackFormFieldType = z.infer<typeof feedbackFormFieldTypeSchema>;
export type FeedbackFormField = z.infer<typeof feedbackFormFieldSchema>;
export type FeedbackForm = z.infer<typeof feedbackFormSchema>;
export type CreateFeedbackForm = z.infer<typeof createFeedbackFormSchema>;
export type FeedbackFormSubmission = z.infer<typeof feedbackFormSubmissionSchema>;
export type SubmitFeedbackForm = z.infer<typeof submitFeedbackFormSchema>;
export type ClientSummaryItem = z.infer<typeof clientSummaryItemSchema>;
export type ClientSummary = z.infer<typeof clientSummarySchema>;
export type ProjectSubtask = z.infer<typeof projectSubtaskSchema>;
export type CreateProjectSubtask = z.infer<typeof createProjectSubtaskSchema>;
export type UpdateProjectSubtask = z.infer<typeof updateProjectSubtaskSchema>;
export type ProjectTask = z.infer<typeof projectTaskSchema>;
export type CreateProjectTask = z.infer<typeof createProjectTaskSchema>;
export type UpdateProjectTask = z.infer<typeof updateProjectTaskSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type Project = z.infer<typeof projectSchema>;
export type CreateProject = z.infer<typeof createProjectSchema>;
export type UpdateProject = z.infer<typeof updateProjectSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type MeetingAvailabilityDay = z.infer<typeof meetingAvailabilityDaySchema>;
export type MeetingAvailabilityWindow = z.infer<typeof meetingAvailabilityWindowSchema>;
export type InvoiceParty = z.infer<typeof invoicePartySchema>;
export type InvoiceTaxRate = z.infer<typeof invoiceTaxRateSchema>;
export type InvoiceLineItem = z.infer<typeof invoiceLineItemSchema>;
export type CreateInvoiceLineItem = z.infer<typeof createInvoiceLineItemSchema>;
export type ProposalLineItem = z.infer<typeof proposalLineItemSchema>;
export type CreateProposalLineItem = z.infer<typeof createProposalLineItemSchema>;
export type ProposalQuestion = z.infer<typeof proposalQuestionSchema>;
export type ProposalConversion = z.infer<typeof proposalConversionSchema>;
export type Proposal = z.infer<typeof proposalSchema>;
export type CreateProposal = z.infer<typeof createProposalSchema>;
export type UpdateProposal = z.infer<typeof updateProposalSchema>;
export type InvoiceDefaultsSnapshot = z.infer<typeof invoiceDefaultsSnapshotSchema>;
export type InvoiceSettings = z.infer<typeof invoiceSettingsSchema>;
export type UpdateInvoiceSettings = z.infer<typeof updateInvoiceSettingsSchema>;
export type MeetingNotification = z.infer<typeof meetingNotificationSchema>;
export type PlatformNotification = z.infer<typeof platformNotificationSchema>;
export type CreateMeetingRequest = z.infer<typeof createMeetingRequestSchema>;
export type DashboardEvent = z.infer<typeof dashboardEventSchema>;
export type DashboardMetrics = z.infer<typeof dashboardMetricsSchema>;
export type DashboardReminder = z.infer<typeof dashboardReminderSchema>;
export type CreateDashboardReminder = z.infer<typeof createDashboardReminderSchema>;
export type UpdateDashboardReminder = z.infer<typeof updateDashboardReminderSchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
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
export type LeadClientConversion = z.infer<typeof leadClientConversionSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type CreateInvoice = z.infer<typeof createInvoiceSchema>;
export type UpdateInvoice = z.infer<typeof updateInvoiceSchema>;
export type ContractAuditEvent = z.infer<typeof contractAuditEventSchema>;
export type Contract = z.infer<typeof contractSchema>;
export type ContractSendResponse = z.infer<typeof contractSendResponseSchema>;
export type CreateContract = z.infer<typeof createContractSchema>;
export type UpdateContract = z.infer<typeof updateContractSchema>;
export type PublicContractSigning = z.infer<typeof publicContractSigningSchema>;
export type SenderContractSigning = z.infer<typeof senderContractSigningSchema>;
export type PublicContractSignature = z.infer<typeof publicContractSignatureSchema>;
export type MoneyEntry = z.infer<typeof moneyEntrySchema>;
export type CreateMoneyEntry = z.infer<typeof createMoneyEntrySchema>;
export type AccountingAccount = z.infer<typeof accountingAccountSchema>;
export type CreateAccountingAccount = z.infer<typeof createAccountingAccountSchema>;
export type JournalEntry = z.infer<typeof journalEntrySchema>;
export type CreateJournalEntry = z.infer<typeof createJournalEntrySchema>;
export type MoneySummary = z.infer<typeof moneySummarySchema>;
export type CrmRelationship = z.infer<typeof crmRelationshipSchema>;
export type CrmTimelineEvent = z.infer<typeof crmTimelineEventSchema>;
export type CrmSummary = z.infer<typeof crmSummarySchema>;
export type ClientWorkspace = z.infer<typeof clientWorkspaceSchema>;
export type ImageKitSignatureRequest = z.infer<typeof imageKitSignatureRequestSchema>;
export { exploreDashboardPreview, exploreCrmPreview, exploreMoneyPreview } from "./explorePreview";
