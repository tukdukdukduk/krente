import { describe, expect, it, vi } from "vitest";
import { routeGrowthRequest, type GrowthStore } from "../src/growth/growthRoutes";
import type { Env } from "../src/env";

const env: Env = {
  API_VERSION: "v1",
  FIREBASE_PROJECT_ID: "centralee-app",
  FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@example.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----\\n",
  FIREBASE_WEB_API_KEY: "test-api-key",
  BREVO_API_KEY: "test-brevo-key",
  AUTH_EMAIL_FROM: "auth@auth.centralee.com",
  PUBLIC_APP_URL: "https://app.centralee.com"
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
    listLeadSources: vi.fn().mockResolvedValue([]),
    createLeadSource: vi.fn(),
    updateLeadSource: vi.fn(),
    deleteLeadSource: vi.fn(),
    listSourceSpendPlans: vi.fn().mockResolvedValue([]),
    createSourceSpendPlan: vi.fn(),
    updateSourceSpendPlan: vi.fn(),
    deleteSourceSpendPlan: vi.fn(),
    listSourceSpendSummary: vi.fn(),
    listLeads: vi.fn().mockResolvedValue([]),
    createLead: vi.fn(),
    updateLead: vi.fn(),
    deleteLead: vi.fn(),
    promoteLeadToPipeline: vi.fn(),
    listPipeline: vi.fn().mockResolvedValue([]),
    updatePipelineLead: vi.fn(),
    ...overrides
  } satisfies GrowthStore;
}

const authDependencies = {
  verifyFirebaseToken: vi.fn().mockResolvedValue({ uid: "uid_123", emailVerified: true }),
  authStore: {
    getProfile: vi.fn().mockResolvedValue({
      onboardingStatus: "complete",
      username: "apoorvdesigns"
    })
  }
};

describe("growth routes", () => {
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
