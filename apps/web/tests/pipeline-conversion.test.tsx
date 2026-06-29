import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("PipelinePage conversion", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiDelete.mockReset();

    vi.stubGlobal("confirm", vi.fn(() => true));

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([
          { id: "source_1", name: "Facebook", category: "social", costType: "paid", status: "active" }
        ]);
      }

      if (path === "/v1/pipeline/spend-summary") {
        return Promise.resolve({
          month: "2026-07",
          currency: "INR",
          totalPlanned: 0,
          items: []
        });
      }

      if (path === "/v1/lead-sources/source_1/spend-plans") {
        return Promise.resolve([]);
      }

      return Promise.resolve([
        {
          id: "lead_1",
          title: "Website redesign",
          contactName: "Meera",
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

  it("asks to convert a won lead into a client and links it after confirmation", async () => {
    apiPatch.mockResolvedValue({
      id: "lead_1",
      title: "Website redesign",
      contactName: "Meera",
      sourceName: "Facebook",
      sourceCostType: "paid",
      value: 50000,
      currency: "INR",
      pipelineStatus: "won",
      pipelineStage: "won"
    });
    apiPost.mockResolvedValue({
      lead: {
        id: "lead_1",
        title: "Website redesign",
        contactName: "Meera",
        sourceName: "Facebook",
        sourceCostType: "paid",
        value: 50000,
        currency: "INR",
        pipelineStatus: "won",
        pipelineStage: "won",
        clientId: "client_1"
      },
      client: {
        id: "client_1",
        name: "Meera",
        status: "active",
        projectNames: []
      }
    });

    render(<PipelinePage />);

    const stageSelect = await screen.findByDisplayValue("proposal");
    fireEvent.change(stageSelect, { target: { value: "won" } });

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith("/v1/pipeline/lead_1", { pipelineStage: "won" }, "firebase-token");
    });

    expect(globalThis.confirm).toHaveBeenCalledWith("Convert this won lead into a client now?");

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith("/v1/pipeline/lead_1/convert-to-client", {}, "firebase-token");
    });

    expect(await screen.findByText("Client linked")).toBeInTheDocument();
  });
});
