import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardPage } from "../src/pages/DashboardPage";

const refreshSession = vi.fn();
const authState = {
  token: "firebase-token",
  session: {
    user: {
      uid: "uid_123",
      email: "user@example.com",
      name: "Apoorv"
    },
    profile: {
      onboardingStatus: "complete",
      username: "apoorvdesigns",
      dashboardIntroSeen: false
    },
    workspace: {
      id: "apoorvdesigns",
      slug: "apoorvdesigns"
    }
  },
  refreshSession
};

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => authState
}));

const apiGet = vi.fn();
const apiPost = vi.fn();
const apiPatch = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPatch: (...args: unknown[]) => apiPatch(...args)
}));

describe("DashboardPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    refreshSession.mockReset();
    authState.session.profile.dashboardIntroSeen = false;

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/dashboard") {
        return Promise.resolve({
          metrics: {
            activeClients: 3,
            openInvoices: 2,
            overdueInvoices: 1,
            pipelineValue: 120000,
            upcomingMeetings: 0,
            dueThisWeek: 4
          },
          urgentItems: [
            {
              id: "event_1",
              type: "invoice_overdue",
              title: "INV-0004 is overdue",
              date: "2026-06-29",
              status: "overdue",
              priority: "high",
              sourceLabel: "Invoice",
              sourcePath: "/invoices",
              sourceId: "invoice_4",
              description: "Sunline"
            }
          ],
          calendarEvents: [
            {
              id: "event_1",
              type: "invoice_overdue",
              title: "INV-0004 is overdue",
              date: "2026-06-29",
              status: "overdue",
              priority: "high",
              sourceLabel: "Invoice",
              sourcePath: "/invoices",
              sourceId: "invoice_4",
              description: "Sunline"
            },
            {
              id: "event_2",
              type: "project_deadline",
              title: "Website build deadline",
              date: "2026-06-30",
              status: "upcoming",
              priority: "medium",
              sourceLabel: "Project",
              sourcePath: "/projects",
              sourceId: "project_1",
              description: "Client X"
            }
          ],
          upcomingEvents: [
            {
              id: "event_2",
              type: "project_deadline",
              title: "Website build deadline",
              date: "2026-06-30",
              status: "upcoming",
              priority: "medium",
              sourceLabel: "Project",
              sourcePath: "/projects",
              sourceId: "project_1",
              description: "Client X"
            }
          ],
          manualReminders: [
            {
              id: "reminder_1",
              title: "Follow up on revised quote",
              date: "2026-06-30",
              notes: "Ask about budget approval",
              status: "open",
              priority: "medium"
            }
          ]
        });
      }

      if (path === "/v1/notifications") {
        return Promise.resolve([
          {
            id: "meeting_1",
            projectId: "project_1",
            projectName: "Orbit Site",
            clientName: "Client X",
            clientEmail: "client@example.com",
            requestedStartAt: "2026-07-01T10:00:00.000Z",
            requestedEndAt: "2026-07-01T11:00:00.000Z",
            requestedTimezone: "Asia/Kolkata",
            status: "pending"
          }
        ]);
      }

      return Promise.resolve([
        {
          id: "reminder_1",
          title: "Follow up on revised quote",
          date: "2026-06-30",
          notes: "Ask about budget approval",
          status: "open",
          priority: "medium"
        }
      ]);
    });
  });

  it("shows the first-run dashboard intro and persists dismissal", async () => {
    apiPost.mockImplementation((path: string) => {
      if (path === "/v1/auth/dashboard-intro/complete") {
        return Promise.resolve({ ok: true });
      }

      return Promise.reject(new Error(`Unexpected POST ${path}`));
    });

    render(<DashboardPage />);

    expect(await screen.findByText("Welcome to your dashboard")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    expect(screen.getByText("Revenue snapshot")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^next$/i }));
    expect(screen.getByText("Task and reminder desk")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /start exploring/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith("/v1/auth/dashboard-intro/complete", {}, "firebase-token");
    });
    expect(refreshSession).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.queryByText("Welcome to your dashboard")).not.toBeInTheDocument();
    });
  });

  it("renders dashboard metrics, shows hovered date events, creates reminders, and marks reminders done", async () => {
    authState.session.profile.dashboardIntroSeen = true;

    apiPost.mockResolvedValue({
      id: "reminder_2",
      title: "Send contract reminder",
      date: "2099-07-01",
      notes: "Retainer follow-up",
      status: "open",
      priority: "high"
    });

    apiPatch.mockResolvedValue({
      id: "reminder_1",
      title: "Follow up on revised quote",
      date: "2026-06-30",
      notes: "Ask about budget approval",
      status: "done",
      priority: "medium"
    });

    render(<DashboardPage />);

    expect(await screen.findByText("120000")).toBeInTheDocument();
    expect(screen.getByText("Open invoices")).toBeInTheDocument();
    expect(screen.getByText("INV-0004 is overdue")).toBeInTheDocument();
    expect(screen.getByText("Website build deadline")).toBeInTheDocument();
    expect(await screen.findByText("Meeting requests")).toBeInTheDocument();
    expect(screen.getByText("Client X")).toBeInTheDocument();

    fireEvent.mouseEnter(screen.getByRole("button", { name: "June 29, 2026" }));
    expect(await screen.findByText("Events on June 29, 2026")).toBeInTheDocument();
    expect(screen.getByText("Sunline")).toBeInTheDocument();

    apiPost.mockResolvedValueOnce({
      id: "meeting_1",
      projectId: "project_1",
      projectName: "Orbit Site",
      clientName: "Client X",
      clientEmail: "client@example.com",
      requestedStartAt: "2026-07-01T10:00:00.000Z",
      requestedEndAt: "2026-07-01T11:00:00.000Z",
      requestedTimezone: "Asia/Kolkata",
      status: "confirmed",
      googleMeetUrl: "https://meet.google.com/test-room"
    });

    fireEvent.click(screen.getByRole("button", { name: /confirm client x/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/meetings/meeting_1/confirm",
        {},
        "firebase-token"
      );
    });

    fireEvent.change(screen.getByLabelText("Reminder title"), { target: { value: "Send contract reminder" } });
    fireEvent.change(screen.getByLabelText("Reminder date"), { target: { value: "2099-07-01" } });
    fireEvent.change(screen.getByLabelText("Reminder notes"), { target: { value: "Retainer follow-up" } });
    fireEvent.change(screen.getByLabelText("Reminder priority"), { target: { value: "high" } });
    fireEvent.click(screen.getByRole("button", { name: /add reminder/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/dashboard/reminders",
        expect.objectContaining({
          title: "Send contract reminder",
          date: "2099-07-01",
          notes: "Retainer follow-up",
          priority: "high"
        }),
        "firebase-token"
      );
    });

    expect(await screen.findAllByText("Send contract reminder")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: /mark follow up on revised quote done/i }));

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/dashboard/reminders/reminder_1",
        { status: "done" },
        "firebase-token"
      );
    });
  });
});
