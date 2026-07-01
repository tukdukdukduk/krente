import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CrmPage } from "../src/pages/CrmPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args)
}));

describe("CrmPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiGet.mockResolvedValue({
      metrics: {
        totalRelationships: 2,
        activeClients: 1,
        pipelineValue: 120000,
        outstandingValue: 50000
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
  });

  it("renders CRM metrics, relationships, and timeline from the API", async () => {
    render(<CrmPage />);

    expect(await screen.findByText("Meera Shah")).toBeInTheDocument();
    expect(screen.getByText("INR 120000")).toBeInTheDocument();
    expect(screen.getByText("Website build")).toBeInTheDocument();
    expect(screen.getByText("Contract signed")).toBeInTheDocument();
    expect(apiGet).toHaveBeenCalledWith("/v1/crm", "firebase-token");
  });
});
