import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentsPage } from "../src/pages/PaymentsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("PaymentsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiGet.mockImplementation((path: string) => {
      if (path === "/v1/money") {
        return Promise.resolve({
          currency: "INR",
          receivables: 50000,
          overdue: 10000,
          paidThisMonth: 30000,
          expensesThisMonth: 8000,
          taxLiability: 5400,
          profitThisMonth: 22000,
          cashPosition: 30000,
          forecastPipelineValue: 120000,
          forecastLeadValue: 50000,
          accounts: [{ id: "cash", code: "1000", name: "Cash", type: "asset", status: "active" }],
          profitAndLoss: { income: 30000, expenses: 8000, netProfit: 22000 },
          balanceSheet: { assets: 80000, liabilities: 5400, equity: 74600 },
          cashFlow: { inflows: 30000, outflows: 8000, netCashFlow: 22000 }
        });
      }

      if (path === "/v1/money/entries") {
        return Promise.resolve([]);
      }

      if (path === "/v1/money/journal-entries") {
        return Promise.resolve([]);
      }

      return Promise.resolve([{ id: "cash", code: "1000", name: "Cash", type: "asset", status: "active" }]);
    });
  });

  it("renders accounting summaries and creates manual money entries", async () => {
    apiPost.mockResolvedValue({
      id: "entry_1",
      type: "expense",
      amount: 8000,
      currency: "INR",
      occurredOn: "2026-07-01",
      description: "Software subscription"
    });

    render(<PaymentsPage />);

    expect(await screen.findByText("INR 50000")).toBeInTheDocument();
    expect(screen.getByText("Profit and loss")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Entry type"), { target: { value: "expense" } });
    fireEvent.change(screen.getByLabelText("Entry amount"), { target: { value: "8000" } });
    fireEvent.change(screen.getByLabelText("Entry date"), { target: { value: "2026-07-01" } });
    fireEvent.change(screen.getByLabelText("Entry description"), { target: { value: "Software subscription" } });
    fireEvent.click(screen.getByRole("button", { name: /record money entry/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/money/entries",
        expect.objectContaining({
          type: "expense",
          amount: 8000,
          description: "Software subscription"
        }),
        "firebase-token"
      );
    });
  });
});
