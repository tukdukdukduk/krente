import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PipelinePage } from "../src/pages/PipelinePage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();
const apiPatch = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPatch: (...args: unknown[]) => apiPatch(...args)
}));

describe("PipelinePage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([
          { id: "source_1", name: "Facebook", category: "social", costType: "paid", status: "active" },
          { id: "source_2", name: "Referral", category: "referral", costType: "free", status: "active" }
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
  });
});
