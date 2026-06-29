import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsPage } from "../src/pages/SettingsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPatch = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPatch: (...args: unknown[]) => apiPatch(...args)
}));

describe("SettingsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPatch.mockReset();

    apiGet.mockResolvedValue({
      businessName: "Studio Orbit",
      contactName: "Apoorv",
      email: "billing@orbit.test",
      phone: "9999999999",
      address: "Bengaluru",
      currency: "INR",
      invoicePrefix: "INV",
      defaultDueDays: 7,
      defaultNotes: "Thanks for the project.",
      paymentMethods: [
        {
          id: "pm_upi",
          label: "UPI",
          type: "upi",
          details: "orbit@upi"
        }
      ],
      taxRates: [{ id: "tax_gst", label: "GST", rate: 18 }]
    });
  });

  it("loads invoice settings and saves updated defaults", async () => {
    apiPatch.mockResolvedValue({
      businessName: "Studio Orbit Labs",
      contactName: "Apoorv",
      email: "billing@orbit.test",
      phone: "9999999999",
      address: "Bengaluru",
      legalName: "Apoorv Sharma",
      worksSolo: true,
      currency: "INR",
      invoicePrefix: "ORB",
      defaultDueDays: 14,
      defaultNotes: "Thanks for the project.",
      paymentMethods: [
        {
          id: "pm_upi",
          label: "UPI",
          type: "upi",
          details: "orbit@upi"
        }
      ],
      taxRates: [{ id: "tax_gst", label: "GST", rate: 18 }],
      meetingBookingEnabled: true,
      meetingAvailability: [{ id: "avail_mon", day: "monday", startTime: "10:00", endTime: "18:00" }]
    });

    render(<SettingsPage />);

    expect(await screen.findByDisplayValue("Studio Orbit")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Legal name"), { target: { value: "Apoorv Sharma" } });
    fireEvent.click(screen.getByLabelText("I work alone"));
    fireEvent.change(screen.getByLabelText("Business name"), { target: { value: "Studio Orbit Labs" } });
    fireEvent.change(screen.getByLabelText("Invoice prefix"), { target: { value: "ORB" } });
    fireEvent.change(screen.getByLabelText("Default due days"), { target: { value: "14" } });
    fireEvent.click(screen.getByLabelText("Enable meeting booking"));
    fireEvent.click(screen.getByRole("button", { name: /add availability window/i }));
    fireEvent.change(screen.getByLabelText("Meeting day"), { target: { value: "monday" } });
    fireEvent.change(screen.getByLabelText("Start time"), { target: { value: "10:00" } });
    fireEvent.change(screen.getByLabelText("End time"), { target: { value: "18:00" } });
    fireEvent.click(screen.getByRole("button", { name: /save settings/i }));

    await waitFor(() => {
      expect(apiPatch).toHaveBeenCalledWith(
        "/v1/settings",
        expect.objectContaining({
          legalName: "Apoorv Sharma",
          worksSolo: true,
          businessName: "Studio Orbit Labs",
          invoicePrefix: "ORB",
          defaultDueDays: 14,
          paymentMethods: [expect.objectContaining({ id: "pm_upi", label: "UPI" })],
          meetingBookingEnabled: true,
          meetingAvailability: [
            expect.objectContaining({
              day: "monday",
              startTime: "10:00",
              endTime: "18:00"
            })
          ]
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByDisplayValue("Studio Orbit Labs")).toBeInTheDocument();
  });
});
