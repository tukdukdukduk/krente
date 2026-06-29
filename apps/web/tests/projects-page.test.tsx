import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectsPage } from "../src/pages/ProjectsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("ProjectsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/clients") {
        return Promise.resolve({
          items: [{ id: "client_1", name: "Client X" }],
          totals: { totalClients: 1, totalExpectedRevenue: 40000, totalPaid: 0, totalOutstanding: 40000 },
          revenueMix: []
        });
      }

      return Promise.resolve([
        {
          id: "project_existing",
          name: "Existing Retainer",
          kind: "standalone",
          worth: 15000,
          currency: "INR",
          estimatedHours: 10,
          status: "active",
          tasks: []
        }
      ]);
    });
  });

  it("creates a client-linked project with task and subtask details", async () => {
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
      ]
    });

    render(<ProjectsPage />);

    expect(await screen.findByText("Existing Retainer")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Project type"), { target: { value: "client_linked" } });
    fireEvent.change(screen.getByLabelText("Client"), { target: { value: "client_1" } });
    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Website build" } });
    fireEvent.change(screen.getByLabelText("Project worth"), { target: { value: "40000" } });
    fireEvent.change(screen.getByLabelText("Project deadline"), { target: { value: "2026-07-12" } });
    fireEvent.change(screen.getByLabelText("Estimated hours"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Task title"), { target: { value: "Design homepage" } });
    fireEvent.change(screen.getByLabelText("Task hours"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("Subtask title"), { target: { value: "Hero section" } });
    fireEvent.change(screen.getByLabelText("Subtask hours"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /add subtask/i }));
    fireEvent.click(screen.getByRole("button", { name: /add task/i }));
    fireEvent.click(screen.getByRole("button", { name: /create project/i }));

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
    expect(screen.getByText("Client X")).toBeInTheDocument();
    expect(screen.getByText("1 task")).toBeInTheDocument();
  });
});
