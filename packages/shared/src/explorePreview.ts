import type { CrmSummary, DashboardSummary, MoneySummary } from "./index";

const today = new Date().toISOString().slice(0, 10);

export const exploreDashboardPreview: DashboardSummary = {
  metrics: { activeClients: 8, openInvoices: 3, overdueInvoices: 1, pipelineValue: 185000, upcomingMeetings: 2, dueThisWeek: 2 },
  urgentItems: [{ id: "preview-urgent", type: "invoice_overdue", title: "Example invoice is overdue", date: today, status: "overdue", priority: "high", sourceLabel: "Example data", sourcePath: "/invoices" }],
  calendarEvents: [{ id: "preview-meeting", type: "meeting", title: "Example discovery call", date: today, status: "upcoming", priority: "medium", sourceLabel: "Example data", sourcePath: "/crm" }],
  upcomingEvents: [],
  manualReminders: []
};

export const exploreCrmPreview: CrmSummary = {
  metrics: { totalRelationships: 12, activeClients: 8, pipelineValue: 185000, outstandingValue: 42000 },
  relationships: [
    { id: "preview-client", kind: "client", name: "Example Studio", status: "active", expectedValue: 96000, paidValue: 78000, outstandingValue: 18000, projectNames: ["Brand refresh"] },
    { id: "preview-lead", kind: "lead", name: "Example Ventures", status: "qualified", expectedValue: 125000, paidValue: 0, outstandingValue: 0, projectNames: [] },
    { id: "preview-pipeline", kind: "pipeline", name: "Example Labs", status: "proposal", expectedValue: 60000, paidValue: 0, outstandingValue: 0, projectNames: ["Website build"] }
  ],
  timeline: [{ id: "preview-timeline", type: "client_created", title: "Example Studio added", occurredAt: new Date().toISOString(), relationshipName: "Example Studio", sourcePath: "/crm" }]
};

export const exploreMoneyPreview: MoneySummary = {
  currency: "INR", receivables: 42000, overdue: 12000, paidThisMonth: 78000, expensesThisMonth: 18000, taxLiability: 9000, profitThisMonth: 60000, cashPosition: 124000, forecastPipelineValue: 185000, forecastLeadValue: 125000,
  accounts: [{ id: "preview-bank", code: "1000", name: "Example bank account", type: "asset", status: "active" }],
  profitAndLoss: { income: 78000, expenses: 18000, netProfit: 60000 }, balanceSheet: { assets: 124000, liabilities: 22000, equity: 102000 }, cashFlow: { inflows: 78000, outflows: 18000, netCashFlow: 60000 }
};
