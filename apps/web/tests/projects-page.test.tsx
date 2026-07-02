import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectsPage } from "../src/pages/ProjectsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({
    token: "firebase-token",
    session: {
      authenticated: true,
      user: { uid: "uid_123", emailVerified: true },
      profile: { onboardingStatus: "complete", username: "apoorvdesigns" },
      workspace: { id: "apoorvdesigns", slug: "apoorvdesigns" },
      nextRoute: "/dashboard"
    }
  })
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

const existingProject = {
  id: "project_existing",
  name: "Existing Retainer",
  kind: "client_linked",
  clientId: "client_1",
  clientName: "Client X",
  worth: 15000,
  currency: "INR",
  estimatedHours: 10,
  status: "active",
  description: "Ongoing support",
  tasks: [],
  linkedContractCount: 1,
  linkedInvoiceCount: 2
};

const cachedProject = {
  ...existingProject,
  id: "project_cached",
  name: "Cached Launch",
  clientId: "client_cached",
  clientName: "Cached Client",
  linkedContractCount: 0,
  linkedInvoiceCount: 0
};

describe("ProjectsPage", () => {
  beforeEach(() => {
    localStorage.clear();
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiDelete.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        return Promise.resolve({
          items: [{ id: "client_1", name: "Client X" }],
          totals: { totalClients: 1, totalExpectedRevenue: 40000, totalPaid: 0, totalOutstanding: 40000 },
          revenueMix: []
        });
      }

      if (path === "/v1/projects") {
        return Promise.resolve([existingProject]);
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });
  });

  it("renders the cached workspace project immediately while refreshing in the background", async () => {
    let resolveProjects: (projects: unknown[]) => void = () => undefined;
    const projectRefresh = new Promise((resolve) => {
      resolveProjects = resolve;
    });

    localStorage.setItem(
      "centralee.workspace.snapshots.apoorvdesigns:projects-page-v1",
      JSON.stringify({
        cachedAt: Date.now(),
        data: {
          clients: [
            {
              id: "client_cached",
              name: "Cached Client",
              sourceName: "Referral",
              sourceCostType: "free",
              acquisitionCost: 0,
              totalExpectedRevenue: 15000,
              totalPaid: 0,
              totalOutstanding: 15000,
              quality: "active",
              status: "active"
            }
          ],
          projects: [cachedProject]
        }
      })
    );

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        return Promise.resolve({
          items: [{ id: "client_1", name: "Client X" }],
          totals: { totalClients: 1, totalExpectedRevenue: 40000, totalPaid: 0, totalOutstanding: 40000 },
          revenueMix: []
        });
      }

      if (path === "/v1/projects") {
        return projectRefresh;
      }

      return Promise.reject(new Error(`Unexpected GET ${path}`));
    });

    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Cached Launch")).toBeInTheDocument();
    expect(apiGet).toHaveBeenCalledWith("/v1/projects", "firebase-token");

    resolveProjects([existingProject]);

    expect(await screen.findByText("Existing Retainer")).toBeInTheDocument();
  });

  it("renders the project workspace with add action and linked record indicators", async () => {
    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Existing Retainer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add project" })).toBeInTheDocument();
    expect(screen.getByLabelText("1 linked contract")).toBeInTheDocument();
    expect(screen.getByLabelText("2 linked invoices")).toBeInTheDocument();
  });

  it("creates a client-linked project from the dialog", async () => {
    apiPost.mockResolvedValue({
      id: "project_1",
      name: "Website build",
      kind: "client_linked",
      clientId: "client_1",
      clientName: "Client X",
      worth: 40000,
      currency: "INR",
      dueDate: "2026-07-12",
      estimatedHours: 30,
      status: "new",
      description: "Build the new site",
      tasks: [
        {
          id: "task_1",
          title: "Design homepage",
          status: "todo",
          estimatedHours: 8,
          subtasks: [
            {
              id: "subtask_1",
              title: "Hero section",
              status: "todo",
              estimatedHours: 3
            }
          ]
        }
      ],
      linkedContractCount: 0,
      linkedInvoiceCount: 0
    });

    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: "Add project" }));

    fireEvent.click(screen.getByRole("button", { name: /client linked/i }));
    fireEvent.change(screen.getByLabelText("Client"), { target: { value: "client_1" } });
    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Website build" } });
    fireEvent.change(screen.getByLabelText("Project worth"), { target: { value: "40000" } });
    fireEvent.change(screen.getByLabelText("Project deadline"), { target: { value: "2026-07-12" } });
    fireEvent.change(screen.getByLabelText("Estimated hours"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Build the new site" } });
    fireEvent.change(screen.getByLabelText("Task title"), { target: { value: "Design homepage" } });
    fireEvent.change(screen.getByLabelText("Task hours"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("Subtask title"), { target: { value: "Hero section" } });
    fireEvent.change(screen.getByLabelText("Subtask hours"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /add subtask/i }));
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/projects",
        expect.objectContaining({
          name: "Website build",
          kind: "client_linked",
          clientId: "client_1",
          worth: 40000,
          dueDate: "2026-07-12",
          estimatedHours: 30,
          description: "Build the new site",
          tasks: [
            expect.objectContaining({
              title: "Design homepage",
              subtasks: [expect.objectContaining({ title: "Hero section" })]
            })
          ]
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByText("Website build")).toBeInTheDocument();
  });

  it("edits and archives an existing project", async () => {
    apiPatch.mockResolvedValue({
      ...existingProject,
      name: "Existing Retainer Plus",
      worth: 25000,
      estimatedHours: 14,
      dueDate: "2026-08-01"
    });
    apiDelete.mockResolvedValue({
      ...existingProject,
      status: "archived"
    });

    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: /edit existing retainer/i }));

    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Existing Retainer Plus" } });
    fireEvent.change(screen.getByLabelText("Project worth"), { target: { value: "25000" } });
    fireEvent.change(screen.getByLabelText("Estimated hours"), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText("Project deadline"), { target: { value: "2026-08-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Save project" }));

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/projects/project_existing",
        expect.objectContaining({
          name: "Existing Retainer Plus",
          worth: 25000,
          estimatedHours: 14,
          dueDate: "2026-08-01"
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByText("Existing Retainer Plus")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /delete existing retainer plus/i }));

    await waitFor(() => {
      expect(apiDelete).toHaveBeenCalledWith("/v1/projects/project_existing", "firebase-token");
    });
  });
});
