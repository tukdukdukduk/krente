import { describe, expect, it } from "vitest";
import {
  clientSchema,
  accountingAccountSchema,
  contractAuditEventSchema,
  contractSendResponseSchema,
  contractSchema,
  createJournalEntrySchema,
  createMeetingRequestSchema,
  createInvoiceSchema,
  createMoneyEntrySchema,
  crmSummarySchema,
  dashboardReminderSchema,
  dashboardSummarySchema,
  dashboardEventSchema,
  imageKitSignatureRequestSchema,
  invoiceSettingsSchema,
  publicContractSignatureSchema,
  leadSchema,
  leadSourceSchema,
  moneySummarySchema,
  meetingNotificationSchema,
  proposalConversionSchema,
  proposalSchema,
  projectSchema,
  createProposalSchema,
  sourceSpendPlanSchema
} from "../src/index";

describe("shared schemas", () => {
  it("defaults client records to active with no projects", () => {
    const client = clientSchema.parse({
      id: "client_1",
      name: "Apoorv"
    });

    expect(client.status).toBe("active");
    expect(client.projectNames).toEqual([]);
  });

  it("models lead sources as paid, free, or mixed acquisition channels", () => {
    const source = leadSourceSchema.parse({
      id: "source_1",
      name: "Facebook",
      category: "social",
      costType: "paid"
    });

    expect(source).toMatchObject({
      name: "Facebook",
      category: "social",
      costType: "paid",
      status: "active"
    });
  });

  it("keeps captured leads out of the pipeline by default", () => {
    const lead = leadSchema.parse({
      id: "lead_1",
      title: "Website redesign",
      sourceName: "Referral",
      sourceCostType: "free"
    });

    expect(lead.leadStatus).toBe("new");
    expect(lead.pipelineStatus).toBe("not_started");
    expect(lead.pipelineStage).toBeNull();
  });

  it("models proposals as lead-prefilled drafts with conversion tasks after acceptance", () => {
    const proposal = proposalSchema.parse({
      id: "proposal_1",
      leadId: "lead_1",
      title: "Website redesign proposal",
      contactName: "Meera Shah",
      contactEmail: "meera@example.com",
      sourceName: "Referral",
      sourceCostType: "free",
      value: 50000,
      lineItems: [
        {
          id: "line_1",
          description: "Website redesign",
          quantity: 1,
          unitPrice: 50000,
          total: 50000
        }
      ]
    });

    expect(proposal).toMatchObject({
      status: "draft",
      currency: "INR",
      conversionTaskStatus: "none",
      lineItems: [expect.objectContaining({ description: "Website redesign" })]
    });

    const accepted = proposalSchema.parse({
      ...proposal,
      status: "accepted",
      acceptedAt: "2026-07-01T10:00:00.000Z",
      conversionTaskStatus: "open"
    });

    expect(accepted).toMatchObject({
      status: "accepted",
      conversionTaskStatus: "open"
    });
  });

  it("validates proposal creation and conversion selections", () => {
    const proposal = createProposalSchema.parse({
      leadId: "lead_1",
      title: "Website redesign proposal",
      contactEmail: "meera@example.com",
      scope: "Design and build a new marketing site.",
      timeline: "3 weeks",
      terms: "50% upfront.",
      lineItems: [
        {
          description: "Website redesign",
          quantity: 1,
          unitPrice: 50000,
          total: 50000
        }
      ]
    });

    expect(proposal).toMatchObject({
      leadId: "lead_1",
      currency: "INR",
      lineItems: [expect.objectContaining({ quantity: 1 })]
    });

    expect(proposalConversionSchema.parse({ project: true, contract: false, invoice: true })).toEqual({
      project: true,
      contract: false,
      invoice: true
    });

    expect(() => proposalConversionSchema.parse({ project: false, contract: false, invoice: false })).toThrow(
      /at least one/i
    );
  });

  it("models daily source spend plans with open or bounded dates", () => {
    const plan = sourceSpendPlanSchema.parse({
      id: "plan_1",
      sourceId: "source_1",
      frequency: "daily",
      amount: 400,
      currency: "INR",
      startDate: "2026-07-01",
      endDate: "2026-07-31"
    });

    expect(plan).toMatchObject({
      frequency: "daily",
      amount: 400,
      currency: "INR",
      status: "active"
    });
  });

  it("models projects with tasks and subtasks", () => {
    const project = projectSchema.parse({
      id: "project_1",
      name: "Website build",
      kind: "client_linked",
      clientId: "client_1",
      clientName: "Client X",
      worth: 40000,
      dueDate: "2026-07-12",
      estimatedHours: 30,
      tasks: [
        {
          id: "task_1",
          title: "Design homepage",
          estimatedHours: 8,
          subtasks: [
            {
              id: "subtask_1",
              title: "Hero section",
              estimatedHours: 3
            }
          ]
        }
      ]
    });

    expect(project).toMatchObject({
      status: "new",
      currency: "INR",
      dueDate: "2026-07-12",
      tasks: [
        expect.objectContaining({
          title: "Design homepage",
          status: "todo",
          subtasks: [expect.objectContaining({ title: "Hero section", status: "todo" })]
        })
      ]
    });
  });

  it("accepts documented ImageKit upload contexts", () => {
    expect(
      imageKitSignatureRequestSchema.parse({
        workspaceId: "workspace_1",
        context: "invoice-attachment"
      })
    ).toEqual({
      workspaceId: "workspace_1",
      context: "invoice-attachment"
    });
  });

  it("defaults invoice settings for workspace billing behavior", () => {
    const settings = invoiceSettingsSchema.parse({
      businessName: "Studio Orbit",
      email: "billing@orbit.test",
      meetingBookingEnabled: true,
      meetingAvailability: [
        {
          id: "avail_mon",
          day: "monday",
          startTime: "10:00",
          endTime: "18:00"
        }
      ]
    });

    expect(settings).toMatchObject({
      currency: "INR",
      invoicePrefix: "INV",
      defaultDueDays: 7,
      paymentMethods: [],
      taxRates: [],
      meetingBookingEnabled: true,
      meetingAvailability: [
        expect.objectContaining({
          day: "monday",
          startTime: "10:00",
          endTime: "18:00"
        })
      ]
    });
  });

  it("rejects meeting requests shorter than fifteen minutes or longer than two hours", () => {
    expect(() =>
      createMeetingRequestSchema.parse({
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T10:10:00.000Z",
        requestedTimezone: "Asia/Kolkata"
      })
    ).toThrow(/15 minutes/i);

    expect(() =>
      createMeetingRequestSchema.parse({
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T12:30:00.000Z",
        requestedTimezone: "Asia/Kolkata"
      })
    ).toThrow(/2 hours/i);
  });

  it("models pending meeting notifications for freelancer approvals", () => {
    const notification = meetingNotificationSchema.parse({
      id: "meeting_1",
      projectId: "project_1",
      projectName: "Orbit Site",
      clientName: "Client X",
      clientEmail: "client@example.com",
      requestedStartAt: "2026-07-01T10:00:00.000Z",
      requestedEndAt: "2026-07-01T11:00:00.000Z",
      requestedTimezone: "Asia/Kolkata",
      status: "pending"
    });

    expect(notification).toMatchObject({
      status: "pending",
      projectName: "Orbit Site",
      clientEmail: "client@example.com"
    });
  });

  it("supports standalone invoices with a manual recipient and chosen payment methods", () => {
    const invoice = createInvoiceSchema.parse({
      linkedMode: "standalone",
      issueDate: "2026-06-29",
      dueDate: "2026-07-06",
      lineItems: [
        {
          description: "Landing page design",
          quantity: 1,
          unitPrice: 15000,
          total: 15000
        }
      ],
      subtotal: 15000,
      taxTotal: 0,
      discountTotal: 0,
      total: 15000,
      selectedPaymentMethodIds: ["pm_upi"],
      recipientSnapshot: {
        name: "Meera Shah",
        companyName: "Sunline",
        email: "meera@sunline.test",
        phone: "9999999999",
        address: "Mumbai"
      },
      senderSnapshot: {
        name: "Apoorv",
        companyName: "Studio Orbit",
        email: "billing@orbit.test",
        phone: "8888888888",
        address: "Bengaluru"
      },
      paymentMethodsSnapshot: [
        {
          id: "pm_upi",
          label: "UPI",
          type: "upi",
          details: "apoorv@upi"
        }
      ],
      defaultsSnapshot: {
        invoicePrefix: "INV",
        defaultDueDays: 7,
        defaultNotes: "Thanks for the work."
      }
    });

    expect(invoice).toMatchObject({
      linkedMode: "standalone",
      currency: "INR",
      selectedPaymentMethodIds: ["pm_upi"],
      recipientSnapshot: expect.objectContaining({ companyName: "Sunline" })
    });
  });

  it("models contract audit events with tamper-evident hashes", () => {
    const auditEvent = contractAuditEventSchema.parse({
      id: "audit_1",
      type: "signed",
      occurredAt: "2026-07-01T10:00:00.000Z",
      actorName: "Meera Shah",
      actorEmail: "meera@example.com",
      ipAddress: "203.0.113.10",
      userAgent: "Mozilla/5.0",
      previousHash: "hash_before",
      hash: "hash_after"
    });

    expect(auditEvent).toMatchObject({
      type: "signed",
      ipAddress: "203.0.113.10",
      previousHash: "hash_before",
      hash: "hash_after"
    });
  });

  it("models contract send responses with shareable signing paths", () => {
    const response = contractSendResponseSchema.parse({
      contract: {
        id: "contract_1",
        title: "Service agreement",
        status: "sent",
        templateId: "general_service",
        linkedMode: "standalone",
        content: "Agreement body",
        frozenContent: "Agreement body",
        contentHash: "content_hash",
        recipientEmail: "client@example.com",
        linkedSnapshot: {},
        auditTrail: []
      },
      signingPath: "/contracts/sign/workspace.contract-token",
      expiresAt: "2026-07-08T10:00:00.000Z"
    });

    expect(response.signingPath).toContain("/contracts/sign/");
  });

  it("requires explicit consent and typed signature for public contract signing", () => {
    expect(() =>
      publicContractSignatureSchema.parse({
        signerName: "Meera Shah",
        signerEmail: "meera@example.com",
        typedSignature: "Meera Shah",
        consentAccepted: false
      })
    ).toThrow(/consent/i);

    const signature = publicContractSignatureSchema.parse({
      signerName: "Meera Shah",
      signerEmail: "meera@example.com",
      typedSignature: "Meera Shah",
      consentAccepted: true
    });

    expect(signature.typedSignature).toBe("Meera Shah");
  });

  it("models contracts with frozen signed content and audit certificate data", () => {
    const contract = contractSchema.parse({
      id: "contract_1",
      title: "General service agreement",
      status: "signed",
      templateId: "general_service",
      linkedMode: "standalone",
      content: "Agreement body",
      frozenContent: "Agreement body",
      contentHash: "content_hash",
      recipientName: "Meera Shah",
      recipientEmail: "meera@example.com",
      auditTrail: [
        {
          id: "audit_1",
          type: "signed",
          occurredAt: "2026-07-01T10:00:00.000Z",
          actorName: "Meera Shah",
          actorEmail: "meera@example.com",
          ipAddress: "203.0.113.10",
          userAgent: "Mozilla/5.0",
          previousHash: "sent_hash",
          hash: "signed_hash"
        }
      ],
      signatureCertificate: {
        signerName: "Meera Shah",
        signerEmail: "meera@example.com",
        signedAt: "2026-07-01T10:00:00.000Z",
        ipAddress: "203.0.113.10",
        userAgent: "Mozilla/5.0",
        contentHash: "content_hash",
        signatureHash: "signature_hash",
        auditHash: "signed_hash"
      }
    });

    expect(contract.status).toBe("signed");
    expect(contract.signatureCertificate?.ipAddress).toBe("203.0.113.10");
  });

  it("rejects negative money entries", () => {
    expect(() =>
      createMoneyEntrySchema.parse({
        type: "expense",
        amount: -1,
        currency: "INR",
        occurredOn: "2026-07-01",
        description: "Invalid"
      })
    ).toThrow();
  });

  it("rejects unbalanced journal entries", () => {
    expect(() =>
      createJournalEntrySchema.parse({
        occurredOn: "2026-07-01",
        memo: "Bad journal",
        lines: [
          { accountId: "cash", debit: 1000, credit: 0 },
          { accountId: "sales_revenue", debit: 0, credit: 900 }
        ]
      })
    ).toThrow(/balanced/i);
  });

  it("models accounting accounts and money summaries", () => {
    const account = accountingAccountSchema.parse({
      id: "cash",
      code: "1000",
      name: "Cash",
      type: "asset"
    });
    const summary = moneySummarySchema.parse({
      currency: "INR",
      receivables: 50000,
      overdue: 10000,
      paidThisMonth: 30000,
      expensesThisMonth: 8000,
      taxLiability: 5400,
      profitThisMonth: 22000,
      cashPosition: 30000,
      forecastPipelineValue: 120000,
      forecastLeadValue: 50000,
      accounts: [account],
      profitAndLoss: {
        income: 30000,
        expenses: 8000,
        netProfit: 22000
      },
      balanceSheet: {
        assets: 80000,
        liabilities: 5400,
        equity: 74600
      },
      cashFlow: {
        inflows: 30000,
        outflows: 8000,
        netCashFlow: 22000
      }
    });

    expect(summary.profitAndLoss.netProfit).toBe(22000);
  });

  it("models CRM summaries across relationships and timeline events", () => {
    const crm = crmSummarySchema.parse({
      metrics: {
        totalRelationships: 3,
        activeClients: 1,
        pipelineValue: 70000,
        outstandingValue: 20000
      },
      relationships: [
        {
          id: "client_1",
          kind: "client",
          name: "Meera Shah",
          sourceName: "Referral",
          status: "active",
          expectedValue: 50000,
          paidValue: 30000,
          outstandingValue: 20000,
          projectNames: ["Website build"]
        }
      ],
      timeline: [
        {
          id: "event_1",
          type: "contract_signed",
          title: "Contract signed",
          occurredAt: "2026-07-01T10:00:00.000Z",
          relationshipName: "Meera Shah",
          amount: 50000,
          sourcePath: "/contracts"
        }
      ]
    });

    expect(crm.relationships[0].outstandingValue).toBe(20000);
  });

  it("models dashboard events as normalized calendar items", () => {
    const event = dashboardEventSchema.parse({
      id: "event_1",
      type: "invoice_overdue",
      title: "INV-0004 is overdue",
      date: "2026-06-29",
      status: "overdue",
      priority: "high",
      sourceLabel: "Invoice",
      sourcePath: "/invoices",
      sourceId: "invoice_4"
    });

    expect(event).toMatchObject({
      type: "invoice_overdue",
      priority: "high",
      status: "overdue"
    });
  });

  it("models manual dashboard reminders", () => {
    const reminder = dashboardReminderSchema.parse({
      id: "reminder_1",
      title: "Follow up on revised quote",
      date: "2026-06-30",
      priority: "medium"
    });

    expect(reminder).toMatchObject({
      status: "open",
      priority: "medium"
    });
  });

  it("models dashboard summary payloads", () => {
    const dashboard = dashboardSummarySchema.parse({
      metrics: {
        activeClients: 3,
        openInvoices: 2,
        overdueInvoices: 1,
        pipelineValue: 120000,
        upcomingMeetings: 0,
        dueThisWeek: 4
      },
      urgentItems: [
        {
          id: "event_1",
          type: "invoice_overdue",
          title: "INV-0004 is overdue",
          date: "2026-06-29",
          status: "overdue",
          priority: "high",
          sourceLabel: "Invoice",
          sourcePath: "/invoices"
        }
      ],
      calendarEvents: [],
      upcomingEvents: [],
      manualReminders: [
        {
          id: "reminder_1",
          title: "Follow up on revised quote",
          date: "2026-06-30",
          priority: "medium"
        }
      ]
    });

    expect(dashboard.metrics.dueThisWeek).toBe(4);
    expect(dashboard.manualReminders).toHaveLength(1);
  });
});
