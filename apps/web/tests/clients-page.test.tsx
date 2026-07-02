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

const clientSummary = {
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
};

describe("ClientsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        return Promise.resolve(clientSummary);
      }

      if (path === "/v1/lead-sources") {
        return Promise.resolve([
          { id: "source_1", name: "Facebook", category: "social", costType: "paid", defaultCurrency: "INR", defaultCost: 0, status: "active" },
          { id: "source_2", name: "Referral", category: "referral", costType: "free", defaultCurrency: "INR", defaultCost: 0, status: "active" }
        ]);
      }

      if (path === "/v1/pipeline") {
        return Promise.resolve([
          {
            id: "lead_1",
            title: "Orbit website",
            contactName: "Riya",
            sourceName: "Facebook",
            sourceCostType: "paid",
            acquisitionCost: 300,
            value: 50000,
            currency: "INR",
            leadStatus: "qualified",
            pipelineStatus: "won",
            pipelineStage: "won",
            clientId: undefined
          },
          {
            id: "lead_2",
            title: "Retainer",
            contactName: "Kabir",
            sourceName: "Referral",
            sourceCostType: "free",
            acquisitionCost: 0,
            value: 15000,
            currency: "INR",
            leadStatus: "qualified",
            pipelineStatus: "active",
            pipelineStage: "proposal",
            clientId: undefined
          }
        ]);
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });
  });

  it("renders real client metrics, add action, and revenue mix", async () => {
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

  it("creates a new client with a tracked source selection", async () => {
    apiPost.mockResolvedValue({
      id: "client_3",
      name: "Client Z",
      companyName: "Studio Z",
      email: "hello@studioz.test",
      phone: "+91 90000 00000",
      sourceName: "Facebook",
      sourceCostType: "paid",
      acquisitionCost: 1000,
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
    fireEvent.change(screen.getByLabelText("Client name"), { target: { value: "Client Z" } });
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "Studio Z" } });
    fireEvent.change(screen.getByLabelText("Client email"), { target: { value: "hello@studioz.test" } });
    fireEvent.change(screen.getByLabelText("Client source"), { target: { value: "source_1" } });
    fireEvent.change(screen.getByLabelText("Client acquisition cost"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Client expected revenue"), { target: { value: "35000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save client" }));

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/clients",
        expect.objectContaining({
          name: "Client Z",
          companyName: "Studio Z",
          email: "hello@studioz.test",
          sourceName: "Facebook",
          sourceCostType: "paid",
          acquisitionCost: 1000,
          totalExpectedRevenue: 35000
        }),
        "firebase-token"
      )
    );

    expect(await screen.findByText("Studio Z")).toBeInTheDocument();
    expect(screen.getByText("INR 95000")).toBeInTheDocument();
  });

  it("converts a won lead into a client from the dialog", async () => {
    apiPost.mockResolvedValue({
      lead: {
        id: "lead_1",
        title: "Orbit website",
        contactName: "Riya",
        sourceName: "Facebook",
        sourceCostType: "paid",
        acquisitionCost: 300,
        value: 50000,
        currency: "INR",
        leadStatus: "closed",
        pipelineStatus: "won",
        pipelineStage: "won",
        clientId: "client_3"
      },
      client: {
        id: "client_3",
        name: "Riya",
        companyName: "Orbit website",
        email: undefined,
        phone: undefined,
        status: "active",
        projectNames: ["Orbit website"]
      }
    });

    render(
      <MemoryRouter>
        <ClientsPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: "Add client" }));
    fireEvent.click(screen.getByRole("button", { name: /From leads/i }));
    fireEvent.change(screen.getByLabelText("Lead to convert"), { target: { value: "lead_1" } });
    fireEvent.click(screen.getByRole("button", { name: "Convert to client" }));

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/pipeline/lead_1/convert-to-client",
        {},
        "firebase-token"
      )
    );

    expect(await screen.findByText("Riya")).toBeInTheDocument();
    expect(screen.getByText("INR 110000")).toBeInTheDocument();
  });
});
