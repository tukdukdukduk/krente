import { describe, expect, it } from "vitest";
import {
  clientSchema,
  createMeetingRequestSchema,
  createInvoiceSchema,
  dashboardReminderSchema,
  dashboardSummarySchema,
  dashboardEventSchema,
  imageKitSignatureRequestSchema,
  invoiceSettingsSchema,
  leadSchema,
  leadSourceSchema,
  meetingNotificationSchema,
  projectSchema,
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
