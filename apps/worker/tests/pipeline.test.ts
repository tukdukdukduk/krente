import { describe, expect, it, vi } from "vitest";
import { routeGrowthRequest, routePublicGrowthRequest, type GrowthStore } from "../src/growth/growthRoutes";
import type { Env } from "../src/env";

const env: Env = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  ZEPTOMAIL_API_KEY: "test-zepto-key",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com",
  WORKSPACE_EMAIL_FROM: "app@app.centralee.com",
  GOOGLE_CALENDAR_ID: "calendar@centralee.test"
};

type JsonBody = {
  data?: unknown;
  error?: {
    code: string;
  };
  requestId: string;
};

async function readJson(response: Response) {
  return response.json() as Promise<JsonBody>;
}

function request(path: string, init: RequestInit = {}) {
  return new Request(`https://apifreelancer.centralee.com${path}`, {
    ...init,
    headers: {
      authorization: "Bearer firebase-token",
      "content-type": "application/json",
      ...init.headers
    }
  });
}

function createStore(overrides: Partial<GrowthStore> = {}) {
  return {
    getWorkspaceNotificationRecipient: vi.fn().mockResolvedValue({
      name: "Apoorv",
      email: "freelancer@example.com",
      timezone: "Asia/Kolkata"
    }),
    getPublicProjectPortal: vi.fn(),
    createPublicMeetingRequest: vi.fn(),
    listMeetingNotifications: vi.fn().mockResolvedValue([]),
    listMeetings: vi.fn().mockResolvedValue([]),
    confirmMeeting: vi.fn(),
    declineMeeting: vi.fn(),
    getDashboardSummary: vi.fn().mockResolvedValue({
      metrics: {
        activeClients: 0,
        openInvoices: 0,
        overdueInvoices: 0,
        pipelineValue: 0,
        upcomingMeetings: 0,
        dueThisWeek: 0
      },
      urgentItems: [],
      calendarEvents: [],
      upcomingEvents: [],
      manualReminders: []
    }),
    listDashboardReminders: vi.fn().mockResolvedValue([]),
    createDashboardReminder: vi.fn(),
    updateDashboardReminder: vi.fn(),
    getInvoiceSettings: vi.fn().mockResolvedValue({
      businessName: "",
      currency: "INR",
      invoicePrefix: "INV",
      defaultDueDays: 7,
      paymentMethods: [],
      taxRates: []
    }),
    updateInvoiceSettings: vi.fn(),
    listInvoices: vi.fn().mockResolvedValue([]),
    createInvoice: vi.fn(),
    updateInvoice: vi.fn(),
    listLeadSources: vi.fn().mockResolvedValue([]),
    createLeadSource: vi.fn(),
    updateLeadSource: vi.fn(),
    deleteLeadSource: vi.fn(),
    listSourceSpendPlans: vi.fn().mockResolvedValue([]),
    createSourceSpendPlan: vi.fn(),
    updateSourceSpendPlan: vi.fn(),
    deleteSourceSpendPlan: vi.fn(),
    listSourceSpendSummary: vi.fn(),
    listClients: vi.fn().mockResolvedValue({ items: [], totals: { totalClients: 0, totalExpectedRevenue: 0, totalPaid: 0, totalOutstanding: 0 }, revenueMix: [] }),
    listProjects: vi.fn().mockResolvedValue([]),
    listLeads: vi.fn().mockResolvedValue([]),
    createProject: vi.fn(),
    createLead: vi.fn(),
    updateLead: vi.fn(),
    deleteLead: vi.fn(),
    promoteLeadToPipeline: vi.fn(),
    listPipeline: vi.fn().mockResolvedValue([]),
    updatePipelineLead: vi.fn(),
    convertLeadToClient: vi.fn(),
    ...overrides
  } satisfies GrowthStore;
}

const authDependencies = {
  verifyFirebaseToken: vi.fn().mockResolvedValue({
    uid: "uid_123",
    email: "freelancer@example.com",
    emailVerified: true
  }),
  authStore: {
    getProfile: vi.fn().mockResolvedValue({
      onboardingStatus: "complete",
      username: "apoorvdesigns"
    })
  }
};

describe("growth routes", () => {
  it("emails the freelancer when a public meeting request is created", async () => {
    const store = createStore({
      createPublicMeetingRequest: vi.fn().mockResolvedValue({
        id: "meeting_1",
        projectId: "project_1",
        projectName: "Orbit Site",
        projectSlug: "orbit-site",
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T11:00:00.000Z",
        requestedTimezone: "Asia/Kolkata",
        status: "pending"
      })
    });
    const sendMeetingEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routePublicGrowthRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/projects/apoorvdesigns/orbit-site/meetings", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          clientName: "Client X",
          clientEmail: "client@example.com",
          requestedStartAt: "2026-07-01T10:00:00.000Z",
          requestedEndAt: "2026-07-01T11:00:00.000Z",
          requestedTimezone: "Asia/Kolkata"
        })
      }),
      env,
      { store, sendMeetingEmail }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual(expect.objectContaining({ id: "meeting_1", status: "pending" }));
    expect(sendMeetingEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        kind: "meeting_request",
        to: "freelancer@example.com",
        subject: expect.stringContaining("Orbit Site")
      })
    );
  });

  it("lists pending meeting notifications for freelancer approvals", async () => {
    const store = createStore({
      listMeetingNotifications: vi.fn().mockResolvedValue([
        {
          id: "meeting_1",
          projectId: "project_1",
          projectName: "Orbit Site",
          projectSlug: "orbit-site",
          clientName: "Client X",
          clientEmail: "client@example.com",
          requestedStartAt: "2026-07-01T10:00:00.000Z",
          requestedEndAt: "2026-07-01T11:00:00.000Z",
          requestedTimezone: "Asia/Kolkata",
          status: "pending"
        }
      ])
    });

    const response = await routeGrowthRequest(request("/v1/notifications"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual([
      expect.objectContaining({
        id: "meeting_1",
        status: "pending",
        projectName: "Orbit Site"
      })
    ]);
  });

  it("confirms a meeting request through the authenticated meeting route", async () => {
    const store = createStore({
      listMeetings: vi.fn().mockResolvedValue([
        {
          id: "meeting_1",
          projectId: "project_1",
          projectName: "Orbit Site",
          projectSlug: "orbit-site",
          clientName: "Client X",
          clientEmail: "client@example.com",
          requestedStartAt: "2026-07-01T10:00:00.000Z",
          requestedEndAt: "2026-07-01T11:00:00.000Z",
          requestedTimezone: "Asia/Kolkata",
          status: "pending"
        }
      ]),
      confirmMeeting: vi.fn().mockResolvedValue({
        confirmed: {
          id: "meeting_1",
          projectId: "project_1",
          projectName: "Orbit Site",
          projectSlug: "orbit-site",
          clientName: "Client X",
          clientEmail: "client@example.com",
          requestedStartAt: "2026-07-01T10:00:00.000Z",
          requestedEndAt: "2026-07-01T11:00:00.000Z",
          requestedTimezone: "Asia/Kolkata",
          status: "confirmed",
          googleMeetUrl: "https://meet.google.com/test-room"
        },
        autoDeclined: [
          {
            id: "meeting_2",
            projectId: "project_1",
            projectName: "Orbit Site",
            projectSlug: "orbit-site",
            clientName: "Client Y",
            clientEmail: "client-y@example.com",
            requestedStartAt: "2026-07-01T10:15:00.000Z",
            requestedEndAt: "2026-07-01T11:15:00.000Z",
            requestedTimezone: "Asia/Kolkata",
            status: "auto_declined"
          }
        ]
      })
    });
    const createCalendarMeeting = vi.fn().mockResolvedValue({
      calendarEventId: "event_1",
      calendarHtmlLink: "https://calendar.google.com/calendar/event?eid=test",
      meetUrl: "https://meet.google.com/test-room"
    });
    const sendMeetingEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routeGrowthRequest(request("/v1/meetings/meeting_1/confirm", { method: "POST" }), env, {
      ...authDependencies,
      store,
      createCalendarMeeting,
      sendMeetingEmail
    });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual(
      expect.objectContaining({
        id: "meeting_1",
        status: "confirmed",
        googleMeetUrl: "https://meet.google.com/test-room"
      })
    );
    expect(createCalendarMeeting).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        projectName: "Orbit Site",
        freelancerEmail: "freelancer@example.com",
        clientEmail: "client@example.com"
      })
    );
    expect(store.confirmMeeting).toHaveBeenCalledWith("apoorvdesigns", "meeting_1", "uid_123", "https://meet.google.com/test-room");
    expect(sendMeetingEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        kind: "meeting_confirmed",
        to: "client@example.com",
        meetUrl: "https://meet.google.com/test-room"
      })
    );
    expect(sendMeetingEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        kind: "meeting_confirmed",
        to: "freelancer@example.com",
        meetUrl: "https://meet.google.com/test-room"
      })
    );
    expect(sendMeetingEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        kind: "meeting_auto_declined",
        to: "client-y@example.com"
      })
    );
  });

  it("emails the client when a freelancer declines a meeting", async () => {
    const store = createStore({
      declineMeeting: vi.fn().mockResolvedValue({
        id: "meeting_1",
        projectId: "project_1",
        projectName: "Orbit Site",
        projectSlug: "orbit-site",
        clientName: "Client X",
        clientEmail: "client@example.com",
        requestedStartAt: "2026-07-01T10:00:00.000Z",
        requestedEndAt: "2026-07-01T11:00:00.000Z",
        requestedTimezone: "Asia/Kolkata",
        status: "declined"
      })
    });
    const sendMeetingEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routeGrowthRequest(request("/v1/meetings/meeting_1/decline", { method: "POST" }), env, {
      ...authDependencies,
      store,
      sendMeetingEmail
    });

    expect(response.status).toBe(200);
    expect(sendMeetingEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        kind: "meeting_declined",
        to: "client@example.com"
      })
    );
  });

  it("creates lead sources with paid or unpaid acquisition metadata", async () => {
    const store = createStore({
      createLeadSource: vi.fn().mockResolvedValue({
        id: "source_1",
        name: "Facebook",
        category: "social",
        costType: "paid",
        status: "active"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources", {
        method: "POST",
        body: JSON.stringify({ name: "Facebook", category: "social", costType: "paid" })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ name: "Facebook", costType: "paid" });
    expect(store.createLeadSource).toHaveBeenCalledWith("apoorvdesigns", "uid_123", {
      name: "Facebook",
      category: "social",
      costType: "paid",
      defaultCurrency: "INR",
      defaultCost: 0
    });
  });

  it("keeps newly captured leads out of the pipeline until manually promoted", async () => {
    const store = createStore({
      createLead: vi.fn().mockResolvedValue({
        id: "lead_1",
        title: "Website redesign",
        contactName: "Meera",
        sourceId: "source_1",
        sourceName: "Referral",
        sourceCostType: "free",
        pipelineStatus: "not_started",
        pipelineStage: null
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/leads", {
        method: "POST",
        body: JSON.stringify({
          title: "Website redesign",
          contactName: "Meera",
          sourceId: "source_1",
          sourceName: "Referral",
          sourceCostType: "free"
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ pipelineStatus: "not_started", pipelineStage: null });
    expect(store.createLead).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({ title: "Website redesign", sourceCostType: "free" })
    );
  });

  it("manually promotes a lead into the pipeline", async () => {
    const store = createStore({
      promoteLeadToPipeline: vi.fn().mockResolvedValue({
        id: "lead_1",
        title: "Website redesign",
        pipelineStatus: "active",
        pipelineStage: "new"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/leads/lead_1/pipeline", { method: "POST" }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "lead_1", pipelineStatus: "active", pipelineStage: "new" });
    expect(store.promoteLeadToPipeline).toHaveBeenCalledWith("apoorvdesigns", "lead_1", "uid_123");
  });

  it("lists only manually promoted pipeline opportunities", async () => {
    const store = createStore({
      listPipeline: vi.fn().mockResolvedValue([
        {
          id: "lead_1",
          title: "Website redesign",
          pipelineStatus: "active",
          pipelineStage: "proposal"
        }
      ])
    });

    const response = await routeGrowthRequest(request("/v1/pipeline"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual([
      expect.objectContaining({ id: "lead_1", pipelineStage: "proposal" })
    ]);
    expect(store.listPipeline).toHaveBeenCalledWith("apoorvdesigns");
  });

  it("updates pipeline stage independently from lead capture", async () => {
    const store = createStore({
      updatePipelineLead: vi.fn().mockResolvedValue({
        id: "lead_1",
        title: "Website redesign",
        pipelineStatus: "active",
        pipelineStage: "qualified"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/pipeline/lead_1", {
        method: "PATCH",
        body: JSON.stringify({ pipelineStage: "qualified" })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ pipelineStage: "qualified" });
    expect(store.updatePipelineLead).toHaveBeenCalledWith("apoorvdesigns", "lead_1", "uid_123", {
      pipelineStage: "qualified"
    });
  });

  it("converts a won lead into a client record", async () => {
    const store = createStore({
      convertLeadToClient: vi.fn().mockResolvedValue({
        lead: {
          id: "lead_1",
          title: "Website redesign",
          sourceName: "Facebook",
          sourceCostType: "paid",
          value: 50000,
          currency: "INR",
          leadStatus: "closed",
          pipelineStatus: "won",
          pipelineStage: "won",
          clientId: "client_1"
        },
        client: {
          id: "client_1",
          name: "Meera",
          email: "meera@example.com",
          phone: "9999999999",
          status: "active",
          projectNames: []
        }
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/pipeline/lead_1/convert-to-client", {
        method: "POST",
        body: JSON.stringify({})
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      lead: { id: "lead_1", clientId: "client_1" },
      client: { id: "client_1", name: "Meera" }
    });
    expect(store.convertLeadToClient).toHaveBeenCalledWith("apoorvdesigns", "lead_1", "uid_123");
  });

  it("lists client summaries with source-based acquisition cost allocation", async () => {
    const store = createStore({
      listClients: vi.fn().mockResolvedValue({
        items: [
          {
            id: "client_1",
            name: "Client X",
            companyName: "Project X",
            sourceName: "Facebook",
            sourceCostType: "paid",
            acquisitionCost: 250,
            totalExpectedRevenue: 40000,
            totalPaid: 10000,
            totalOutstanding: 30000,
            quality: "active",
            projectNames: ["Project X"],
            status: "active"
          },
          {
            id: "client_2",
            name: "Client Y",
            companyName: "Project Y",
            sourceName: "Facebook",
            sourceCostType: "paid",
            acquisitionCost: 250,
            totalExpectedRevenue: 20000,
            totalPaid: 0,
            totalOutstanding: 20000,
            quality: "new",
            projectNames: ["Project Y"],
            status: "active"
          }
        ],
        totals: {
          totalClients: 2,
          totalExpectedRevenue: 60000,
          totalPaid: 10000,
          totalOutstanding: 50000
        },
        revenueMix: [
          { clientId: "client_1", clientName: "Client X", value: 40000 },
          { clientId: "client_2", clientName: "Client Y", value: 20000 }
        ]
      })
    });

    const response = await routeGrowthRequest(request("/v1/clients"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      items: [
        expect.objectContaining({ id: "client_1", acquisitionCost: 250 }),
        expect.objectContaining({ id: "client_2", acquisitionCost: 250 })
      ],
      totals: expect.objectContaining({ totalClients: 2, totalOutstanding: 50000 })
    });
    expect(store.listClients).toHaveBeenCalledWith("apoorvdesigns");
  });

  it("creates projects with tasks and subtasks", async () => {
    const store = createStore({
      createProject: vi.fn().mockResolvedValue({
        id: "project_1",
        name: "Website build",
        kind: "client_linked",
        clientId: "client_1",
        clientName: "Client X",
        worth: 40000,
        currency: "INR",
        estimatedHours: 30,
        status: "new",
        tasks: [
          {
            id: "task_1",
            title: "Design homepage",
            status: "todo",
            estimatedHours: 8,
            subtasks: [
              {
                id: "subtask_1",
                title: "Hero section",
                status: "todo",
                estimatedHours: 3
              }
            ]
          }
        ]
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/projects", {
        method: "POST",
        body: JSON.stringify({
          name: "Website build",
          kind: "client_linked",
          clientId: "client_1",
          worth: 40000,
          estimatedHours: 30,
          tasks: [
            {
              title: "Design homepage",
              estimatedHours: 8,
              subtasks: [
                {
                  title: "Hero section",
                  estimatedHours: 3
                }
              ]
            }
          ]
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      id: "project_1",
      name: "Website build",
      tasks: [expect.objectContaining({ title: "Design homepage" })]
    });
    expect(store.createProject).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({
        name: "Website build",
        kind: "client_linked",
        clientId: "client_1"
      })
    );
  });

  it("loads invoice settings with workspace defaults", async () => {
    const store = createStore({
      getInvoiceSettings: vi.fn().mockResolvedValue({
        businessName: "Studio Orbit",
        email: "billing@orbit.test",
        currency: "INR",
        invoicePrefix: "INV",
        defaultDueDays: 7,
        paymentMethods: [],
        taxRates: []
      })
    });

    const response = await routeGrowthRequest(request("/v1/settings"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ businessName: "Studio Orbit", invoicePrefix: "INV" });
    expect(store.getInvoiceSettings).toHaveBeenCalledWith("apoorvdesigns");
  });

  it("saves invoice settings and payment method defaults", async () => {
    const store = createStore({
      updateInvoiceSettings: vi.fn().mockResolvedValue({
        businessName: "Studio Orbit",
        email: "billing@orbit.test",
        currency: "INR",
        invoicePrefix: "ORB",
        defaultDueDays: 14,
        defaultNotes: "Thanks for the project.",
        paymentMethods: [
          {
            id: "pm_upi",
            label: "UPI",
            type: "upi",
            details: "orbit@upi"
          }
        ],
        taxRates: [{ id: "tax_gst", label: "GST", rate: 18 }]
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/settings", {
        method: "PATCH",
        body: JSON.stringify({
          businessName: "Studio Orbit",
          email: "billing@orbit.test",
          currency: "INR",
          invoicePrefix: "ORB",
          defaultDueDays: 14,
          defaultNotes: "Thanks for the project.",
          paymentMethods: [
            {
              id: "pm_upi",
              label: "UPI",
              type: "upi",
              details: "orbit@upi"
            }
          ],
          taxRates: [{ id: "tax_gst", label: "GST", rate: 18 }]
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ invoicePrefix: "ORB", defaultDueDays: 14 });
    expect(store.updateInvoiceSettings).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({
        businessName: "Studio Orbit",
        paymentMethods: [expect.objectContaining({ id: "pm_upi" })]
      })
    );
  });

  it("creates standalone invoices with manual recipient snapshots and chosen payment methods", async () => {
    const store = createStore({
      createInvoice: vi.fn().mockResolvedValue({
        id: "invoice_1",
        invoiceNumber: "INV-0001",
        status: "draft",
        linkedMode: "standalone",
        issueDate: "2026-06-29",
        dueDate: "2026-07-06",
        currency: "INR",
        lineItems: [
          {
            id: "line_1",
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
          email: "meera@sunline.test"
        },
        senderSnapshot: {
          name: "Apoorv",
          companyName: "Studio Orbit",
          email: "billing@orbit.test"
        },
        paymentMethodsSnapshot: [
          {
            id: "pm_upi",
            label: "UPI",
            type: "upi",
            details: "orbit@upi"
          }
        ],
        defaultsSnapshot: {
          invoicePrefix: "INV",
          defaultDueDays: 7,
          defaultNotes: "Thanks for the project.",
          taxRates: []
        }
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/invoices", {
        method: "POST",
        body: JSON.stringify({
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
            email: "meera@sunline.test"
          },
          senderSnapshot: {
            name: "Apoorv",
            companyName: "Studio Orbit",
            email: "billing@orbit.test"
          },
          paymentMethodsSnapshot: [
            {
              id: "pm_upi",
              label: "UPI",
              type: "upi",
              details: "orbit@upi"
            }
          ],
          defaultsSnapshot: {
            invoicePrefix: "INV",
            defaultDueDays: 7,
            defaultNotes: "Thanks for the project.",
            taxRates: []
          }
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      invoiceNumber: "INV-0001",
      recipientSnapshot: { companyName: "Sunline" }
    });
    expect(store.createInvoice).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({
        linkedMode: "standalone",
        selectedPaymentMethodIds: ["pm_upi"],
        recipientSnapshot: expect.objectContaining({ name: "Meera Shah" })
      })
    );
  });

  it("loads a normalized dashboard summary", async () => {
    const store = createStore({
      getDashboardSummary: vi.fn().mockResolvedValue({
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
        manualReminders: []
      })
    });

    const response = await routeGrowthRequest(request("/v1/dashboard"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      metrics: expect.objectContaining({ activeClients: 3, dueThisWeek: 4 }),
      urgentItems: [expect.objectContaining({ type: "invoice_overdue" })]
    });
    expect(store.getDashboardSummary).toHaveBeenCalledWith("apoorvdesigns");
  });

  it("creates manual dashboard reminders", async () => {
    const store = createStore({
      createDashboardReminder: vi.fn().mockResolvedValue({
        id: "reminder_1",
        title: "Follow up on revised quote",
        date: "2026-06-30",
        notes: "Ask about budget approval",
        status: "open",
        priority: "medium"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/dashboard/reminders", {
        method: "POST",
        body: JSON.stringify({
          title: "Follow up on revised quote",
          date: "2026-06-30",
          notes: "Ask about budget approval",
          priority: "medium"
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ title: "Follow up on revised quote", status: "open" });
    expect(store.createDashboardReminder).toHaveBeenCalledWith("apoorvdesigns", "uid_123", {
      title: "Follow up on revised quote",
      date: "2026-06-30",
      notes: "Ask about budget approval",
      priority: "medium",
      status: "open"
    });
  });

  it("marks dashboard reminders as done", async () => {
    const store = createStore({
      updateDashboardReminder: vi.fn().mockResolvedValue({
        id: "reminder_1",
        title: "Follow up on revised quote",
        date: "2026-06-30",
        notes: "Ask about budget approval",
        status: "done",
        priority: "medium"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/dashboard/reminders/reminder_1", {
        method: "PATCH",
        body: JSON.stringify({ status: "done" })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "reminder_1", status: "done" });
    expect(store.updateDashboardReminder).toHaveBeenCalledWith("apoorvdesigns", "reminder_1", "uid_123", {
      status: "done"
    });
  });

  it("updates lead classification on the leads page", async () => {
    const store = createStore({
      updateLead: vi.fn().mockResolvedValue({
        id: "lead_1",
        title: "Website redesign",
        leadStatus: "proposal_sent",
        pipelineStatus: "not_started",
        pipelineStage: null
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/leads/lead_1", {
        method: "PATCH",
        body: JSON.stringify({ leadStatus: "proposal_sent" })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ leadStatus: "proposal_sent" });
    expect(store.updateLead).toHaveBeenCalledWith("apoorvdesigns", "lead_1", "uid_123", {
      leadStatus: "proposal_sent"
    });
  });

  it("archives leads when the user deletes them", async () => {
    const store = createStore({
      deleteLead: vi.fn().mockResolvedValue({
        id: "lead_1",
        title: "Website redesign",
        leadStatus: "archived"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/leads/lead_1", { method: "DELETE" }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "lead_1", leadStatus: "archived" });
    expect(store.deleteLead).toHaveBeenCalledWith("apoorvdesigns", "lead_1", "uid_123");
  });

  it("updates lead source metadata", async () => {
    const store = createStore({
      updateLeadSource: vi.fn().mockResolvedValue({
        id: "source_1",
        name: "Facebook Ads",
        category: "ads",
        costType: "paid",
        status: "active"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources/source_1", {
        method: "PATCH",
        body: JSON.stringify({ name: "Facebook Ads", category: "ads", costType: "paid" })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ name: "Facebook Ads", category: "ads", costType: "paid" });
    expect(store.updateLeadSource).toHaveBeenCalledWith("apoorvdesigns", "source_1", "uid_123", {
      name: "Facebook Ads",
      category: "ads",
      costType: "paid"
    });
  });

  it("archives lead sources instead of hard deleting source history", async () => {
    const store = createStore({
      deleteLeadSource: vi.fn().mockResolvedValue({
        id: "source_1",
        name: "Facebook",
        category: "social",
        costType: "paid",
        status: "archived"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources/source_1", { method: "DELETE" }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "source_1", status: "archived" });
    expect(store.deleteLeadSource).toHaveBeenCalledWith("apoorvdesigns", "source_1", "uid_123");
  });

  it("creates daily spend plans for a source", async () => {
    const store = createStore({
      createSourceSpendPlan: vi.fn().mockResolvedValue({
        id: "plan_1",
        sourceId: "source_1",
        frequency: "daily",
        amount: 400,
        currency: "INR",
        startDate: "2026-07-01",
        endDate: "2026-07-31",
        status: "active"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources/source_1/spend-plans", {
        method: "POST",
        body: JSON.stringify({
          frequency: "daily",
          amount: 400,
          currency: "INR",
          startDate: "2026-07-01",
          endDate: "2026-07-31"
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ sourceId: "source_1", frequency: "daily", amount: 400 });
    expect(store.createSourceSpendPlan).toHaveBeenCalledWith("apoorvdesigns", "source_1", "uid_123", {
      frequency: "daily",
      amount: 400,
      currency: "INR",
      startDate: "2026-07-01",
      endDate: "2026-07-31"
    });
  });

  it("returns monthly source spend totals", async () => {
    const store = createStore({
      listSourceSpendSummary: vi.fn().mockResolvedValue({
        month: "2026-07",
        currency: "INR",
        totalPlanned: 12400,
        items: [
          {
            sourceId: "source_1",
            sourceName: "Facebook",
            totalPlanned: 12400,
            activePlans: 1
          }
        ]
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/pipeline/spend-summary?month=2026-07"),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ month: "2026-07", totalPlanned: 12400 });
    expect(store.listSourceSpendSummary).toHaveBeenCalledWith("apoorvdesigns", "2026-07");
  });

  it("updates an existing source spend plan", async () => {
    const store = createStore({
      updateSourceSpendPlan: vi.fn().mockResolvedValue({
        id: "plan_1",
        sourceId: "source_1",
        frequency: "daily",
        amount: 500,
        currency: "INR",
        startDate: "2026-07-01",
        endDate: "2026-07-31",
        status: "active"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources/source_1/spend-plans/plan_1", {
        method: "PATCH",
        body: JSON.stringify({
          frequency: "daily",
          amount: 500,
          currency: "INR",
          startDate: "2026-07-01",
          endDate: "2026-07-31"
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "plan_1", amount: 500 });
    expect(store.updateSourceSpendPlan).toHaveBeenCalledWith("apoorvdesigns", "source_1", "plan_1", "uid_123", {
      frequency: "daily",
      amount: 500,
      currency: "INR",
      startDate: "2026-07-01",
      endDate: "2026-07-31"
    });
  });

  it("archives a source spend plan instead of hard deleting it", async () => {
    const store = createStore({
      deleteSourceSpendPlan: vi.fn().mockResolvedValue({
        id: "plan_1",
        sourceId: "source_1",
        frequency: "daily",
        amount: 400,
        currency: "INR",
        startDate: "2026-07-01",
        endDate: "2026-07-31",
        status: "archived"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/lead-sources/source_1/spend-plans/plan_1", { method: "DELETE" }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({ id: "plan_1", status: "archived" });
    expect(store.deleteSourceSpendPlan).toHaveBeenCalledWith("apoorvdesigns", "source_1", "plan_1", "uid_123");
  });
});
