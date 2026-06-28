import type { Lead, LeadSource } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";

export function LeadsPage() {
  const { token } = useAuth();
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sourceError, setSourceError] = useState("");
  const [leadError, setLeadError] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [sourceCategory, setSourceCategory] = useState("social");
  const [sourceCostType, setSourceCostType] = useState("free");
  const [leadTitle, setLeadTitle] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [customSourceName, setCustomSourceName] = useState("");
  const [customSourceCostType, setCustomSourceCostType] = useState("free");
  const [leadValue, setLeadValue] = useState("");
  const [notes, setNotes] = useState("");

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
    if (!selectedSourceId && nextSources[0]) {
      setSelectedSourceId(nextSources[0].id);
    }
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    loadData(token).catch((err) => setLeadError(err instanceof Error ? err.message : "Could not load leads."));
  }, [token]);

  async function createSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setSourceError("");
    try {
      const source = await apiPost<LeadSource>(
        "/v1/lead-sources",
        {
          name: sourceName,
          category: sourceCategory,
          costType: sourceCostType
        },
        token
      );
      setSources((current) => [source, ...current]);
      setSelectedSourceId(source.id);
      setSourceName("");
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not create source.");
    }
  }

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

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Leads</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Capture raw leads and their source. Leads stay here until you manually push them into the pipeline.
        </p>
      </div>

      <form className="grid gap-3 rounded-md border border-line bg-white p-4 md:grid-cols-4" onSubmit={createSource}>
        <input
          className="rounded border border-line px-3 py-2"
          onChange={(event) => setSourceName(event.target.value)}
          placeholder="Source name"
          required
          value={sourceName}
        />
        <select className="rounded border border-line px-3 py-2" onChange={(event) => setSourceCategory(event.target.value)} value={sourceCategory}>
          <option value="social">Social</option>
          <option value="marketplace">Marketplace</option>
          <option value="referral">Referral</option>
          <option value="ads">Ads</option>
          <option value="organic">Organic</option>
          <option value="outbound">Outbound</option>
          <option value="other">Other</option>
        </select>
        <select className="rounded border border-line px-3 py-2" onChange={(event) => setSourceCostType(event.target.value)} value={sourceCostType}>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
          <option value="mixed">Mixed</option>
        </select>
        <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">
          Add source
        </button>
        {sourceError ? <p className="text-sm text-red-600 md:col-span-4">{sourceError}</p> : null}
      </form>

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
              <th className="p-3">Pipeline</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr className="border-b border-line last:border-0" key={lead.id}>
                <td className="p-3">
                  <div className="font-medium">{lead.title}</div>
                  <div className="text-neutral-500">{lead.contactName ?? lead.email ?? lead.phone}</div>
                </td>
                <td className="p-3">{lead.sourceName} ({lead.sourceCostType})</td>
                <td className="p-3">{lead.currency} {lead.value}</td>
                <td className="p-3">{lead.pipelineStatus === "not_started" ? "Not in pipeline" : lead.pipelineStage}</td>
                <td className="p-3">
                  {lead.pipelineStatus === "not_started" ? (
                    <button className="rounded border border-line px-3 py-1" onClick={() => pushToPipeline(lead.id)} type="button">
                      Push to pipeline
                    </button>
                  ) : (
                    <span className="text-neutral-500">Pushed</span>
                  )}
                </td>
              </tr>
            ))}
            {leads.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={5}>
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
