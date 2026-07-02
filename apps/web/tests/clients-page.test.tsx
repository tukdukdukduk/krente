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

const initialSummary = {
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

const refreshedSummary = {
  items: [
    ...initialSummary.items,
    {
      id: "client_3",
      name: "Client Z",
      companyName: "Studio Z",
      sourceName: "Facebook",
      sourceCostType: "paid",
      acquisitionCost: 167,
      totalExpectedRevenue: 35000,
      totalPaid: 0,
      totalOutstanding: 35000,
      quality: "new",
      projectNames: [],
      status: "active"
    }
  ],
  totals: {
    totalClients: 3,
    totalExpectedRevenue: 95000,
    totalPaid: 10000,
    totalOutstanding: 85000
  },
  revenueMix: [
    { clientId: "client_1", clientName: "Client X", value: 40000 },
    { clientId: "client_3", clientName: "Client Z", value: 35000 },
    { clientId: "client_2", clientName: "Client Y", value: 20000 }
  ]
};

const convertedSummary = {
  items: [
    ...initialSummary.items,
    {
      id: "client_4",
      name: "Riya",
      companyName: "Orbit website",
      sourceName: "Facebook",
      sourceCostType: "paid",
      acquisitionCost: 167,
      totalExpectedRevenue: 50000,
      totalPaid: 0,
      totalOutstanding: 50000,
      quality: "new",
      projectNames: ["Orbit website"],
      status: "active"
    }
  ],
  totals: {
    totalClients: 3,
    totalExpectedRevenue: 110000,
    totalPaid: 10000,
    totalOutstanding: 100000
  },
  revenueMix: [
    { clientId: "client_4", clientName: "Riya", value: 50000 },
    { clientId: "client_1", clientName: "Client X", value: 40000 },
    { clientId: "client_2", clientName: "Client Y", value: 20000 }
  ]
};

const sourceList = [
  { id: "source_1", name: "Facebook", category: "social", costType: "paid", defaultCurrency: "INR", defaultCost: 0, status: "active" },
  { id: "source_2", name: "Referral", category: "referral", costType: "free", defaultCurrency: "INR", defaultCost: 0, status: "active" }
];

const leadList = [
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
    pipelineStatus: "active",
    pipelineStage: "proposal",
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
    leadStatus: "new",
    pipelineStatus: "not_started",
    pipelineStage: null,
    clientId: undefined
  }
];

describe("ClientsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
  });

  it("renders real client metrics, add action, and revenue mix", async () => {
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        return Promise.resolve(initialSummary);
      }

      if (path === "/v1/lead-sources") {
        return Promise.resolve(sourceList);
      }

      if (path === "/v1/leads") {
        return Promise.resolve(leadList);
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });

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
    expect(screen.getByText("INR 60000")).toBeInTheDocument();
    expect(screen.getByText("Revenue mix")).toBeInTheDocument();
  });

  it("creates a new client with tracked source selection and automatic acquisition cost", async () => {
    let clientFetchCount = 0;
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        clientFetchCount += 1;
        return Promise.resolve(clientFetchCount === 1 ? initialSummary : refreshedSummary);
      }

      if (path === "/v1/lead-sources") {
        return Promise.resolve(sourceList);
      }

      if (path === "/v1/leads") {
        return Promise.resolve(leadList);
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });
    apiPost.mockResolvedValue({
      id: "client_3",
      name: "Client Z"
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
          totalExpectedRevenue: 35000
        }),
        "firebase-token"
      )
    );

    expect(await screen.findByText("Studio Z")).toBeInTheDocument();
    expect(screen.getByText("INR 95000")).toBeInTheDocument();
    expect(screen.getByText("Acquisition cost: INR 167")).toBeInTheDocument();
  });

  it("converts any lead into a client from the dialog", async () => {
    let clientFetchCount = 0;
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        clientFetchCount += 1;
        return Promise.resolve(clientFetchCount === 1 ? initialSummary : convertedSummary);
      }

      if (path === "/v1/lead-sources") {
        return Promise.resolve(sourceList);
      }

      if (path === "/v1/leads") {
        return Promise.resolve(leadList);
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });
    apiPost.mockResolvedValue({ ok: true });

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

    expect((await screen.findAllByText("Riya")).length).toBeGreaterThan(0);
    expect(screen.getByText("INR 110000")).toBeInTheDocument();
  });
});
