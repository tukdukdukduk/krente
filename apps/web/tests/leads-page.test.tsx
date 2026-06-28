import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LeadsPage } from "../src/pages/LeadsPage";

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

describe("LeadsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiDelete.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([{ id: "source_1", name: "Facebook", category: "social", costType: "paid", status: "active" }]);
      }

      return Promise.resolve([
        {
          id: "lead_1",
          title: "Website redesign",
          contactName: "Meera",
          sourceId: "source_1",
          sourceName: "Facebook",
          sourceCostType: "paid",
          leadStatus: "contacted",
          value: 50000,
          currency: "INR",
          pipelineStatus: "not_started",
          pipelineStage: null
        }
      ]);
    });
  });

  it("allows editing lead classification and deleting a lead", async () => {
    apiPatch.mockResolvedValue({
      id: "lead_1",
      title: "Website redesign retainer",
      contactName: "Meera",
      sourceId: "source_1",
      sourceName: "Facebook",
      sourceCostType: "paid",
      leadStatus: "proposal_sent",
      value: 50000,
      currency: "INR",
      pipelineStatus: "not_started",
      pipelineStage: null
    });
    apiDelete.mockResolvedValue({
      id: "lead_1",
      leadStatus: "archived"
    });

    render(<LeadsPage />);

    expect(await screen.findByText("Website redesign")).toBeInTheDocument();
    expect(screen.getAllByText("Contacted").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /edit website redesign/i }));
    fireEvent.change(screen.getByDisplayValue("Website redesign"), { target: { value: "Website redesign retainer" } });
    fireEvent.change(screen.getByLabelText("Lead status lead_1"), { target: { value: "proposal_sent" } });
    fireEvent.click(screen.getByRole("button", { name: /save website redesign/i }));

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/leads/lead_1",
        expect.objectContaining({
          title: "Website redesign retainer",
          leadStatus: "proposal_sent"
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByText("Website redesign retainer")).toBeInTheDocument();
    expect(screen.getAllByText("Proposal sent").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /delete website redesign retainer/i }));

    await waitFor(() => {
      expect(apiDelete).toHaveBeenCalledWith("/v1/leads/lead_1", "firebase-token");
    });

    await waitFor(() => {
      expect(screen.queryByText("Website redesign retainer")).not.toBeInTheDocument();
    });
  });

  it("lets the user fast switch lead status from the table dropdown", async () => {
    apiPatch.mockResolvedValue({
      id: "lead_1",
      title: "Website redesign",
      contactName: "Meera",
      sourceId: "source_1",
      sourceName: "Facebook",
      sourceCostType: "paid",
      leadStatus: "closed",
      value: 50000,
      currency: "INR",
      pipelineStatus: "not_started",
      pipelineStage: null
    });

    render(<LeadsPage />);

    expect(await screen.findByText("Website redesign")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Lead quick status lead_1"), { target: { value: "closed" } });

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/leads/lead_1",
        { leadStatus: "closed" },
        "firebase-token"
      );
    });

    expect(screen.getByLabelText("Lead quick status lead_1")).toHaveValue("closed");
  });
});
