import type { Lead, LeadSource } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";

const LEAD_STATUS_OPTIONS: Array<{ value: Lead["leadStatus"]; label: string }> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "closed", label: "Closed" },
  { value: "lost", label: "Lost" }
];

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const LEADS_PAGE_SNAPSHOT_NAME = "leads-page-v1";

export function LeadsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadError, setLeadError] = useState("");
  const [leadTitle, setLeadTitle] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [customSourceName, setCustomSourceName] = useState("");
  const [customSourceCostType, setCustomSourceCostType] = useState("free");
  const [leadValue, setLeadValue] = useState("");
  const [notes, setNotes] = useState("");
  const [leadStatus, setLeadStatus] = useState<Lead["leadStatus"]>("new");
  const [editingLeadId, setEditingLeadId] = useState("");
  const [editingTitle, setEditingTitle] = useState("");
  const [editingContactName, setEditingContactName] = useState("");
  const [editingEmail, setEditingEmail] = useState("");
  const [editingPhone, setEditingPhone] = useState("");
  const [editingLeadStatus, setEditingLeadStatus] = useState<Lead["leadStatus"]>("new");
  const [editingLeadValue, setEditingLeadValue] = useState("");
  const [editingNotes, setEditingNotes] = useState("");

  const selectedSource = useMemo(
    () => sources.find((source) => source.id === selectedSourceId),
    [selectedSourceId, sources]
  );

  async function loadData(activeToken: string) {
    const [nextSources, nextLeads] = await Promise.all([
      apiGet<LeadSource[]>("/v1/lead-sources", activeToken),
      apiGet<Lead[]>("/v1/leads", activeToken)
    ]);

    setSources(nextSources);
    setLeads(nextLeads);
    saveWorkspaceSnapshot(snapshotScope, LEADS_PAGE_SNAPSHOT_NAME, {
      sources: nextSources,
      leads: nextLeads
    });

    if (!selectedSourceId && nextSources[0]) {
      setSelectedSourceId(nextSources[0].id);
    }
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ sources: LeadSource[]; leads: Lead[] }>(
      snapshotScope,
      LEADS_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "leads" in input ? { success: true, data: input as { sources: LeadSource[]; leads: Lead[] } } : { success: false }) }
    );
    if (cached) {
      setSources(cached.sources);
      setLeads(cached.leads);
    }

    // 2. Silent background revalidation
    loadData(token).catch((err) => setLeadError(err instanceof Error ? err.message : "Could not load leads."));
  }, [snapshotScope, token]);

  async function createLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    const sourceNameValue = selectedSource?.name ?? customSourceName;
    const sourceCostValue = selectedSource?.costType ?? customSourceCostType;

    setLeadError("");
    try {
      const lead = await apiPost<Lead>(
        "/v1/leads",
        {
          title: leadTitle,
          ...(contactName ? { contactName } : {}),
          ...(email ? { email } : {}),
          ...(phone ? { phone } : {}),
          ...(selectedSource?.id ? { sourceId: selectedSource.id } : {}),
          sourceName: sourceNameValue,
          sourceCostType: sourceCostValue,
          leadStatus,
          value: leadValue ? Number(leadValue) : 0,
          notes: notes || undefined
        },
        token
      );
      setLeads((current) => [lead, ...current]);
      setLeadTitle("");
      setContactName("");
      setEmail("");
      setPhone("");
      setCustomSourceName("");
      setLeadValue("");
      setNotes("");
      setLeadStatus("new");
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not create lead.");
    }
  }

  async function pushToPipeline(leadId: string) {
    if (!token) {
      return;
    }

    const promoted = await apiPost<Lead>(`/v1/leads/${leadId}/pipeline`, {}, token);
    setLeads((current) => current.map((lead) => (lead.id === leadId ? promoted : lead)));
  }

  function startEditingLead(lead: Lead) {
    setEditingLeadId(lead.id);
    setEditingTitle(lead.title);
    setEditingContactName(lead.contactName ?? "");
    setEditingEmail(lead.email ?? "");
    setEditingPhone(lead.phone ?? "");
    setEditingLeadStatus(lead.leadStatus);
    setEditingLeadValue(String(lead.value));
    setEditingNotes(lead.notes ?? "");
  }

  function stopEditingLead() {
    setEditingLeadId("");
    setEditingTitle("");
    setEditingContactName("");
    setEditingEmail("");
    setEditingPhone("");
    setEditingLeadStatus("new");
    setEditingLeadValue("");
    setEditingNotes("");
  }

  async function saveLead(leadId: string) {
    if (!token) {
      return;
    }

    setLeadError("");

    try {
      const updated = await apiPatch<Lead>(
        `/v1/leads/${leadId}`,
        {
          title: editingTitle,
          contactName: editingContactName || undefined,
          email: editingEmail || undefined,
          phone: editingPhone || undefined,
          leadStatus: editingLeadStatus,
          value: editingLeadValue ? Number(editingLeadValue) : 0,
          notes: editingNotes || undefined
        },
        token
      );

      setLeads((current) => current.map((lead) => (lead.id === leadId ? updated : lead)));
      stopEditingLead();
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not update lead.");
    }
  }

  async function updateLeadStatus(leadId: string, nextStatus: Lead["leadStatus"]) {
    if (!token) {
      return;
    }

    setLeadError("");

    try {
      const updated = await apiPatch<Lead>(`/v1/leads/${leadId}`, { leadStatus: nextStatus }, token);
      setLeads((current) => current.map((lead) => (lead.id === leadId ? updated : lead)));

      if (editingLeadId === leadId) {
        setEditingLeadStatus(updated.leadStatus);
      }
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not update lead status.");
    }
  }

  async function deleteLead(leadId: string) {
    if (!token) {
      return;
    }

    setLeadError("");

    try {
      await apiDelete(`/v1/leads/${leadId}`, token);
      setLeads((current) => current.filter((lead) => lead.id !== leadId));
      if (editingLeadId === leadId) {
        stopEditingLead();
      }
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not delete lead.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Leads</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Capture raw leads. Set up reusable acquisition sources from the Pipeline page, then push qualified leads into the pipeline manually.
        </p>
      </div>

      <form className="grid gap-3 rounded-md border border-line bg-white p-4 md:grid-cols-3" onSubmit={createLead}>
        <input className="rounded border border-line px-3 py-2" onChange={(event) => setLeadTitle(event.target.value)} placeholder="Lead title" required value={leadTitle} />
        <input className="rounded border border-line px-3 py-2" onChange={(event) => setContactName(event.target.value)} placeholder="Contact name" value={contactName} />
        <input className="rounded border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} placeholder="Email" type="email" value={email} />
        <input className="rounded border border-line px-3 py-2" onChange={(event) => setPhone(event.target.value)} placeholder="Phone" value={phone} />
        <select className="rounded border border-line px-3 py-2" onChange={(event) => setSelectedSourceId(event.target.value)} value={selectedSourceId}>
          <option value="">Custom source</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name} ({source.costType})
            </option>
          ))}
        </select>
        {!selectedSource ? (
          <>
            <input className="rounded border border-line px-3 py-2" onChange={(event) => setCustomSourceName(event.target.value)} placeholder="Custom source name" required value={customSourceName} />
            <select className="rounded border border-line px-3 py-2" onChange={(event) => setCustomSourceCostType(event.target.value)} value={customSourceCostType}>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
              <option value="mixed">Mixed</option>
            </select>
          </>
        ) : null}
        <input className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setLeadValue(event.target.value)} placeholder="Estimated value" type="number" value={leadValue} />
        <select className="rounded border border-line px-3 py-2" onChange={(event) => setLeadStatus(event.target.value as Lead["leadStatus"])} value={leadStatus}>
          {LEAD_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <textarea className="rounded border border-line px-3 py-2 md:col-span-3" onChange={(event) => setNotes(event.target.value)} placeholder="Notes" value={notes} />
        <button className="rounded bg-neutral-900 px-4 py-2 text-white md:col-span-3" type="submit">
          Add lead
        </button>
        {leadError ? <p className="text-sm text-red-600 md:col-span-3">{leadError}</p> : null}
      </form>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Lead</th>
              <th className="p-3">Source</th>
              <th className="p-3">Value</th>
              <th className="p-3">Status</th>
              <th className="p-3">Pipeline</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const isEditing = editingLeadId === lead.id;

              return (
                <tr className="border-b border-line last:border-0" key={lead.id}>
                  <td className="p-3">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          aria-label={`Lead title ${lead.id}`}
                          className="w-full rounded border border-line px-3 py-2"
                          onChange={(event) => setEditingTitle(event.target.value)}
                          value={editingTitle}
                        />
                        <input
                          aria-label={`Lead contact ${lead.id}`}
                          className="w-full rounded border border-line px-3 py-2"
                          onChange={(event) => setEditingContactName(event.target.value)}
                          value={editingContactName}
                        />
                        <input
                          aria-label={`Lead email ${lead.id}`}
                          className="w-full rounded border border-line px-3 py-2"
                          onChange={(event) => setEditingEmail(event.target.value)}
                          type="email"
                          value={editingEmail}
                        />
                        <input
                          aria-label={`Lead phone ${lead.id}`}
                          className="w-full rounded border border-line px-3 py-2"
                          onChange={(event) => setEditingPhone(event.target.value)}
                          value={editingPhone}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="font-medium">{lead.title}</div>
                        <div className="text-neutral-500">{lead.contactName ?? lead.email ?? lead.phone}</div>
                      </>
                    )}
                  </td>
                  <td className="p-3">{lead.sourceName} ({lead.sourceCostType})</td>
                  <td className="p-3">
                    {isEditing ? (
                      <input
                        aria-label={`Lead value ${lead.id}`}
                        className="w-28 rounded border border-line px-3 py-2"
                        min="0"
                        onChange={(event) => setEditingLeadValue(event.target.value)}
                        type="number"
                        value={editingLeadValue}
                      />
                    ) : (
                      <>{lead.currency} {lead.value}</>
                    )}
                  </td>
                  <td className="p-3">
                    {isEditing ? (
                      <select
                        aria-label={`Lead status ${lead.id}`}
                        className="rounded border border-line px-3 py-2"
                        onChange={(event) => setEditingLeadStatus(event.target.value as Lead["leadStatus"])}
                        value={editingLeadStatus}
                      >
                        {LEAD_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        aria-label={`Lead quick status ${lead.id}`}
                        className="rounded border border-line px-3 py-2"
                        onChange={(event) => updateLeadStatus(lead.id, event.target.value as Lead["leadStatus"])}
                        value={lead.leadStatus}
                      >
                        {LEAD_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="p-3">{lead.pipelineStatus === "not_started" ? "Not in pipeline" : lead.pipelineStage}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {lead.pipelineStatus === "not_started" ? (
                        <button className="rounded border border-line px-3 py-1" onClick={() => pushToPipeline(lead.id)} type="button">
                          Push to pipeline
                        </button>
                      ) : (
                        <span className="text-neutral-500">Pushed</span>
                      )}
                      {isEditing ? (
                        <>
                          <button className="rounded border border-line px-3 py-1" onClick={() => saveLead(lead.id)} type="button">
                            Save {lead.title}
                          </button>
                          <button className="rounded border border-line px-3 py-1" onClick={stopEditingLead} type="button">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button className="rounded border border-line px-3 py-1" onClick={() => startEditingLead(lead)} type="button">
                          Edit {lead.title}
                        </button>
                      )}
                      <button className="rounded border border-line px-3 py-1 text-red-600" onClick={() => deleteLead(lead.id)} type="button">
                        Delete {isEditing ? editingTitle || lead.title : lead.title}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {leads.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={6}>
                  No leads yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
