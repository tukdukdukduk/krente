import type { CreateProposal, Lead, Proposal, ProposalConversion } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";

const defaultConversion: ProposalConversion = {
  project: true,
  contract: true,
  invoice: true
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const PROPOSALS_PAGE_SNAPSHOT_NAME = "proposals-page-v1";

export function ProposalsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [leads, setLeads] = useState<Lead[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [error, setError] = useState("");
  const [sourceLeadId, setSourceLeadId] = useState("");
  const [title, setTitle] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [value, setValue] = useState("");
  const [scope, setScope] = useState("");
  const [timeline, setTimeline] = useState("");
  const [terms, setTerms] = useState("");
  const [lineDescription, setLineDescription] = useState("");
  const [linePrice, setLinePrice] = useState("");
  const [conversionProposal, setConversionProposal] = useState<Proposal | null>(null);
  const [conversion, setConversion] = useState<ProposalConversion>(defaultConversion);
  const [conversionStatus, setConversionStatus] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ leads: Lead[]; proposals: Proposal[] }>(
      snapshotScope,
      PROPOSALS_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "proposals" in input ? { success: true, data: input as { leads: Lead[]; proposals: Proposal[] } } : { success: false }) }
    );
    if (cached) {
      setLeads(cached.leads);
      setProposals(cached.proposals);
    }

    // 2. Silent background revalidation
    Promise.all([apiGet<Lead[]>("/v1/leads", token), apiGet<Proposal[]>("/v1/proposals", token)])
      .then(([nextLeads, nextProposals]) => {
        setLeads(nextLeads);
        setProposals(nextProposals);
        saveWorkspaceSnapshot(snapshotScope, PROPOSALS_PAGE_SNAPSHOT_NAME, {
          leads: nextLeads,
          proposals: nextProposals
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load proposals."));
  }, [snapshotScope, token]);

  const totals = useMemo(
    () => ({
      draft: proposals.filter((proposal) => proposal.status === "draft").length,
      sent: proposals.filter((proposal) => proposal.status === "sent").length,
      accepted: proposals.filter((proposal) => proposal.status === "accepted").length
    }),
    [proposals]
  );
  const acceptedTasks = proposals.filter(
    (proposal) => proposal.status === "accepted" && proposal.conversionTaskStatus === "open"
  );

  function publicProposalLink(proposal: Proposal) {
    const workspaceSlug = session?.workspace?.slug ?? session?.workspace?.id;

    if (!proposal.publicToken || !workspaceSlug) {
      return "";
    }

    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return `${origin}/proposals/${workspaceSlug}/${proposal.id}/${proposal.publicToken}`;
  }

  function prefillFromLead(leadId: string) {
    setSourceLeadId(leadId);
    const lead = leads.find((item) => item.id === leadId);

    if (!lead) {
      return;
    }

    setTitle(lead.title);
    setContactName(lead.contactName ?? "");
    setContactEmail(lead.email ?? "");
    setValue(String(lead.value));
    setScope(lead.notes ?? "");
    setLineDescription(lead.title);
    setLinePrice(String(lead.value));
  }

  async function createProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    const unitPrice = Number(linePrice) || Number(value) || 0;
    const payload: CreateProposal = {
      ...(sourceLeadId ? { leadId: sourceLeadId } : {}),
      title,
      status: "draft",
      conversionTaskStatus: "none",
      contactName: contactName || undefined,
      contactEmail: contactEmail || undefined,
      value: Number(value) || unitPrice,
      currency: "INR",
      scope: scope || undefined,
      timeline: timeline || undefined,
      terms: terms || undefined,
      lineItems: lineDescription
        ? [
            {
              description: lineDescription,
              quantity: 1,
              unitPrice,
              total: unitPrice
            }
          ]
        : []
    };

    setError("");

    try {
      const created = await apiPost<Proposal>("/v1/proposals", payload, token);
      setProposals((current) => [created, ...current]);
      setTitle("");
      setContactName("");
      setContactEmail("");
      setValue("");
      setScope("");
      setTimeline("");
      setTerms("");
      setLineDescription("");
      setLinePrice("");
      setSourceLeadId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create proposal.");
    }
  }

  async function markAccepted(proposal: Proposal) {
    if (!token) {
      return;
    }

    setError("");
    setConversionStatus("");

    try {
      const updated = await apiPatch<Proposal>(
        `/v1/proposals/${proposal.id}`,
        {
          status: "accepted",
          conversionTaskStatus: "open"
        },
        token
      );
      setProposals((current) => current.map((item) => (item.id === proposal.id ? updated : item)));
      setConversion(defaultConversion);
      setConversionProposal(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark proposal accepted.");
    }
  }

  async function markSent(proposal: Proposal) {
    if (!token) {
      return;
    }

    setError("");
    setConversionStatus("");

    try {
      const updated = await apiPatch<Proposal>(`/v1/proposals/${proposal.id}`, { status: "sent" }, token);
      setProposals((current) => current.map((item) => (item.id === proposal.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark proposal sent.");
    }
  }

  async function saveConversion() {
    if (!token || !conversionProposal) {
      return;
    }

    setError("");
    setConversionStatus("");

    try {
      const updated = await apiPost<Proposal>(`/v1/proposals/${conversionProposal.id}/conversion`, conversion, token);
      setProposals((current) => current.map((item) => (item.id === conversionProposal.id ? updated : item)));
      setConversionProposal(updated);
      setConversionStatus("Next steps saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save next steps.");
    }
  }

  function toggleConversion(key: keyof ProposalConversion) {
    setConversion((current) => ({ ...current, [key]: !current[key] }));
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Proposals</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Create client-ready proposals from qualified leads, mark acceptance manually, and choose which next steps to prepare.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Draft proposals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.draft}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Sent proposals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.sent}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Accepted proposals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.accepted}</p>
        </div>
      </div>

      {acceptedTasks.length > 0 ? (
        <div className="rounded-md border border-line bg-white p-4">
          <h3 className="text-lg font-semibold">Accepted proposal tasks</h3>
          <div className="mt-4 space-y-2">
            {acceptedTasks.map((proposal) => (
              <div className="flex items-center justify-between gap-3 rounded border border-line px-3 py-2 text-sm" key={proposal.id}>
                <div>
                  <div className="font-medium">{proposal.title}</div>
                  <div className="text-neutral-500">Accepted. Choose the project, contract, or invoice records to prepare.</div>
                </div>
                <button
                  className="rounded bg-accent px-3 py-2 text-sm font-medium text-white"
                  onClick={() => {
                    setConversion(defaultConversion);
                    setConversionProposal(proposal);
                    setConversionStatus("");
                  }}
                  type="button"
                >
                  Choose next steps
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={createProposal}>
        <div>
          <h3 className="text-lg font-semibold">New proposal</h3>
          <p className="mt-1 text-sm text-neutral-500">Choose a lead to prefill the draft, then edit the commercial details.</p>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Source lead</span>
          <select
            aria-label="Source lead"
            className="rounded border border-line px-3 py-2"
            onChange={(event) => prefillFromLead(event.target.value)}
            value={sourceLeadId}
          >
            <option value="">No lead selected</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                Lead: {lead.title}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Proposal title</span>
            <input aria-label="Proposal title" className="rounded border border-line px-3 py-2" onChange={(event) => setTitle(event.target.value)} required value={title} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Contact name</span>
            <input aria-label="Contact name" className="rounded border border-line px-3 py-2" onChange={(event) => setContactName(event.target.value)} value={contactName} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Contact email</span>
            <input aria-label="Contact email" className="rounded border border-line px-3 py-2" onChange={(event) => setContactEmail(event.target.value)} type="email" value={contactEmail} />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Value</span>
            <input aria-label="Value" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setValue(event.target.value)} type="number" value={value} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Timeline</span>
            <input aria-label="Timeline" className="rounded border border-line px-3 py-2" onChange={(event) => setTimeline(event.target.value)} value={timeline} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Terms</span>
            <input aria-label="Terms" className="rounded border border-line px-3 py-2" onChange={(event) => setTerms(event.target.value)} value={terms} />
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Scope</span>
          <textarea aria-label="Scope" className="rounded border border-line px-3 py-2" onChange={(event) => setScope(event.target.value)} value={scope} />
        </label>

        <div className="grid gap-3 rounded border border-line p-3 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span>Line item description</span>
            <input aria-label="Line item description" className="rounded border border-line px-3 py-2" onChange={(event) => setLineDescription(event.target.value)} value={lineDescription} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Line item price</span>
            <input aria-label="Line item price" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setLinePrice(event.target.value)} type="number" value={linePrice} />
          </label>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex justify-end">
          <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" type="submit">
            Create proposal
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Proposal</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Value</th>
              <th className="p-3">Status</th>
              <th className="p-3">Share link</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {proposals.map((proposal) => (
              <tr className="border-b border-line last:border-0" key={proposal.id}>
                <td className="p-3">
                  <div className="font-medium">{proposal.title}</div>
                  <div className="text-neutral-500">{proposal.scope ?? "No scope stored yet"}</div>
                </td>
                <td className="p-3">
                  <div>{proposal.contactName ?? "No contact"}</div>
                  <div className="text-neutral-500">{proposal.contactEmail}</div>
                </td>
                <td className="p-3">
                  {proposal.currency} {proposal.value}
                </td>
                <td className="p-3">{titleCase(proposal.status)}</td>
                <td className="p-3">
                  {publicProposalLink(proposal) ? (
                    <input
                      aria-label={`Public link for ${proposal.title}`}
                      className="w-64 rounded border border-line px-2 py-1 text-xs"
                      readOnly
                      value={publicProposalLink(proposal)}
                    />
                  ) : (
                    <span className="text-neutral-500">Created after save</span>
                  )}
                </td>
                <td className="p-3">
                  {proposal.status === "draft" ? (
                    <button
                      className="mr-2 rounded border border-line px-3 py-2 text-sm"
                      onClick={() => markSent(proposal)}
                      type="button"
                    >
                      Mark sent
                    </button>
                  ) : null}
                  {proposal.status !== "accepted" ? (
                    <button
                      aria-label={`Mark ${proposal.title} accepted`}
                      className="rounded border border-line px-3 py-2 text-sm"
                      onClick={() => markAccepted(proposal)}
                      type="button"
                    >
                      Mark accepted
                    </button>
                  ) : (
                    <span className="text-neutral-500">Accepted</span>
                  )}
                </td>
              </tr>
            ))}
            {proposals.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={6}>
                  No proposals yet. Create one from a qualified lead.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {conversionProposal ? (
        <div className="rounded-md border border-line bg-white p-4 shadow-sm" role="dialog" aria-modal="false">
          <h3 className="text-lg font-semibold">Create next steps from this proposal?</h3>
          <p className="mt-1 text-sm text-neutral-500">Choose the downstream records you want to prepare after acceptance.</p>
          <div className="mt-4 grid gap-2 text-sm">
            {(["project", "contract", "invoice"] as const).map((key) => (
              <label className="flex items-center gap-2" key={key}>
                <input checked={conversion[key]} onChange={() => toggleConversion(key)} type="checkbox" />
                <span>{titleCase(key)}</span>
              </label>
            ))}
          </div>
          {conversionStatus ? <p className="mt-3 text-sm text-green-700">{conversionStatus}</p> : null}
          <div className="mt-4 flex justify-end">
            <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" onClick={saveConversion} type="button">
              Save next steps
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
