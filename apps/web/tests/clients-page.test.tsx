import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClientsPage } from "../src/pages/ClientsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("ClientsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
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

  it("renders real client metrics, the primary add action, and revenue mix", async () => {
    render(
      <MemoryRouter>
        <ClientsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Clients")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add client" })).toBeInTheDocument();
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

  it("creates a client from the add-client dialog", async () => {
    apiPost.mockResolvedValue({
      id: "client_3",
      name: "Client Z",
      companyName: "Studio Z",
      email: "hello@studioz.test",
      phone: "+91 90000 00000",
      sourceName: "Manual",
      sourceCostType: "free",
      acquisitionCost: 0,
      totalExpectedRevenue: 35000,
      totalPaid: 0,
      totalOutstanding: 35000,
      quality: "new",
      projectNames: [],
      status: "active"
    });

    render(
      <MemoryRouter>
        <ClientsPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: "Add client" }));
    expect(await screen.findByText("Create a client directly from CRM, or use pipeline conversion when you need the tracked lead history attached automatically.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Client name"), { target: { value: "Client Z" } });
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "Studio Z" } });
    fireEvent.change(screen.getByLabelText("Client email"), { target: { value: "hello@studioz.test" } });
    fireEvent.change(screen.getByLabelText("Client expected revenue"), { target: { value: "35000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save client" }));

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/clients",
        expect.objectContaining({
          name: "Client Z",
          companyName: "Studio Z",
          email: "hello@studioz.test",
          totalExpectedRevenue: 35000
        }),
        "firebase-token"
      )
    );

    expect(await screen.findByText("Studio Z")).toBeInTheDocument();
    expect(screen.getByText("INR 95000")).toBeInTheDocument();
  });
});
