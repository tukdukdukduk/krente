import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFirestoreGrowthStore } from "../src/growth/firestoreGrowthStore";
import type { Env } from "../src/env";

vi.mock("../src/auth/googleAccessToken", () => ({
  getGoogleAccessToken: vi.fn().mockResolvedValue("google-token")
}));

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

function proposalDocument(status: "sent" | "accepted" | "declined") {
  return {
    name: "projects/centralee-app/databases/(default)/documents/workspaces/apoorvdesigns/proposals/proposal_1",
    fields: {
      id: { stringValue: "proposal_1" },
      title: { stringValue: "Website redesign proposal" },
      status: { stringValue: status },
      currency: { stringValue: "INR" },
      value: { doubleValue: 50000 },
      lineItemsJson: { stringValue: "[]" },
      publicToken: { stringValue: "proposal-token" },
      conversionTaskStatus: { stringValue: status === "accepted" ? "open" : "none" }
    }
  };
}

function mockProposalFetch(status: "sent" | "accepted" | "declined") {
  const fetchMock = vi.fn().mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify(proposalDocument(status)), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    )
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function leadDocument(id: string, createdAt: string) {
  return {
    name: `projects/centralee-app/databases/(default)/documents/workspaces/apoorvdesigns/leads/${id}`,
    fields: {
      id: { stringValue: id },
      title: { stringValue: `Lead ${id}` },
      sourceName: { stringValue: "Referral" },
      sourceCostType: { stringValue: "free" },
      value: { doubleValue: 1000 },
      currency: { stringValue: "INR" },
      leadStatus: { stringValue: "new" },
      pipelineStatus: { stringValue: "not_started" },
      createdAt: { stringValue: createdAt },
      updatedAt: { stringValue: createdAt }
    }
  };
}

function projectDocument(id: string, name: string) {
  return {
    name: `projects/centralee-app/databases/(default)/documents/workspaces/apoorvdesigns/projects/${id}`,
    fields: {
      id: { stringValue: id },
      name: { stringValue: name },
      kind: { stringValue: "standalone" },
      worth: { doubleValue: 40000 },
      currency: { stringValue: "INR" },
      estimatedHours: { doubleValue: 20 },
      status: { stringValue: "active" },
      tasks: { arrayValue: {} },
      createdAt: { stringValue: "2026-07-01T00:00:00.000Z" },
      updatedAt: { stringValue: "2026-07-01T00:00:00.000Z" }
    }
  };
}

describe("Firestore growth store proposal public decisions", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an already accepted public proposal without writing again", async () => {
    const fetchMock = mockProposalFetch("accepted");
    const store = createFirestoreGrowthStore(env);

    const proposal = await store.acceptPublicProposal("apoorvdesigns", "proposal_1", "proposal-token");

    expect(proposal.status).toBe("accepted");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining(":commit"), expect.anything());
  });

  it("rejects declining an already accepted public proposal without writing", async () => {
    const fetchMock = mockProposalFetch("accepted");
    const store = createFirestoreGrowthStore(env);

    await expect(store.declinePublicProposal("apoorvdesigns", "proposal_1", "proposal-token")).rejects.toThrow(
      "This proposal has already been accepted."
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining(":commit"), expect.anything());
  });

  it("follows Firestore pagination for workspace list routes", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.includes("pageToken=next-page")) {
        return Promise.resolve(
          new Response(JSON.stringify({ documents: [leadDocument("lead_2", "2026-07-02T00:00:00.000Z")] }), {
            status: 200,
            headers: { "content-type": "application/json" }
          })
        );
      }

      return Promise.resolve(
        new Response(
          JSON.stringify({
            documents: [leadDocument("lead_1", "2026-07-01T00:00:00.000Z")],
            nextPageToken: "next-page"
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" }
          }
        )
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const store = createFirestoreGrowthStore(env);

    const leads = await store.listLeads("apoorvdesigns");

    expect(leads.map((lead) => lead.id)).toEqual(["lead_2", "lead_1"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("pageToken=next-page"), expect.anything());
  });

  it("loads public project portals without counting private invoice and contract links", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.includes("/projects?")) {
        return Promise.resolve(
          new Response(JSON.stringify({ documents: [projectDocument("project_1", "Orbit Site")] }), {
            status: 200,
            headers: { "content-type": "application/json" }
          })
        );
      }

      if (url.includes("/settings/invoice")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              name: "projects/centralee-app/databases/(default)/documents/workspaces/apoorvdesigns/settings/invoice",
              fields: {
                meetingBookingEnabled: { booleanValue: true },
                meetingAvailabilityJson: { stringValue: "[]" }
              }
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          )
        );
      }

      return Promise.resolve(
        new Response(
          JSON.stringify({
            name: "projects/centralee-app/databases/(default)/documents/workspaces/apoorvdesigns",
            fields: {
              name: { stringValue: "Apoorv Designs" },
              timezone: { stringValue: "Asia/Kolkata" }
            }
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const store = createFirestoreGrowthStore(env);

    const portal = await store.getPublicProjectPortal("apoorvdesigns", "orbit-site");

    expect(portal).toEqual(expect.objectContaining({ projectId: "project_1", projectSlug: "orbit-site" }));
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("/contracts?"), expect.anything());
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("/invoices?"), expect.anything());
  });
});
