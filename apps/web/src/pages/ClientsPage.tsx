import type { ClientSummary, CreateClient, Lead, LeadClientConversion, LeadSource } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { apiGet, apiPost } from "../lib/apiClient";

const chartColors = ["#165c4a", "#d89122", "#3d6fb6", "#8b5a2b", "#7d6a55", "#222222"];
const costTypes = ["free", "paid", "mixed"] as const;
const MANUAL_SOURCE_ID = "manual";

type ChartDatum = {
  label: string;
  value: number;
};

type ClientComposerMode = "new" | "lead";

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function PieChart({ data, emptyLabel }: { data: ChartDatum[]; emptyLabel: string }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const gradient =
    total > 0
      ? data
          .map((item, index) => {
            const start = cursor;
            const end = cursor + (item.value / total) * 360;
            cursor = end;
            return `${chartColors[index % chartColors.length]} ${start}deg ${end}deg`;
          })
          .join(", ")
      : "#e7e0d4 0deg 360deg";

  return (
    <div className="flex items-center gap-5">
      <div
        aria-label={total > 0 ? "Client revenue chart" : emptyLabel}
        className="h-28 w-28 shrink-0 rounded-full border border-line"
        role="img"
        style={{ background: `conic-gradient(${gradient})` }}
      />
      <div className="min-w-0 flex-1 space-y-2">
        {total > 0 ? (
          data.map((item, index) => (
            <div className="flex items-center justify-between gap-3 text-sm" key={item.label}>
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="font-semibold">INR {item.value}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-neutral-500">{emptyLabel}</p>
        )}
      </div>
    </div>
  );
}

function addClientToSummary(current: ClientSummary | null, created: ClientSummary["items"][number]): ClientSummary {
  const items = [created, ...(current?.items ?? [])].sort((a, b) => b.totalExpectedRevenue - a.totalExpectedRevenue);

  return {
    items,
    totals: {
      totalClients: items.length,
      totalExpectedRevenue: items.reduce((sum, item) => sum + item.totalExpectedRevenue, 0),
      totalPaid: items.reduce((sum, item) => sum + item.totalPaid, 0),
      totalOutstanding: items.reduce((sum, item) => sum + item.totalOutstanding, 0)
    },
    revenueMix: items
      .map((item) => ({
        clientId: item.id,
        clientName: item.name,
        value: item.totalExpectedRevenue
      }))
      .sort((a, b) => b.value - a.value)
  };
}

export function ClientsPage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState<ClientSummary | null>(null);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [pipelineLeads, setPipelineLeads] = useState<Lead[]>([]);
  const [error, setError] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [clientMode, setClientMode] = useState<ClientComposerMode>("new");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState(MANUAL_SOURCE_ID);
  const [sourceName, setSourceName] = useState("Manual");
  const [sourceCostType, setSourceCostType] = useState<CreateClient["sourceCostType"]>("free");
  const [acquisitionCost, setAcquisitionCost] = useState("");
  const [expectedRevenue, setExpectedRevenue] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    Promise.all([
      apiGet<ClientSummary>("/v1/clients", token),
      apiGet<LeadSource[]>("/v1/lead-sources", token),
      apiGet<Lead[]>("/v1/pipeline", token)
    ])
      .then(([clientSummary, leadSources, leads]) => {
        setSummary(clientSummary);
        setSources(leadSources);
        setPipelineLeads(leads);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load clients."));
  }, [token]);

  const revenueMix = useMemo<ChartDatum[]>(
    () => (summary?.revenueMix ?? []).map((item) => ({ label: item.clientName, value: item.value })),
    [summary]
  );
  const convertibleLeads = useMemo(
    () =>
      pipelineLeads.filter(
        (lead) => lead.pipelineStage === "won" && lead.pipelineStatus === "won" && !lead.clientId
      ),
    [pipelineLeads]
  );
  const selectedSource = useMemo(
    () => sources.find((source) => source.id === selectedSourceId) ?? null,
    [selectedSourceId, sources]
  );

  function resetComposer() {
    setClientMode("new");
    setName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setSelectedSourceId(MANUAL_SOURCE_ID);
    setSourceName("Manual");
    setSourceCostType("free");
    setAcquisitionCost("");
    setExpectedRevenue("");
    setSelectedLeadId("");
    setIsSaving(false);
    setError("");
  }

  function openComposer() {
    resetComposer();
    setIsComposerOpen(true);
  }

  function closeComposer(nextOpen: boolean) {
    setIsComposerOpen(nextOpen);
    if (!nextOpen) {
      resetComposer();
    }
  }

  function updateSourceSelection(nextSourceId: string) {
    setSelectedSourceId(nextSourceId);

    if (nextSourceId === MANUAL_SOURCE_ID) {
      setSourceName("Manual");
      setSourceCostType("free");
      return;
    }

    const nextSource = sources.find((source) => source.id === nextSourceId);
    if (!nextSource) {
      return;
    }

    setSourceName(nextSource.name);
    setSourceCostType(nextSource.costType);
  }

  async function createClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      if (clientMode === "lead") {
        if (!selectedLeadId) {
          setError("Choose a won lead to convert.");
          setIsSaving(false);
          return;
        }

        const conversion = await apiPost<LeadClientConversion>(
          `/v1/pipeline/${selectedLeadId}/convert-to-client`,
          {},
          token
        );
        setSummary((current) => addClientToSummary(current, {
          ...conversion.client,
          sourceName: conversion.lead.sourceName,
          sourceCostType: conversion.lead.sourceCostType,
          acquisitionCost: conversion.lead.acquisitionCost,
          totalExpectedRevenue: conversion.lead.value,
          totalPaid: 0,
          totalOutstanding: conversion.lead.value,
          quality: "new"
        }));
        setPipelineLeads((current) =>
          current.map((lead) =>
            lead.id === conversion.lead.id ? { ...lead, clientId: conversion.client.id, leadStatus: conversion.lead.leadStatus } : lead
          )
        );
        closeComposer(false);
        return;
      }

      const created = await apiPost<ClientSummary["items"][number]>(
        "/v1/clients",
        {
          name,
          companyName: companyName || undefined,
          email: email || undefined,
          phone: phone || undefined,
          sourceName,
          sourceCostType,
          acquisitionCost: acquisitionCost ? Number(acquisitionCost) : 0,
          totalExpectedRevenue: expectedRevenue ? Number(expectedRevenue) : 0
        },
        token
      );

      setSummary((current) => addClientToSummary(current, created));
      closeComposer(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create client.");
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-8">
      <div className="rounded-md border border-line bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
            <h2 className="mt-2 text-3xl font-semibold">Clients</h2>
            <p className="mt-3 text-neutral-600">
              Keep active clients, expected revenue, payment progress, and acquisition context in one place. Add a fresh client directly or convert a won lead when the relationship already started in pipeline.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              onClick={openComposer}
              type="button"
            >
              Add client
            </button>
            <Link
              className="inline-flex items-center justify-center rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-neutral-50"
              to="/pipeline"
            >
              Open pipeline
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Total clients</p>
          <p className="mt-3 text-2xl font-semibold">{summary?.totals.totalClients ?? 0}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Expected revenue</p>
          <p className="mt-3 text-2xl font-semibold">INR {summary?.totals.totalExpectedRevenue ?? 0}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Paid</p>
          <p className="mt-3 text-2xl font-semibold">INR {summary?.totals.totalPaid ?? 0}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Outstanding</p>
          <p className="mt-3 text-2xl font-semibold">INR {summary?.totals.totalOutstanding ?? 0}</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <div className="overflow-x-auto rounded-md border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-neutral-500">
              <tr>
                <th className="p-3">Client</th>
                <th className="p-3">Projects</th>
                <th className="p-3">Source</th>
                <th className="p-3">Money</th>
                <th className="p-3">Quality</th>
              </tr>
            </thead>
            <tbody>
              {(summary?.items ?? []).map((client) => (
                <tr className="border-b border-line last:border-0" key={client.id}>
                  <td className="p-3">
                    <div className="font-medium">{client.name}</div>
                    <div className="text-neutral-500">{client.companyName ?? client.email ?? client.phone}</div>
                    <div className="text-xs text-neutral-500">Acquisition cost: INR {client.acquisitionCost}</div>
                  </td>
                  <td className="p-3">{client.projectNames.join(", ") || "No projects linked yet"}</td>
                  <td className="p-3">
                    <div>{client.sourceName}</div>
                    <div className="text-neutral-500">{titleCase(client.sourceCostType)}</div>
                  </td>
                  <td className="p-3">
                    <div>Expected: INR {client.totalExpectedRevenue}</div>
                    <div className="text-neutral-500">Paid: INR {client.totalPaid}</div>
                    <div className="text-neutral-500">Left: INR {client.totalOutstanding}</div>
                  </td>
                  <td className="p-3">{titleCase(client.quality)}</td>
                </tr>
              ))}
              {(summary?.items.length ?? 0) === 0 ? (
                <tr>
                  <td className="p-0" colSpan={5}>
                    <div className="flex flex-col gap-3 px-4 py-8 text-sm text-neutral-600">
                      <div>
                        <p className="font-medium text-ink">No clients yet.</p>
                        <p className="mt-1">Create a new client with a tracked acquisition source, or convert a won lead directly from the same modal.</p>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button className="rounded border border-line px-3 py-2 font-medium text-ink transition-colors hover:bg-neutral-50" onClick={openComposer} type="button">
                          Add first client
                        </button>
                        <Link className="rounded border border-line px-3 py-2 font-medium text-ink transition-colors hover:bg-neutral-50" to="/leads">
                          Go to leads
                        </Link>
                        <Link className="rounded border border-line px-3 py-2 font-medium text-ink transition-colors hover:bg-neutral-50" to="/pipeline">
                          Go to pipeline
                        </Link>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Revenue mix</h3>
            <p className="mt-1 text-sm text-neutral-500">How much projected revenue is coming from each client.</p>
          </div>
          <PieChart data={revenueMix} emptyLabel="Client revenue mix will appear after leads are converted or clients are added with expected revenue." />
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Dialog onOpenChange={closeComposer} open={isComposerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Add client</DialogTitle>
            <DialogDescription>
              Choose whether this is a fresh client or somebody who already came through leads and pipeline.
            </DialogDescription>
          </DialogHeader>

          <form className="grid gap-4" onSubmit={createClient}>
            <div className="grid gap-3 rounded border border-line p-4 md:grid-cols-2">
              <button
                className={`rounded border px-4 py-3 text-left text-sm font-semibold transition-colors ${clientMode === "new" ? "border-accent bg-accent/5 text-accent" : "border-line text-ink hover:bg-neutral-50"}`}
                onClick={() => setClientMode("new")}
                type="button"
              >
                New client
                <div className="mt-1 text-xs font-normal text-neutral-500">Create the client directly and choose the source they came from.</div>
              </button>
              <button
                className={`rounded border px-4 py-3 text-left text-sm font-semibold transition-colors ${clientMode === "lead" ? "border-accent bg-accent/5 text-accent" : "border-line text-ink hover:bg-neutral-50"}`}
                onClick={() => setClientMode("lead")}
                type="button"
              >
                From leads
                <div className="mt-1 text-xs font-normal text-neutral-500">Pick a won lead and convert it into a client record.</div>
              </button>
            </div>

            {clientMode === "new" ? (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-2 text-sm">
                  <span>Client name</span>
                  <input aria-label="Client name" className="rounded border border-line px-3 py-2" onChange={(event) => setName(event.target.value)} required value={name} />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Company</span>
                  <input aria-label="Company name" className="rounded border border-line px-3 py-2" onChange={(event) => setCompanyName(event.target.value)} value={companyName} />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Email</span>
                  <input aria-label="Client email" className="rounded border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Phone</span>
                  <input aria-label="Client phone" className="rounded border border-line px-3 py-2" onChange={(event) => setPhone(event.target.value)} value={phone} />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Source</span>
                  <select
                    aria-label="Client source"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateSourceSelection(event.target.value)}
                    value={selectedSourceId}
                  >
                    <option value={MANUAL_SOURCE_ID}>Manual / untracked</option>
                    {sources.map((source) => (
                      <option key={source.id} value={source.id}>
                        {source.name} ({titleCase(source.costType)})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Source cost type</span>
                  <select
                    aria-label="Client source cost type"
                    className="rounded border border-line px-3 py-2"
                    disabled={Boolean(selectedSource)}
                    onChange={(event) => setSourceCostType(event.target.value as CreateClient["sourceCostType"])}
                    value={sourceCostType}
                  >
                    {costTypes.map((costType) => (
                      <option key={costType} value={costType}>
                        {titleCase(costType)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Acquisition cost</span>
                  <input aria-label="Client acquisition cost" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setAcquisitionCost(event.target.value)} type="number" value={acquisitionCost} />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Expected revenue</span>
                  <input aria-label="Client expected revenue" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setExpectedRevenue(event.target.value)} type="number" value={expectedRevenue} />
                </label>
              </div>
            ) : (
              <div className="grid gap-3">
                <label className="grid gap-2 text-sm">
                  <span>Won lead</span>
                  <select
                    aria-label="Lead to convert"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => setSelectedLeadId(event.target.value)}
                    required
                    value={selectedLeadId}
                  >
                    <option value="">Choose won lead</option>
                    {convertibleLeads.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {(lead.contactName ?? lead.title)} · {lead.sourceName} · INR {lead.value}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedLeadId ? (
                  <div className="rounded border border-line bg-neutral-50 p-4 text-sm text-neutral-600">
                    {(() => {
                      const selectedLead = convertibleLeads.find((lead) => lead.id === selectedLeadId);
                      if (!selectedLead) {
                        return null;
                      }

                      return (
                        <div className="space-y-1">
                          <p className="font-medium text-ink">{selectedLead.contactName ?? selectedLead.title}</p>
                          <p>Pipeline title: {selectedLead.title}</p>
                          <p>Source: {selectedLead.sourceName} ({titleCase(selectedLead.sourceCostType)})</p>
                          <p>Expected revenue: INR {selectedLead.value}</p>
                        </div>
                      );
                    })()}
                  </div>
                ) : null}
                {!convertibleLeads.length ? (
                  <p className="text-sm text-neutral-500">No won leads are ready for conversion yet. Move a lead to won in pipeline first.</p>
                ) : null}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60" disabled={isSaving || (clientMode === "lead" && !convertibleLeads.length)} type="submit">
                {isSaving ? "Saving..." : clientMode === "lead" ? "Convert to client" : "Save client"}
              </button>
              <p className="text-sm text-neutral-500">
                {clientMode === "lead"
                  ? "Lead details will carry into the client record automatically."
                  : "Pick a tracked source so acquisition reporting stays clean."}
              </p>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
