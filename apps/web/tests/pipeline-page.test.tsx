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

describe("PipelinePage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiDelete.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([
          {
            id: "source_1",
            name: "Facebook",
            category: "ads",
            costType: "paid",
            defaultCurrency: "INR",
            defaultCost: 0,
            status: "active",
            createdAt: "2026-05-01T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z"
          },
          {
            id: "source_2",
            name: "Referral",
            category: "referral",
            costType: "free",
            defaultCurrency: "INR",
            defaultCost: 0,
            status: "active",
            createdAt: "2026-05-10T00:00:00.000Z",
            updatedAt: "2026-07-01T00:00:00.000Z"
          }
        ]);
      }

      if (path === "/v1/pipeline/performance") {
        return Promise.resolve({
          window: { label: "last_3_months", startMonth: "2026-05", endMonth: "2026-07" },
          totals: {
            totalPipelineLeads: 8,
            conversionRate: 25,
            revenueWon: 120000,
            bestSourceByRoi: "Facebook"
          },
          spendDistribution: [{ sourceId: "source_1", sourceName: "Facebook", amount: 24000 }],
          revenueDistribution: [{ sourceId: "source_1", sourceName: "Facebook", amount: 120000 }],
          rows: [
            {
              sourceId: "source_1",
              sourceName: "Facebook",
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

      return Promise.resolve([]);
    });
  });

  it("renders the source performance dashboard and details sheet", async () => {
    render(<PipelinePage />);

    expect(await screen.findByRole("button", { name: "Add pipeline source" })).toBeInTheDocument();
    expect(screen.getByText("Total pipeline leads")).toBeInTheDocument();
    expect(screen.getByText("Lead to client conversion")).toBeInTheDocument();
    expect(screen.getByText("Revenue won")).toBeInTheDocument();
    expect(screen.getByText("Best source by ROI")).toBeInTheDocument();
    expect(screen.getByText("ROAS by source")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /view details for facebook/i }));

    expect(await screen.findByText("Source details")).toBeInTheDocument();
    expect(screen.getByText("Current spend-plan summary")).toBeInTheDocument();
    expect(screen.getByText("Strong performer")).toBeInTheDocument();
  });

  it("opens the unified editor and updates source data", async () => {
    apiPatch.mockResolvedValue({
      id: "source_1",
      name: "Facebook Ads",
      category: "ads",
      costType: "paid",
      defaultCurrency: "INR",
      defaultCost: 0,
      status: "active",
      createdAt: "2026-05-01T00:00:00.000Z",
      updatedAt: "2026-07-01T00:00:00.000Z"
    });

    render(<PipelinePage />);

    fireEvent.click(await screen.findByRole("button", { name: /edit facebook/i }));

    expect(await screen.findByText("Source editor")).toBeInTheDocument();
    expect(screen.getByText("Spend plans")).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("Facebook"), { target: { value: "Facebook Ads" } });
    fireEvent.click(screen.getByRole("button", { name: "Save source" }));

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/lead-sources/source_1",
        { name: "Facebook Ads", category: "ads", costType: "paid" },
        "firebase-token"
      );
    });
  });

  it("collects initial spend details when creating a paid source", async () => {
    apiPost
      .mockResolvedValueOnce({
        id: "source_3",
        name: "LinkedIn Ads",
        category: "ads",
        costType: "paid",
        defaultCurrency: "INR",
        defaultCost: 1500,
        status: "active",
        createdAt: "2026-07-02T00:00:00.000Z",
        updatedAt: "2026-07-02T00:00:00.000Z"
      })
      .mockResolvedValueOnce({
        id: "plan_3",
        sourceId: "source_3",
        frequency: "weekly",
        amount: 1500,
        currency: "INR",
        startDate: "2026-07-02",
        endDate: "2026-08-02",
        status: "active"
      });

    render(<PipelinePage />);

    fireEvent.click(await screen.findByRole("button", { name: "Add pipeline source" }));

    fireEvent.change(screen.getByPlaceholderText("Source name"), { target: { value: "LinkedIn Ads" } });
    fireEvent.change(screen.getByDisplayValue("Free"), { target: { value: "paid" } });

    expect(screen.getByLabelText("Spend frequency")).toBeInTheDocument();
    expect(screen.getByLabelText("Spend amount")).toBeInTheDocument();
    expect(screen.getByLabelText("Start date")).toBeInTheDocument();
    expect(screen.getByLabelText("End date")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Spend frequency"), { target: { value: "weekly" } });
    fireEvent.change(screen.getByLabelText("Spend amount"), { target: { value: "1500" } });
    fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2026-07-02" } });
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2026-08-02" } });
    fireEvent.click(screen.getByRole("button", { name: "Add source" }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenNthCalledWith(
        1,
        "/v1/lead-sources",
        {
          name: "LinkedIn Ads",
          category: "social",
          costType: "paid",
          defaultCurrency: "INR",
          defaultCost: 1500
        },
        "firebase-token"
      );
      expect(apiPost).toHaveBeenNthCalledWith(
        2,
        "/v1/lead-sources/source_3/spend-plans",
        {
          frequency: "weekly",
          amount: 1500,
          currency: "INR",
          startDate: "2026-07-02",
          endDate: "2026-08-02"
        },
        "firebase-token"
      );
    });
  });

  it("shows the gathering-data copy when no trend data exists", async () => {
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/lead-sources") {
        return Promise.resolve([]);
      }

      if (path === "/v1/pipeline/performance") {
        return Promise.resolve({
          window: { label: "last_3_months", startMonth: "2026-05", endMonth: "2026-07" },
          totals: {
            totalPipelineLeads: 0,
            conversionRate: 0,
            revenueWon: 0,
            bestSourceByRoi: null
          },
          spendDistribution: [],
          revenueDistribution: [],
          rows: []
        });
      }

      return Promise.resolve([]);
    });

    render(<PipelinePage />);

    expect(await screen.findByText(/we're gathering data/i)).toBeInTheDocument();
  });
});
