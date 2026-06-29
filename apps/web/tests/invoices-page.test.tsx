import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvoicesPage } from "../src/pages/InvoicesPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("InvoicesPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();

    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/settings") {
        return Promise.resolve({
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
          taxRates: []
        });
      }

      if (path === "/v1/projects") {
        return Promise.resolve([]);
      }

      return Promise.resolve([
        {
          id: "invoice_existing",
          invoiceNumber: "INV-0001",
          status: "sent",
          linkedMode: "standalone",
          issueDate: "2026-06-01",
          dueDate: "2026-06-08",
          currency: "INR",
          lineItems: [],
          subtotal: 10000,
          taxTotal: 0,
          discountTotal: 0,
          total: 10000,
          selectedPaymentMethodIds: ["pm_upi"],
          recipientSnapshot: {
            name: "Client X",
            companyName: "Sunline",
            email: "clientx@sunline.test"
          },
          senderSnapshot: {
            name: "Apoorv",
            companyName: "Studio Orbit",
            email: "billing@orbit.test"
          },
          paymentMethodsSnapshot: [
            {
              id: "pm_upi",
              label: "UPI",
              type: "upi",
              details: "orbit@upi"
            }
          ],
          defaultsSnapshot: {
            invoicePrefix: "INV",
            defaultDueDays: 7,
            defaultNotes: "Thanks for the project.",
            taxRates: []
          }
        }
      ]);
    });
  });

  it("creates a standalone invoice with a manual recipient and selected payment method", async () => {
    apiPost.mockResolvedValue({
      id: "invoice_1",
      invoiceNumber: "INV-0002",
      status: "draft",
      linkedMode: "standalone",
      issueDate: "2026-06-29",
      dueDate: "2026-07-06",
      currency: "INR",
      lineItems: [
        {
          id: "line_1",
          description: "Landing page design",
          quantity: 1,
          unitPrice: 15000,
          total: 15000
        }
      ],
      subtotal: 15000,
      taxTotal: 0,
      discountTotal: 0,
      total: 15000,
      selectedPaymentMethodIds: ["pm_upi"],
      recipientSnapshot: {
        name: "Meera Shah",
        companyName: "Sunline",
        email: "meera@sunline.test"
      },
      senderSnapshot: {
        name: "Apoorv",
        companyName: "Studio Orbit",
        email: "billing@orbit.test"
      },
      paymentMethodsSnapshot: [
        {
          id: "pm_upi",
          label: "UPI",
          type: "upi",
          details: "orbit@upi"
        }
      ],
      defaultsSnapshot: {
        invoicePrefix: "INV",
        defaultDueDays: 7,
        defaultNotes: "Thanks for the project.",
        taxRates: []
      }
    });

    render(<InvoicesPage />);

    expect(await screen.findByText("INV-0001")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Invoice mode"), { target: { value: "standalone" } });
    fireEvent.change(screen.getByLabelText("Recipient name"), { target: { value: "Meera Shah" } });
    fireEvent.change(screen.getByLabelText("Recipient company"), { target: { value: "Sunline" } });
    fireEvent.change(screen.getByLabelText("Recipient email"), { target: { value: "meera@sunline.test" } });
    fireEvent.change(screen.getByLabelText("Issue date"), { target: { value: "2026-06-29" } });
    fireEvent.change(screen.getByLabelText("Due date"), { target: { value: "2026-07-06" } });
    fireEvent.change(screen.getByLabelText("Line item description"), { target: { value: "Landing page design" } });
    fireEvent.change(screen.getByLabelText("Line item quantity"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Line item price"), { target: { value: "15000" } });
    fireEvent.click(screen.getByLabelText("Use payment method UPI"));
    fireEvent.click(screen.getByRole("button", { name: /create invoice/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/invoices",
        expect.objectContaining({
          linkedMode: "standalone",
          selectedPaymentMethodIds: ["pm_upi"],
          recipientSnapshot: expect.objectContaining({
            name: "Meera Shah",
            companyName: "Sunline"
          })
        }),
        "firebase-token"
      );
    });

    expect(await screen.findByText("INV-0002")).toBeInTheDocument();
  });
});
