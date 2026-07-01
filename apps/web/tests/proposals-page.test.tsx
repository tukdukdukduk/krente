import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProposalsPage } from "../src/pages/ProposalsPage";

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

describe("ProposalsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/leads") {
        return Promise.resolve([
          {
            id: "lead_1",
            title: "Website redesign",
            contactName: "Meera Shah",
            email: "meera@example.com",
            phone: "9999999999",
            sourceName: "Referral",
            sourceCostType: "free",
            value: 50000,
            currency: "INR",
            notes: "Needs a clean marketing site.",
            leadStatus: "qualified",
            pipelineStatus: "active",
            pipelineStage: "proposal"
          }
        ]);
      }

      return Promise.resolve([
        {
          id: "proposal_1",
          leadId: "lead_1",
          title: "Brand sprint proposal",
          status: "sent",
          contactName: "Arjun",
          contactEmail: "arjun@example.com",
          currency: "INR",
          value: 30000,
          scope: "Brand sprint",
          timeline: "1 week",
          terms: "Due on acceptance.",
          lineItems: [],
          publicToken: "token_1",
          conversionTaskStatus: "none"
        }
      ]);
    });
  });

  it("prefills a proposal from a lead and creates it", async () => {
    apiPost.mockResolvedValue({
      id: "proposal_2",
      leadId: "lead_1",
      title: "Website redesign",
      status: "draft",
      contactName: "Meera Shah",
      contactEmail: "meera@example.com",
      currency: "INR",
      value: 50000,
      scope: "Needs a clean marketing site.",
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
      conversionTaskStatus: "none"
    });

    render(<ProposalsPage />);

    expect(await screen.findByText("Brand sprint proposal")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Source lead"), { target: { value: "lead_1" } });

    expect(screen.getByLabelText("Proposal title")).toHaveValue("Website redesign");
    expect(screen.getByLabelText("Contact name")).toHaveValue("Meera Shah");
    expect(screen.getByLabelText("Contact email")).toHaveValue("meera@example.com");
    expect(screen.getByLabelText("Scope")).toHaveValue("Needs a clean marketing site.");
    expect(screen.getByLabelText("Line item price")).toHaveValue(50000);

    fireEvent.change(screen.getByLabelText("Timeline"), { target: { value: "3 weeks" } });
    fireEvent.change(screen.getByLabelText("Terms"), { target: { value: "50% upfront." } });
    fireEvent.click(screen.getByRole("button", { name: /create proposal/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/proposals",
        expect.objectContaining({
          leadId: "lead_1",
          title: "Website redesign",
          contactName: "Meera Shah",
          contactEmail: "meera@example.com",
          value: 50000,
          lineItems: [
            expect.objectContaining({
              description: "Website redesign",
              quantity: 1,
              unitPrice: 50000,
              total: 50000
            })
          ]
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByText("Website redesign")).toBeInTheDocument();
  });

  it("opens the conversion modal after manual acceptance and stores selected next steps", async () => {
    apiPatch.mockResolvedValue({
      id: "proposal_1",
      title: "Brand sprint proposal",
      status: "accepted",
      currency: "INR",
      value: 30000,
      lineItems: [],
      conversionTaskStatus: "open"
    });
    apiPost.mockResolvedValue({
      id: "proposal_1",
      title: "Brand sprint proposal",
      status: "accepted",
      currency: "INR",
      value: 30000,
      lineItems: [],
      conversionTaskStatus: "completed",
      conversionSelection: {
        project: true,
        contract: true,
        invoice: false
      }
    });

    render(<ProposalsPage />);

    expect(await screen.findByText("Brand sprint proposal")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /mark brand sprint proposal accepted/i }));

    expect(await screen.findByText("Create next steps from this proposal?")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Invoice"));
    fireEvent.click(screen.getByRole("button", { name: /save next steps/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/proposals/proposal_1/conversion",
        {
          project: true,
          contract: true,
          invoice: false
        },
        "firebase-token"
      );
    });

    expect(await screen.findByText("Next steps saved")).toBeInTheDocument();
  });
});
