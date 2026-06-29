import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PublicProjectPortalPage } from "../src/pages/PublicProjectPortalPage";

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("PublicProjectPortalPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();

    apiGet.mockResolvedValue({
      projectId: "project_1",
      projectName: "Orbit Site",
      projectSlug: "orbit-site",
      clientName: "Client X",
      meetingBookingEnabled: true,
      meetingAvailability: [{ id: "avail_mon", day: "monday", startTime: "10:00", endTime: "18:00" }],
      workspaceTimeZone: "Asia/Kolkata"
    });

    apiPost.mockResolvedValue({
      id: "meeting_1",
      projectId: "project_1",
      projectName: "Orbit Site",
      clientName: "Client X",
      clientEmail: "client@example.com",
      requestedStartAt: "2026-07-01T10:00:00.000Z",
      requestedEndAt: "2026-07-01T11:00:00.000Z",
      requestedTimezone: "Asia/Kolkata",
      status: "pending"
    });
  });

  it("loads the public project portal and submits a meeting request", async () => {
    render(
      <MemoryRouter initialEntries={["/projects/apoorvdesigns/orbit-site"]}>
        <Routes>
          <Route path="/projects/:username/:projectSlug" element={<PublicProjectPortalPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("Orbit Site")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Client name"), { target: { value: "Client X" } });
    fireEvent.change(screen.getByLabelText("Client email"), { target: { value: "client@example.com" } });
    fireEvent.change(screen.getByLabelText("Requested start"), { target: { value: "2026-07-01T10:00" } });
    fireEvent.change(screen.getByLabelText("Requested end"), { target: { value: "2026-07-01T11:00" } });
    fireEvent.click(screen.getByRole("button", { name: /request meeting/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/public/projects/apoorvdesigns/orbit-site/meetings",
        expect.objectContaining({
          clientName: "Client X",
          clientEmail: "client@example.com"
        })
      );
    });

    expect(await screen.findByText(/request received/i)).toBeInTheDocument();
  });

  it("hides the booking form when meeting requests are disabled", async () => {
    apiGet.mockResolvedValueOnce({
      projectId: "project_1",
      projectName: "Orbit Site",
      projectSlug: "orbit-site",
      clientName: "Client X",
      meetingBookingEnabled: false,
      meetingAvailability: [],
      workspaceTimeZone: "Asia/Kolkata"
    });

    render(
      <MemoryRouter initialEntries={["/projects/apoorvdesigns/orbit-site"]}>
        <Routes>
          <Route path="/projects/:username/:projectSlug" element={<PublicProjectPortalPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("Orbit Site")).toBeInTheDocument();
    expect(screen.getByText(/meeting requests are not enabled/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /request meeting/i })).not.toBeInTheDocument();
  });
});
