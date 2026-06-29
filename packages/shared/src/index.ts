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

export const clientQualitySchema = z.enum(["new", "active", "paid"]);
export const projectTaskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const projectStatusSchema = z.enum(["new", "active", "on_hold", "completed", "archived"]);
export const projectKindSchema = z.enum(["client_linked", "standalone"]);
export const invoiceStatusSchema = z.enum(["draft", "sent", "paid", "overdue", "void"]);
export const invoiceLinkedModeSchema = z.enum(["standalone", "project", "contract", "project_and_contract"]);
export const paymentMethodTypeSchema = z.enum(["bank_transfer", "upi", "paypal", "card", "cash", "other"]);
export const meetingStatusSchema = z.enum(["pending", "confirmed", "declined", "auto_declined", "cancelled", "completed"]);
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
  estimatedHours: z.number().nonnegative().default(0)
});

export const createProjectSubtaskSchema = z.object({
  title: z.string().trim().min(1),
  estimatedHours: z.number().nonnegative().default(0)
});

export const projectTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  status: projectTaskStatusSchema.default("todo"),
  estimatedHours: z.number().nonnegative().default(0),
  subtasks: z.array(projectSubtaskSchema).default([])
});

export const createProjectTaskSchema = z.object({
  title: z.string().trim().min(1),
  estimatedHours: z.number().nonnegative().default(0),
  subtasks: z.array(createProjectSubtaskSchema).default([])
});

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  kind: projectKindSchema.default("standalone"),
  worth: z.number().nonnegative().default(0),
  currency: z.string().length(3).default("INR"),
  dueDate: dateStringSchema.optional(),
  estimatedHours: z.number().nonnegative().default(0),
  status: projectStatusSchema.default("new"),
  description: z.string().optional(),
  tasks: z.array(projectTaskSchema).default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const createProjectSchema = z
  .object({
    name: z.string().trim().min(1),
    clientId: z.string().trim().min(1).optional(),
    kind: projectKindSchema.default("standalone"),
    worth: z.number().nonnegative().default(0),
    currency: z.string().trim().length(3).default("INR"),
    dueDate: dateStringSchema.optional(),
    estimatedHours: z.number().nonnegative().default(0),
    description: z.string().trim().optional(),
    tasks: z.array(createProjectTaskSchema).default([])
  })
  .superRefine((input, ctx) => {
    if (input.kind === "client_linked" && !input.clientId) {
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
  total: z.number().nonnegative()
});

export const createInvoiceLineItemSchema = invoiceLineItemSchema.omit({ id: true }).extend({
  id: z.string().min(1).optional()
});

export const invoiceDefaultsSnapshotSchema = z.object({
  invoicePrefix: z.string().trim().min(1).default("INV"),
  defaultDueDays: z.number().int().nonnegative().default(7),
  defaultNotes: z.string().trim().optional(),
  taxRates: z.array(invoiceTaxRateSchema).default([])
});

export const invoiceSettingsSchema = z.object({
  businessName: z.string().trim().min(1).optional(),
  contactName: z.string().trim().optional(),
  email: z.string().email().optional(),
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

export const updateInvoiceSettingsSchema = invoiceSettingsSchema;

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
  googleMeetUrl: z.string().url().optional()
});

export const createMeetingRequestSchema = z
  .object({
    clientName: z.string().trim().min(1),
    clientEmail: z.string().trim().email(),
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

export const invoiceSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string().min(1),
  status: invoiceStatusSchema.default("draft"),
  linkedMode: invoiceLinkedModeSchema.default("standalone"),
  clientId: z.string().min(1).optional(),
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
  paidAt: z.string().optional()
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
  invoiceNumber: z.string().min(1).optional(),
  status: invoiceStatusSchema.default("draft"),
  lineItems: z.array(createInvoiceLineItemSchema).default([])
});

export const updateInvoiceSchema = createInvoiceSchema.partial().extend({
  status: invoiceStatusSchema.optional()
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
export type ClientSummaryItem = z.infer<typeof clientSummaryItemSchema>;
export type ClientSummary = z.infer<typeof clientSummarySchema>;
export type ProjectSubtask = z.infer<typeof projectSubtaskSchema>;
export type CreateProjectSubtask = z.infer<typeof createProjectSubtaskSchema>;
export type ProjectTask = z.infer<typeof projectTaskSchema>;
export type CreateProjectTask = z.infer<typeof createProjectTaskSchema>;
export type Project = z.infer<typeof projectSchema>;
export type CreateProject = z.infer<typeof createProjectSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type MeetingAvailabilityDay = z.infer<typeof meetingAvailabilityDaySchema>;
export type MeetingAvailabilityWindow = z.infer<typeof meetingAvailabilityWindowSchema>;
export type InvoiceParty = z.infer<typeof invoicePartySchema>;
export type InvoiceTaxRate = z.infer<typeof invoiceTaxRateSchema>;
export type InvoiceLineItem = z.infer<typeof invoiceLineItemSchema>;
export type CreateInvoiceLineItem = z.infer<typeof createInvoiceLineItemSchema>;
export type InvoiceDefaultsSnapshot = z.infer<typeof invoiceDefaultsSnapshotSchema>;
export type InvoiceSettings = z.infer<typeof invoiceSettingsSchema>;
export type UpdateInvoiceSettings = z.infer<typeof updateInvoiceSettingsSchema>;
export type MeetingNotification = z.infer<typeof meetingNotificationSchema>;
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
export type ImageKitSignatureRequest = z.infer<typeof imageKitSignatureRequestSchema>;
