import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PipelinePage } from "../src/pages/PipelinePage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();
const apiPatch = vi.fn();
const apiDelete = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPatch: (...args: unknown[]) => apiPatch(...args),
  apiDelete: (...args: unknown[]) => apiDelete(...args)
}));

describe("PipelinePage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiDelete.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([
          { id: "source_1", name: "Facebook", category: "social", costType: "paid", status: "active" },
          { id: "source_2", name: "Referral", category: "referral", costType: "free", status: "active" }
        ]);
      }

      if (path === "/v1/pipeline/spend-summary") {
        return Promise.resolve({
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
        });
      }

      if (path === "/v1/lead-sources/source_1/spend-plans") {
        return Promise.resolve([
          {
            id: "plan_1",
            sourceId: "source_1",
            frequency: "daily",
            amount: 400,
            currency: "INR",
            startDate: "2026-07-01",
            endDate: "2026-07-31",
            status: "active"
          }
        ]);
      }

      return Promise.resolve([
        {
          id: "lead_1",
          title: "Website redesign",
          sourceName: "Facebook",
          sourceCostType: "paid",
          value: 50000,
          currency: "INR",
          pipelineStatus: "active",
          pipelineStage: "proposal"
        }
      ]);
    });
  });

  it("renders source setup and pipeline analytics", async () => {
    render(<PipelinePage />);

    expect(await screen.findByText("Source setup")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add source/i })).toBeInTheDocument();
    expect(await screen.findByText("Source mix")).toBeInTheDocument();
    expect(screen.getByText("Stage mix")).toBeInTheDocument();
    expect(screen.getByText("Website redesign")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit facebook/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete facebook/i })).toBeInTheDocument();
    expect(screen.getByText("This month planned spend")).toBeInTheDocument();
    expect(screen.getAllByText("INR 12400")).toHaveLength(2);
    expect(screen.getByText("Spend plans")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /edit spend plan 1/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete spend plan 1/i })).toBeInTheDocument();
  });
});
