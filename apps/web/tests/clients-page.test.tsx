import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientsPage } from "../src/pages/ClientsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args)
}));

describe("ClientsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiGet.mockResolvedValue({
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
          projectNames: ["Project X", "Retainer"],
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
    });
  });

  it("renders real client metrics, acquisition cost, and client revenue mix", async () => {
    render(<ClientsPage />);

    expect(await screen.findByText("Clients")).toBeInTheDocument();
    expect((await screen.findAllByText("Client X")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Client Y").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Acquisition cost: INR 250").length).toBeGreaterThan(0);
    expect(screen.getByText("Total clients")).toBeInTheDocument();
    expect(screen.getByText("INR 60000")).toBeInTheDocument();
    expect(screen.getByText("INR 10000")).toBeInTheDocument();
    expect(screen.getByText("INR 50000")).toBeInTheDocument();
    expect(screen.getByText("Revenue mix")).toBeInTheDocument();
    expect(screen.getByText("Project X, Retainer")).toBeInTheDocument();
  });
});
