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
    listNotifications: vi.fn().mockResolvedValue([]),
    createNotification: vi.fn(),
    markNotificationRead: vi.fn(),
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
    deleteDashboardReminder: vi.fn(),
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
    getPipelineSourcePerformance: vi.fn(),
    listClients: vi.fn().mockResolvedValue({ items: [], totals: { totalClients: 0, totalExpectedRevenue: 0, totalPaid: 0, totalOutstanding: 0 }, revenueMix: [] }),
    createClient: vi.fn(),
    listProjects: vi.fn().mockResolvedValue([]),
    listLeads: vi.fn().mockResolvedValue([]),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    deleteProject: vi.fn(),
    createLead: vi.fn(),
    updateLead: vi.fn(),
    deleteLead: vi.fn(),
    promoteLeadToPipeline: vi.fn(),
    listPipeline: vi.fn().mockResolvedValue([]),
    updatePipelineLead: vi.fn(),
    convertLeadToClient: vi.fn(),
    listProposals: vi.fn().mockResolvedValue([]),
    createProposal: vi.fn(),
    updateProposal: vi.fn(),
    deleteProposal: vi.fn(),
    convertProposal: vi.fn(),
    getPublicProposal: vi.fn(),
    acceptPublicProposal: vi.fn(),
    declinePublicProposal: vi.fn(),
    listContracts: vi.fn().mockResolvedValue([]),
    createContract: vi.fn(),
    updateContract: vi.fn(),
    deleteContract: vi.fn(),
    sendContract: vi.fn(),
    getPublicContractSigning: vi.fn(),
    signPublicContract: vi.fn(),
    signContractAsSender: vi.fn(),
    getMoneySummary: vi.fn(),
    listMoneyEntries: vi.fn().mockResolvedValue([]),
    createMoneyEntry: vi.fn(),
    listAccountingAccounts: vi.fn().mockResolvedValue([]),
    createAccountingAccount: vi.fn(),
    listJournalEntries: vi.fn().mockResolvedValue([]),
    createJournalEntry: vi.fn(),

    updateClient: vi.fn(),
    deleteClient: vi.fn(),
    deleteInvoice: vi.fn(),
    getCrmSummary: vi.fn(),
    listWorkspaces: vi.fn().mockResolvedValue(["apoorvdesigns"]),
    markMeetingReminderSent: vi.fn(),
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

  it("lists pending notifications for freelancer approvals", async () => {
    const store = createStore({
      listNotifications: vi.fn().mockResolvedValue([
        {
          id: "meeting_1",
          workspaceId: "apoorvdesigns",
          type: "meeting_request",
          title: "Meeting request from Client X",
          message: "For project: Orbit Site",
          isRead: false,
          createdAt: "2026-07-01T10:00:00.000Z",
          linkUrl: "/dashboard",
          metadata: { meetingId: "meeting_1" }
        }
      ])
    });

    const response = await routeGrowthRequest(request("/v1/notifications"), env, { ...authDependencies, store });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual([
      expect.objectContaining({
        id: "meeting_1",
        type: "meeting_request",
        title: "Meeting request from Client X"
      })
    ]);
  });

  it("creates and accepts proposals through authenticated routes", async () => {
    const createdProposal = {
      id: "proposal_1",
      leadId: "lead_1",
      title: "Website redesign proposal",
      status: "draft",
      contactName: "Meera Shah",
      contactEmail: "meera@example.com",
      sourceName: "Referral",
      sourceCostType: "free",
      currency: "INR",
      value: 50000,
      scope: "Design and build the marketing site.",
      timeline: "3 weeks",
      terms: "50% upfront.",
      lineItems: [
        {
          id: "line_1",
          description: "Website redesign",
          quantity: 1,
          unitPrice: 50000,
          total: 50000
        }
      ],
      publicToken: "proposal-token",
      conversionTaskStatus: "none"
    };
    const store = createStore({
      createProposal: vi.fn().mockResolvedValue(createdProposal),
      updateProposal: vi.fn().mockResolvedValue({
        ...createdProposal,
        status: "accepted",
        acceptedAt: "2026-07-01T10:00:00.000Z",
        conversionTaskStatus: "open"
      })
    });

    const createResponse = await routeGrowthRequest(
      request("/v1/proposals", {
        method: "POST",
        body: JSON.stringify({
          leadId: "lead_1",
          title: "Website redesign proposal",
          contactName: "Meera Shah",
          contactEmail: "meera@example.com",
          sourceName: "Referral",
          sourceCostType: "free",
          value: 50000,
          scope: "Design and build the marketing site.",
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
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const createBody = await readJson(createResponse);

    expect(createResponse.status).toBe(200);
    expect(createBody.data).toEqual(expect.objectContaining({ id: "proposal_1", status: "draft" }));
    expect(store.createProposal).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({
        leadId: "lead_1",
        title: "Website redesign proposal"
      })
    );

    const acceptResponse = await routeGrowthRequest(
      request("/v1/proposals/proposal_1", {
        method: "PATCH",
        body: JSON.stringify({ status: "accepted" })
      }),
      env,
      { ...authDependencies, store }
    );
    const acceptBody = await readJson(acceptResponse);

    expect(acceptResponse.status).toBe(200);
    expect(acceptBody.data).toEqual(expect.objectContaining({
      status: "accepted",
      conversionTaskStatus: "open"
    }));
  });

  it("delivers sent proposal public links through the workspace email sender", async () => {
    const sentProposal = {
      id: "proposal_1",
      title: "Website redesign proposal",
      status: "sent",
      contactName: "Meera Shah",
      contactEmail: "meera@example.com",
      currency: "INR",
      value: 50000,
      scope: "Design and build the marketing site.",
      timeline: "3 weeks",
      terms: "50% upfront.",
      lineItems: [],
      publicToken: "proposal-token",
      conversionTaskStatus: "none"
    };
    const store = createStore({
      updateProposal: vi.fn().mockResolvedValue(sentProposal)
    });
    const sendWorkspaceEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routeGrowthRequest(
      request("/v1/proposals/proposal_1", {
        method: "PATCH",
        body: JSON.stringify({ status: "sent" })
      }),
      env,
      { ...authDependencies, store, sendWorkspaceEmail }
    );

    expect(response.status).toBe(200);
    expect(sendWorkspaceEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        to: "meera@example.com",
        subject: expect.stringContaining("Website redesign proposal"),
        html: expect.stringContaining("https://app.centralee.com/proposals/apoorvdesigns/proposal_1/proposal-token"),
        text: expect.stringContaining("https://app.centralee.com/proposals/apoorvdesigns/proposal_1/proposal-token")
      })
    );
  });

  it("lets a client accept a public proposal without creating downstream records", async () => {
    const publicProposal = {
      id: "proposal_1",
      leadId: "lead_1",
      title: "Website redesign proposal",
      status: "sent",
      contactName: "Meera Shah",
      contactEmail: "meera@example.com",
      currency: "INR",
      value: 50000,
      scope: "Design and build the marketing site.",
      timeline: "3 weeks",
      terms: "50% upfront.",
      lineItems: [],
      publicToken: "proposal-token",
      conversionTaskStatus: "none"
    };
    const store = createStore({
      getPublicProposal: vi.fn().mockResolvedValue(publicProposal),
      acceptPublicProposal: vi.fn().mockResolvedValue({
        ...publicProposal,
        status: "accepted",
        acceptedAt: "2026-07-01T10:00:00.000Z",
        conversionTaskStatus: "open"
      })
    });

    const lookupResponse = await routePublicGrowthRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/proposals/apoorvdesigns/proposal_1/proposal-token"),
      env,
      { store }
    );
    const lookupBody = await readJson(lookupResponse);

    expect(lookupResponse.status).toBe(200);
    expect(lookupBody.data).toEqual(expect.objectContaining({
      id: "proposal_1",
      title: "Website redesign proposal"
    }));

    const acceptResponse = await routePublicGrowthRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/proposals/apoorvdesigns/proposal_1/proposal-token/accept", {
        method: "POST",
        headers: { "content-type": "application/json" }
      }),
      env,
      { store }
    );
    const acceptBody = await readJson(acceptResponse);

    expect(acceptResponse.status).toBe(200);
    expect(acceptBody.data).toEqual(expect.objectContaining({
      status: "accepted",
      conversionTaskStatus: "open"
    }));
    expect(store.acceptPublicProposal).toHaveBeenCalledWith("apoorvdesigns", "proposal_1", "proposal-token");
    expect(store.createProject).not.toHaveBeenCalled();
    expect(store.createInvoice).not.toHaveBeenCalled();
  });

  it("stores proposal conversion choices without creating downstream records automatically", async () => {
    const store = createStore({
      convertProposal: vi.fn().mockResolvedValue({
        id: "proposal_1",
        title: "Website redesign proposal",
        status: "accepted",
        currency: "INR",
        value: 50000,
        lineItems: [],
        conversionTaskStatus: "completed",
        conversionSelection: {
          project: true,
          contract: true,
          invoice: false
        }
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/proposals/proposal_1/conversion", {
        method: "POST",
        body: JSON.stringify({
          project: true,
          contract: true,
          invoice: false
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual(expect.objectContaining({
      conversionTaskStatus: "completed",
      conversionSelection: {
        project: true,
        contract: true,
        invoice: false
      }
    }));
    expect(store.createProject).not.toHaveBeenCalled();
    expect(store.createInvoice).not.toHaveBeenCalled();
  });

  it("creates, sends, and publicly signs contracts with IP audit metadata", async () => {
    const createdContract = {
      id: "contract_1",
      title: "General service agreement",
      status: "draft",
      templateId: "general_service",
      linkedMode: "standalone",
      content: "Agreement body",
      recipientName: "Meera Shah",
      recipientEmail: "meera@example.com",
      linkedSnapshot: {},
      auditTrail: []
    };
    const sentContract = {
      ...createdContract,
      status: "sent",
      frozenContent: "Agreement body",
      contentHash: "content_hash",
      signingTokenExpiresAt: "2026-07-08T10:00:00.000Z",
      sentAt: "2026-07-01T10:00:00.000Z",
      auditTrail: [
        {
          id: "audit_sent",
          type: "sent",
          occurredAt: "2026-07-01T10:00:00.000Z",
          actorName: "Apoorv",
          actorEmail: "freelancer@example.com",
          hash: "sent_hash"
        }
      ]
    };
    const signedContract = {
      ...sentContract,
      status: "signed",
      signedAt: "2026-07-01T10:30:00.000Z",
      signatureCertificate: {
        signerName: "Meera Shah",
        signerEmail: "meera@example.com",
        signedAt: "2026-07-01T10:30:00.000Z",
        ipAddress: "203.0.113.10",
        userAgent: "Mozilla/5.0",
        contentHash: "content_hash",
        signatureHash: "signature_hash",
        auditHash: "signed_hash"
      },
      auditTrail: [
        ...sentContract.auditTrail,
        {
          id: "audit_signed",
          type: "signed",
          occurredAt: "2026-07-01T10:30:00.000Z",
          actorName: "Meera Shah",
          actorEmail: "meera@example.com",
          ipAddress: "203.0.113.10",
          userAgent: "Mozilla/5.0",
          previousHash: "sent_hash",
          hash: "signed_hash"
        }
      ]
    };
    const store = createStore({
      createContract: vi.fn().mockResolvedValue(createdContract),
      sendContract: vi.fn().mockResolvedValue({
        contract: sentContract,
        signingPath: "/contracts/sign/apoorvdesigns.signing-token",
        expiresAt: "2026-07-08T10:00:00.000Z"
      }),
      getPublicContractSigning: vi.fn().mockResolvedValue({
        contractId: "contract_1",
        title: "General service agreement",
        content: "Agreement body",
        recipientName: "Meera Shah",
        recipientEmail: "meera@example.com",
        senderName: "Apoorv",
        contentHash: "content_hash",
        expiresAt: "2026-07-08T10:00:00.000Z"
      }),
      signPublicContract: vi.fn().mockResolvedValue(signedContract),
      signContractAsSender: vi.fn()
    });

    const createResponse = await routeGrowthRequest(
      request("/v1/contracts", {
        method: "POST",
        body: JSON.stringify({
          title: "General service agreement",
          templateId: "general_service",
          linkedMode: "standalone",
          content: "Agreement body",
          recipientName: "Meera Shah",
          recipientEmail: "meera@example.com"
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const createBody = await readJson(createResponse);

    expect(createResponse.status).toBe(200);
    expect(createBody.data).toEqual(expect.objectContaining({ id: "contract_1", status: "draft" }));
    expect(store.createContract).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({ title: "General service agreement" })
    );

    const sendResponse = await routeGrowthRequest(
      request("/v1/contracts/contract_1/send", { method: "POST" }),
      env,
      { ...authDependencies, store }
    );
    const sendBody = await readJson(sendResponse);

    expect(sendResponse.status).toBe(200);
    expect(sendBody.data).toEqual(expect.objectContaining({
      contract: expect.objectContaining({ status: "sent", contentHash: "content_hash" }),
      signingPath: "/contracts/sign/apoorvdesigns.signing-token",
      expiresAt: "2026-07-08T10:00:00.000Z"
    }));
    expect(store.sendContract).toHaveBeenCalledWith("apoorvdesigns", "contract_1", "uid_123");

    const publicResponse = await routePublicGrowthRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/contracts/signing-token"),
      env,
      { store }
    );
    const publicBody = await readJson(publicResponse);

    expect(publicResponse.status).toBe(200);
    expect(publicBody.data).toEqual(expect.objectContaining({ contractId: "contract_1", contentHash: "content_hash" }));

    const signResponse = await routePublicGrowthRequest(
      new Request("https://apifreelancer.centralee.com/v1/public/contracts/signing-token/sign", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "cf-connecting-ip": "203.0.113.10",
          "user-agent": "Mozilla/5.0"
        },
        body: JSON.stringify({
          signerName: "Meera Shah",
          signerEmail: "meera@example.com",
          typedSignature: "Meera Shah",
          consentAccepted: true
        })
      }),
      env,
      { store }
    );
    const signBody = await readJson(signResponse);

    expect(signResponse.status).toBe(200);
    expect(signBody.data).toEqual(expect.objectContaining({
      status: "signed",
      signatureCertificate: expect.objectContaining({
        ipAddress: "203.0.113.10",
        userAgent: "Mozilla/5.0"
      })
    }));
    expect(store.signPublicContract).toHaveBeenCalledWith(
      "signing-token",
      expect.objectContaining({ typedSignature: "Meera Shah", consentAccepted: true }),
      expect.objectContaining({ ipAddress: "203.0.113.10", userAgent: "Mozilla/5.0" })
    );
  });

  it("delivers contract signer links through the workspace email sender", async () => {
    const sentContract = {
      id: "contract_1",
      title: "General service agreement",
      status: "sent",
      templateId: "general_service",
      linkedMode: "standalone",
      content: "Agreement body",
      frozenContent: "Agreement body",
      contentHash: "content_hash",
      recipientName: "Meera Shah",
      recipientEmail: "meera@example.com",
      linkedSnapshot: {},
      signingTokenExpiresAt: "2026-07-08T10:00:00.000Z",
      sentAt: "2026-07-01T10:00:00.000Z",
      auditTrail: []
    };
    const store = createStore({
      sendContract: vi.fn().mockResolvedValue({
        contract: sentContract,
        signingPath: "/contracts/sign/apoorvdesigns.signing-token",
        expiresAt: "2026-07-08T10:00:00.000Z"
      })
    });
    const sendWorkspaceEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routeGrowthRequest(
      request("/v1/contracts/contract_1/send", { method: "POST" }),
      env,
      { ...authDependencies, store, sendWorkspaceEmail }
    );

    expect(response.status).toBe(200);
    expect(sendWorkspaceEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        to: "meera@example.com",
        subject: expect.stringContaining("General service agreement"),
        html: expect.stringContaining("https://app.centralee.com/contracts/sign/apoorvdesigns.signing-token"),
        text: expect.stringContaining("https://app.centralee.com/contracts/sign/apoorvdesigns.signing-token")
      })
    );
  });

  it("serves money summaries, manual money entries, balanced journals, and CRM summaries", async () => {
    const store = createStore({
      getMoneySummary: vi.fn().mockResolvedValue({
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
        accounts: [],
        profitAndLoss: { income: 30000, expenses: 8000, netProfit: 22000 },
        balanceSheet: { assets: 80000, liabilities: 5400, equity: 74600 },
        cashFlow: { inflows: 30000, outflows: 8000, netCashFlow: 22000 }
      }),
      createMoneyEntry: vi.fn().mockResolvedValue({
        id: "entry_1",
        type: "expense",
        amount: 8000,
        currency: "INR",
        occurredOn: "2026-07-01",
        description: "Software subscription"
      }),
      createJournalEntry: vi.fn().mockResolvedValue({
        id: "journal_1",
        occurredOn: "2026-07-01",
        memo: "Record software expense",
        lines: [
          { accountId: "operating_expense", debit: 8000, credit: 0 },
          { accountId: "cash", debit: 0, credit: 8000 }
        ]
      }),
      getCrmSummary: vi.fn().mockResolvedValue({
        metrics: {
          totalRelationships: 2,
          activeClients: 1,
          pipelineValue: 120000,
          outstandingValue: 50000
        },
        relationships: [],
        timeline: []
      })
    });

    const moneyResponse = await routeGrowthRequest(request("/v1/money"), env, { ...authDependencies, store });
    const moneyBody = await readJson(moneyResponse);

    expect(moneyResponse.status).toBe(200);
    expect(moneyBody.data).toEqual(expect.objectContaining({ profitThisMonth: 22000, receivables: 50000 }));
    expect(store.getMoneySummary).toHaveBeenCalledWith("apoorvdesigns");

    const moneyEntryResponse = await routeGrowthRequest(
      request("/v1/money/entries", {
        method: "POST",
        body: JSON.stringify({
          type: "expense",
          amount: 8000,
          currency: "INR",
          occurredOn: "2026-07-01",
          description: "Software subscription"
        })
      }),
      env,
      { ...authDependencies, store }
    );

    expect(moneyEntryResponse.status).toBe(200);
    expect(store.createMoneyEntry).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({ type: "expense", amount: 8000 })
    );

    const badJournalResponse = await routeGrowthRequest(
      request("/v1/money/journal-entries", {
        method: "POST",
        body: JSON.stringify({
          occurredOn: "2026-07-01",
          memo: "Bad journal",
          lines: [
            { accountId: "cash", debit: 1000, credit: 0 },
            { accountId: "sales_revenue", debit: 0, credit: 900 }
          ]
        })
      }),
      env,
      { ...authDependencies, store }
    );

    expect(badJournalResponse.status).toBe(400);

    const goodJournalResponse = await routeGrowthRequest(
      request("/v1/money/journal-entries", {
        method: "POST",
        body: JSON.stringify({
          occurredOn: "2026-07-01",
          memo: "Record software expense",
          lines: [
            { accountId: "operating_expense", debit: 8000, credit: 0 },
            { accountId: "cash", debit: 0, credit: 8000 }
          ]
        })
      }),
      env,
      { ...authDependencies, store }
    );

    expect(goodJournalResponse.status).toBe(200);
    expect(store.createJournalEntry).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({ memo: "Record software expense" })
    );

    const crmResponse = await routeGrowthRequest(request("/v1/crm"), env, { ...authDependencies, store });
    const crmBody = await readJson(crmResponse);

    expect(crmResponse.status).toBe(200);
    expect(crmBody.data).toEqual(expect.objectContaining({
      metrics: expect.objectContaining({ pipelineValue: 120000 })
    }));
    expect(store.getCrmSummary).toHaveBeenCalledWith("apoorvdesigns");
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

  it("rejects duplicate meeting confirmation before creating another calendar event", async () => {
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
          status: "confirmed",
          googleMeetUrl: "https://meet.google.com/test-room"
        }
      ]),
      confirmMeeting: vi.fn()
    });
    const createCalendarMeeting = vi.fn();

    const response = await routeGrowthRequest(request("/v1/meetings/meeting_1/confirm", { method: "POST" }), env, {
      ...authDependencies,
      store,
      createCalendarMeeting
    });
    const body = await readJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("validation_error");
    expect(createCalendarMeeting).not.toHaveBeenCalled();
    expect(store.confirmMeeting).not.toHaveBeenCalled();
  });

  it("emails the client when a freelancer declines a meeting", async () => {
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

  it("returns not found for missing meeting declines", async () => {
    const store = createStore({
      listMeetings: vi.fn().mockResolvedValue([]),
      declineMeeting: vi.fn()
    });

    const response = await routeGrowthRequest(request("/v1/meetings/missing/decline", { method: "POST" }), env, {
      ...authDependencies,
      store
    });
    const body = await readJson(response);

    expect(response.status).toBe(404);
    expect(body.error?.code).toBe("not_found");
    expect(store.declineMeeting).not.toHaveBeenCalled();
  });

  it("rejects duplicate meeting declines", async () => {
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
          status: "declined"
        }
      ]),
      declineMeeting: vi.fn()
    });
    const sendMeetingEmail = vi.fn();

    const response = await routeGrowthRequest(request("/v1/meetings/meeting_1/decline", { method: "POST" }), env, {
      ...authDependencies,
      store,
      sendMeetingEmail
    });
    const body = await readJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("validation_error");
    expect(store.declineMeeting).not.toHaveBeenCalled();
    expect(sendMeetingEmail).not.toHaveBeenCalled();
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

  it("converts a lead into a client record", async () => {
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

  it("creates clients from manual entry", async () => {
    const store = createStore({
      createClient: vi.fn().mockResolvedValue({
        id: "client_3",
        name: "Client Z",
        companyName: "Studio Z",
        email: "hello@studioz.test",
        phone: "+91 90000 00000",
        status: "active",
        projectNames: [],
        sourceName: "Manual",
        sourceCostType: "free",
        acquisitionCost: 0,
        totalExpectedRevenue: 35000,
        totalPaid: 0,
        totalOutstanding: 35000,
        quality: "new"
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/clients", {
        method: "POST",
        body: JSON.stringify({
          name: "Client Z",
          companyName: "Studio Z",
          email: "hello@studioz.test",
          sourceName: "Manual",
          sourceCostType: "free",
          totalExpectedRevenue: 35000
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      id: "client_3",
      name: "Client Z",
      totalExpectedRevenue: 35000
    });
    expect(store.createClient).toHaveBeenCalledWith(
      "apoorvdesigns",
      "uid_123",
      expect.objectContaining({
        name: "Client Z",
        companyName: "Studio Z",
        email: "hello@studioz.test",
        sourceName: "Manual"
      })
    );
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

  it("updates an existing project", async () => {
    const store = createStore({
      updateProject: vi.fn().mockResolvedValue({
        id: "project_1",
        name: "Website growth retainer",
        kind: "client_linked",
        clientId: "client_1",
        clientName: "Client X",
        worth: 65000,
        currency: "INR",
        dueDate: "2026-07-31",
        estimatedHours: 45,
        status: "active",
        description: "Ongoing CRO and landing page work.",
        tasks: [],
        linkedContractCount: 1,
        linkedInvoiceCount: 2
      })
    });

    const response = await routeGrowthRequest(
      request("/v1/projects/project_1", {
        method: "PATCH",
        body: JSON.stringify({
          name: "Website growth retainer",
          worth: 65000,
          estimatedHours: 45,
          status: "active",
          dueDate: "2026-07-31",
          description: "Ongoing CRO and landing page work."
        })
      }),
      env,
      { ...authDependencies, store }
    );
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      id: "project_1",
      name: "Website growth retainer",
      worth: 65000,
      status: "active",
      linkedContractCount: 1,
      linkedInvoiceCount: 2
    });
    expect(store.updateProject).toHaveBeenCalledWith(
      "apoorvdesigns",
      "project_1",
      "uid_123",
      expect.objectContaining({
        name: "Website growth retainer",
        worth: 65000,
        estimatedHours: 45,
        status: "active"
      })
    );
  });

  it("archives a project through the delete route", async () => {
    const store = createStore({
      deleteProject: vi.fn().mockResolvedValue({
        id: "project_1",
        name: "Website build",
        kind: "client_linked",
        clientId: "client_1",
        clientName: "Client X",
        worth: 40000,
        currency: "INR",
        estimatedHours: 30,
        status: "archived",
        description: "Archived project",
        tasks: [],
        linkedContractCount: 1,
        linkedInvoiceCount: 1
      })
    });

    const response = await routeGrowthRequest(request("/v1/projects/project_1", { method: "DELETE" }), env, {
      ...authDependencies,
      store
    });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      id: "project_1",
      status: "archived"
    });
    expect(store.deleteProject).toHaveBeenCalledWith("apoorvdesigns", "project_1", "uid_123");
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

  it("delivers sent invoice notices through the workspace email sender", async () => {
    const sentInvoice = {
      id: "invoice_1",
      invoiceNumber: "INV-0001",
      status: "sent",
      linkedMode: "standalone",
      issueDate: "2026-06-29",
      dueDate: "2026-07-06",
      currency: "INR",
      lineItems: [],
      subtotal: 15000,
      taxTotal: 0,
      discountTotal: 0,
      total: 15000,
      selectedPaymentMethodIds: [],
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
      paymentMethodsSnapshot: [],
      defaultsSnapshot: {
        invoicePrefix: "INV",
        defaultDueDays: 7,
        taxRates: []
      },
      sentAt: "2026-07-01T10:00:00.000Z"
    };
    const store = createStore({
      updateInvoice: vi.fn().mockResolvedValue(sentInvoice)
    });
    const sendWorkspaceEmail = vi.fn().mockResolvedValue(undefined);

    const response = await routeGrowthRequest(
      request("/v1/invoices/invoice_1", {
        method: "PATCH",
        body: JSON.stringify({ status: "sent" })
      }),
      env,
      { ...authDependencies, store, sendWorkspaceEmail }
    );

    expect(response.status).toBe(200);
    expect(sendWorkspaceEmail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({
        to: "meera@sunline.test",
        subject: expect.stringContaining("INV-0001"),
        html: expect.stringContaining("INR 15000"),
        text: expect.stringContaining("INR 15000")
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

  it("returns pipeline source performance summaries", async () => {
    const store = createStore({
      getPipelineSourcePerformance: vi.fn().mockResolvedValue({
        window: {
          label: "last_3_months",
          startMonth: "2026-05",
          endMonth: "2026-07"
        },
        totals: {
          totalPipelineLeads: 8,
          conversionRate: 25,
          revenueWon: 120000,
          bestSourceByRoi: "Facebook Ads"
        },
        spendDistribution: [{ sourceId: "source_1", sourceName: "Facebook Ads", amount: 24000 }],
        revenueDistribution: [{ sourceId: "source_1", sourceName: "Facebook Ads", amount: 120000 }],
        rows: [
          {
            sourceId: "source_1",
            sourceName: "Facebook Ads",
            category: "ads",
            costType: "paid",
            spend: 24000,
            revenueWon: 120000,
            clientsWon: 2,
            totalPipelineLeads: 4,
            conversionRate: 50,
            roas: 5,
            averageDealValue: 60000,
            createdAt: "2026-05-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z",
            monthlyRoas: [
              { month: "2026-05", spend: 8000, revenueWon: 20000, roas: 2.5 },
              { month: "2026-06", spend: 8000, revenueWon: 50000, roas: 6.25 },
              { month: "2026-07", spend: 8000, revenueWon: 50000, roas: 6.25 }
            ]
          }
        ]
      })
    });

    const response = await routeGrowthRequest(request("/v1/pipeline/performance"), env, {
      ...authDependencies,
      store
    });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual(
      expect.objectContaining({
        totals: expect.objectContaining({
          totalPipelineLeads: 8,
          conversionRate: 25,
          revenueWon: 120000,
          bestSourceByRoi: "Facebook Ads"
        }),
        rows: [
          expect.objectContaining({
            sourceName: "Facebook Ads",
            roas: 5,
            monthlyRoas: [
              expect.objectContaining({ month: "2026-05", spend: 8000, revenueWon: 20000, roas: 2.5 }),
              expect.objectContaining({ month: "2026-06", spend: 8000, revenueWon: 50000, roas: 6.25 }),
              expect.objectContaining({ month: "2026-07", spend: 8000, revenueWon: 50000, roas: 6.25 })
            ]
          })
        ]
      })
    );
    expect(store.getPipelineSourcePerformance).toHaveBeenCalledWith("apoorvdesigns");
  });

  it("returns an empty pipeline performance summary when no sources exist", async () => {
    const store = createStore({
      getPipelineSourcePerformance: vi.fn().mockResolvedValue({
        window: {
          label: "last_3_months",
          startMonth: "2026-05",
          endMonth: "2026-07"
        },
        totals: {
          totalPipelineLeads: 0,
          conversionRate: 0,
          revenueWon: 0,
          bestSourceByRoi: null
        },
        spendDistribution: [],
        revenueDistribution: [],
        rows: []
      })
    });

    const response = await routeGrowthRequest(request("/v1/pipeline/performance"), env, {
      ...authDependencies,
      store
    });
    const body = await readJson(response);

    expect(response.status).toBe(200);
    expect(body.data).toEqual(expect.objectContaining({ totals: expect.objectContaining({ totalPipelineLeads: 0, bestSourceByRoi: null }), rows: [] }));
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
