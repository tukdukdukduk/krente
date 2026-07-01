import type { Proposal } from "@centralee/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiGet, apiPost } from "../lib/apiClient";

export function PublicProposalPage() {
  const { username = "", proposalId = "", publicToken = "" } = useParams();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!username || !proposalId || !publicToken) {
      return;
    }

    apiGet<Proposal>(`/v1/public/proposals/${username}/${proposalId}/${publicToken}`)
      .then(setProposal)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this proposal."));
  }, [proposalId, publicToken, username]);

  async function decide(action: "accept" | "decline") {
    if (!username || !proposalId || !publicToken) {
      return;
    }

    setError("");
    setStatus("");

    try {
      const updated = await apiPost<Proposal>(
        `/v1/public/proposals/${username}/${proposalId}/${publicToken}/${action}`,
        {}
      );
      setProposal(updated);
      setStatus(action === "accept" ? "Proposal accepted. The freelancer will prepare the next steps." : "Proposal declined.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this proposal.");
    }
  }

  const lineItemsTotal = proposal?.lineItems.reduce((sum, item) => sum + item.total, 0) ?? 0;
  const total = lineItemsTotal > 0 ? lineItemsTotal : proposal?.value ?? 0;

  return (
    <main className="min-h-screen bg-paper px-5 py-10 text-ink">
      <section className="mx-auto max-w-4xl space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase text-accent">Proposal</p>
          <h1 className="mt-2 text-3xl font-semibold">{proposal?.title ?? "Loading proposal..."}</h1>
          <p className="mt-3 max-w-2xl text-neutral-600">
            Review the scope, timeline, terms, and commercial summary. Accepting this proposal notifies the freelancer to prepare next steps.
          </p>
        </div>

        {proposal ? (
          <>
            <div className="rounded-md border border-line bg-white p-4">
              <h2 className="text-lg font-semibold">Scope</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-700">{proposal.scope ?? "No scope details were added."}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-md border border-line bg-white p-4">
                <h2 className="text-lg font-semibold">Timeline</h2>
                <p className="mt-2 text-sm text-neutral-700">{proposal.timeline ?? "Timeline to be confirmed."}</p>
              </div>
              <div className="rounded-md border border-line bg-white p-4">
                <h2 className="text-lg font-semibold">Terms</h2>
                <p className="mt-2 text-sm text-neutral-700">{proposal.terms ?? "Terms to be confirmed."}</p>
              </div>
            </div>

            <div className="rounded-md border border-line bg-white">
              <div className="border-b border-line p-4">
                <h2 className="text-lg font-semibold">Commercials</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-neutral-50 text-left text-neutral-500">
                    <tr>
                      <th className="p-3">Item</th>
                      <th className="p-3">Qty</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposal.lineItems.map((item) => (
                      <tr className="border-b border-line last:border-0" key={item.id}>
                        <td className="p-3">{item.description}</td>
                        <td className="p-3">{item.quantity}</td>
                        <td className="p-3">{proposal.currency} {item.unitPrice}</td>
                        <td className="p-3">{proposal.currency} {item.total}</td>
                      </tr>
                    ))}
                    {proposal.lineItems.length === 0 ? (
                      <tr>
                        <td className="p-4 text-neutral-500" colSpan={4}>
                          No line items were added.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-line p-4 text-right font-semibold">
                Total: {proposal.currency} {total}
              </div>
            </div>

            <div className="rounded-md border border-line bg-white p-4">
              <h2 className="text-lg font-semibold">Decision</h2>
              <p className="mt-1 text-sm text-neutral-500">Current status: {proposal.status.replace(/_/g, " ")}</p>
              {proposal.status === "accepted" || proposal.status === "declined" ? null : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" onClick={() => decide("accept")} type="button">
                    Accept proposal
                  </button>
                  <button className="rounded border border-line px-4 py-2 text-sm" onClick={() => decide("decline")} type="button">
                    Decline
                  </button>
                </div>
              )}
            </div>
          </>
        ) : null}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {status ? <p className="text-sm text-green-700">{status}</p> : null}
      </section>
    </main>
  );
}
