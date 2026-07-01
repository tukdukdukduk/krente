import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContractsPage } from "../src/pages/ContractsPage";

vi.mock("../src/auth/AuthProvider", () => ({
  useAuth: () => ({ token: "firebase-token" })
}));

const apiGet = vi.fn();
const apiPost = vi.fn();
const apiPatch = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
  apiPatch: (...args: unknown[]) => apiPatch(...args)
}));

describe("ContractsPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
    apiGet.mockResolvedValue([
      {
        id: "contract_1",
        title: "Retainer agreement",
        status: "sent",
        templateId: "retainer",
        linkedMode: "standalone",
        content: "Retainer terms",
        frozenContent: "Retainer terms",
        contentHash: "content_hash",
        recipientName: "Meera Shah",
        recipientEmail: "meera@example.com",
        linkedSnapshot: {},
        auditTrail: []
      }
    ]);
  });

  it("creates and sends contracts from the contracts page", async () => {
    apiPost.mockImplementation((path: string) => {
      if (path === "/v1/contracts/contract_1/send") {
        return Promise.resolve({
          contract: {
            id: "contract_1",
            title: "Retainer agreement",
            status: "sent",
            templateId: "retainer",
            linkedMode: "standalone",
            content: "Retainer terms",
            frozenContent: "Retainer terms",
            contentHash: "content_hash",
            recipientName: "Meera Shah",
            recipientEmail: "meera@example.com",
            linkedSnapshot: {},
            auditTrail: []
          },
          signingPath: "/contracts/sign/apoorvdesigns.contract-token",
          expiresAt: "2026-07-08T10:00:00.000Z"
        });
      }

      return Promise.resolve({
        id: "contract_2",
        title: "General service agreement",
        status: "draft",
        templateId: "general_service",
        linkedMode: "standalone",
        content: "Agreement body",
        recipientName: "Client X",
        recipientEmail: "client@example.com",
        linkedSnapshot: {},
        auditTrail: []
      });
    });

    render(<ContractsPage />);

    expect(await screen.findByText("Retainer agreement")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Contract title"), { target: { value: "General service agreement" } });
    fireEvent.change(screen.getByLabelText("Recipient name"), { target: { value: "Client X" } });
    fireEvent.change(screen.getByLabelText("Recipient email"), { target: { value: "client@example.com" } });
    fireEvent.change(screen.getByLabelText("Contract content"), { target: { value: "Agreement body" } });
    fireEvent.click(screen.getByRole("button", { name: /create contract/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/contracts",
        expect.objectContaining({
          title: "General service agreement",
          recipientEmail: "client@example.com"
        }),
        "firebase-token"
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /send retainer agreement/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith("/v1/contracts/contract_1/send", {}, "firebase-token");
    });

    expect(await screen.findByText("Open signer link")).toHaveAttribute("href", "/contracts/sign/apoorvdesigns.contract-token");
    expect(screen.getByText(/apoorvdesigns\.contract-token/)).toBeInTheDocument();
  });
});
