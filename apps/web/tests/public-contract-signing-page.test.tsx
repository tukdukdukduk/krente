import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { PublicContractSigningPage } from "../src/pages/PublicContractSigningPage";

const apiGet = vi.fn();
const apiPost = vi.fn();

vi.mock("../src/lib/apiClient", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args)
}));

describe("PublicContractSigningPage", () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiPost.mockReset();
    apiGet.mockResolvedValue({
      contractId: "contract_1",
      title: "General service agreement",
      content: "Agreement body",
      recipientName: "Meera Shah",
      recipientEmail: "meera@example.com",
      senderName: "Apoorv",
      contentHash: "content_hash",
      expiresAt: "2026-07-08T10:00:00.000Z"
    });
  });

  it("submits signer consent and typed signature", async () => {
    apiPost.mockResolvedValue({
      id: "contract_1",
      title: "General service agreement",
      status: "signed",
      templateId: "general_service",
      linkedMode: "standalone",
      content: "Agreement body",
      recipientName: "Meera Shah",
      recipientEmail: "meera@example.com",
      linkedSnapshot: {},
      auditTrail: [],
      signatureCertificate: {
        signerName: "Meera Shah",
        signerEmail: "meera@example.com",
        signedAt: "2026-07-01T10:30:00.000Z",
        ipAddress: "203.0.113.10",
        userAgent: "Mozilla/5.0",
        contentHash: "content_hash",
        signatureHash: "signature_hash",
        auditHash: "signed_hash"
      }
    });

    render(
      <MemoryRouter initialEntries={["/contracts/sign/signing-token"]}>
        <Routes>
          <Route element={<PublicContractSigningPage />} path="/contracts/sign/:signingToken" />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("General service agreement")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Signer name"), { target: { value: "Meera Shah" } });
    fireEvent.change(screen.getByLabelText("Signer email"), { target: { value: "meera@example.com" } });
    fireEvent.change(screen.getByLabelText("Typed signature"), { target: { value: "Meera Shah" } });
    fireEvent.click(screen.getByLabelText(/I consent/i));
    fireEvent.click(screen.getByRole("button", { name: /sign contract/i }));

    await waitFor(() => {
      expect(apiPost).toHaveBeenCalledWith(
        "/v1/public/contracts/signing-token/sign",
        {
          signerName: "Meera Shah",
          signerEmail: "meera@example.com",
          typedSignature: "Meera Shah",
          consentAccepted: true
        }
      );
    });

    expect(await screen.findByText("Contract signed")).toBeInTheDocument();
  });
});
