import type { Lead, LeadClientConversion, LeadSource, SourceSpendPlan, SourceSpendSummary } from "@centralee/shared";
import { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { useAutoAnimate } from "@formkit/auto-animate/react";

const stages = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
const chartColors = ["#165c4a", "#d89122", "#3d6fb6", "#8b5a2b", "#7d6a55", "#222222"];

type ChartDatum = {
  label: string;
  value: number;
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function countBy(items: Lead[], getKey: (item: Lead) => string | null | undefined): ChartDatum[] {
  const counts = new Map<string, number>();

  for (const item of items) {
    const key = getKey(item);
    if (!key) {
      continue;
    }

    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries()).map(([label, value]) => ({ label, value }));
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
        aria-label={total > 0 ? "Pipeline distribution chart" : emptyLabel}
        className="h-28 w-28 shrink-0 rounded-full border border-line"
        role="img"
        style={{ background: `conic-gradient(${gradient})` }}
      />
      <div className="min-w-0 flex-1 space-y-2">
        {total > 0 ? (
          data.map((item, index) => (
            <div className="flex items-center justify-between gap-3 text-sm" key={item.label}>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: chartColors[index % chartColors.length] }}
                />
                <span className="truncate">{titleCase(item.label)}</span>
              </span>
              <span className="font-semibold">{item.value}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-neutral-500">{emptyLabel}</p>
        )}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const { token } = useAuth();
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [pipeline, setPipeline] = useState<Lead[]>([]);
  const [spendPlans, setSpendPlans] = useState<SourceSpendPlan[]>([]);
  const [spendSummary, setSpendSummary] = useState<SourceSpendSummary | null>(null);
  const [error, setError] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [spendError, setSpendError] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [sourceCategory, setSourceCategory] = useState("social");
  const [sourceCostType, setSourceCostType] = useState("free");
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [editSourceName, setEditSourceName] = useState("");
  const [editSourceCategory, setEditSourceCategory] = useState("social");
  const [editSourceCostType, setEditSourceCostType] = useState("free");
  const [spendSourceId, setSpendSourceId] = useState("");
  const [spendFrequency, setSpendFrequency] = useState<SourceSpendPlan["frequency"]>("daily");
  const [spendAmount, setSpendAmount] = useState("400");
  const [spendStartDate, setSpendStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [spendEndDate, setSpendEndDate] = useState("");
  const [editingSpendPlanId, setEditingSpendPlanId] = useState<string | null>(null);
  const [editSpendFrequency, setEditSpendFrequency] = useState<SourceSpendPlan["frequency"]>("daily");
  const [editSpendAmount, setEditSpendAmount] = useState("0");
  const [editSpendStartDate, setEditSpendStartDate] = useState("");
  const [editSpendEndDate, setEditSpendEndDate] = useState("");
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [sourcesListRef] = useAutoAnimate();
  const [spendPlansListRef] = useAutoAnimate();
  const [pipelineTableRef] = useAutoAnimate();

  const totals = useMemo(() => {
    const active = pipeline.filter((lead) => lead.pipelineStatus === "active").length;
    const won = pipeline.filter((lead) => lead.pipelineStatus === "won").length;
    const value = pipeline.reduce((sum, lead) => sum + lead.value, 0);
    return { active, won, value };
  }, [pipeline]);

  const sourceMix = useMemo(() => countBy(pipeline, (lead) => lead.sourceName), [pipeline]);
  const stageMix = useMemo(() => countBy(pipeline, (lead) => lead.pipelineStage), [pipeline]);

  useEffect(() => {
    if (!token) {
      return;
    }

    Promise.all([
      apiGet<LeadSource[]>("/v1/lead-sources", token),
      apiGet<Lead[]>("/v1/pipeline", token),
      apiGet<SourceSpendSummary>("/v1/pipeline/spend-summary", token)
    ])
      .then(([nextSources, nextPipeline, nextSpendSummary]) => {
        setSources(nextSources);
        setPipeline(nextPipeline);
        setSpendSummary(nextSpendSummary);
        if (!spendSourceId && nextSources[0]) {
          setSpendSourceId(nextSources[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load pipeline."));
  }, [spendSourceId, token]);

  useEffect(() => {
    if (!token || !spendSourceId) {
      setSpendPlans([]);
      return;
    }

    apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${spendSourceId}/spend-plans`, token)
      .then(setSpendPlans)
      .catch((err) => setSpendError(err instanceof Error ? err.message : "Could not load spend plans."));
  }, [spendSourceId, token]);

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
      setSourceName("");
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not create source.");
    }
  }

  function startEditingSource(source: LeadSource) {
    setEditingSourceId(source.id);
    setEditSourceName(source.name);
    setEditSourceCategory(source.category);
    setEditSourceCostType(source.costType);
    setSourceError("");
  }

  async function saveSource(sourceId: string) {
    if (!token) {
      return;
    }

    setSourceError("");
    try {
      const updated = await apiPatch<LeadSource>(
        `/v1/lead-sources/${sourceId}`,
        {
          name: editSourceName,
          category: editSourceCategory,
          costType: editSourceCostType
        },
        token
      );

      setSources((current) => current.map((source) => (source.id === sourceId ? updated : source)));
      setEditingSourceId(null);
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not update source.");
    }
  }

  async function deleteSource(source: LeadSource) {
    if (!token) {
      return;
    }

    setSourceError("");
    try {
      await apiDelete<LeadSource>(`/v1/lead-sources/${source.id}`, token);
      setSources((current) => current.filter((currentSource) => currentSource.id !== source.id));
      if (editingSourceId === source.id) {
        setEditingSourceId(null);
      }
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not delete source.");
    }
  }

  async function createSpendPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !spendSourceId) {
      return;
    }

    setSpendError("");
    try {
      await apiPost<SourceSpendPlan>(
        `/v1/lead-sources/${spendSourceId}/spend-plans`,
        {
          frequency: spendFrequency,
          amount: Number(spendAmount),
          currency: "INR",
          startDate: spendStartDate,
          ...(spendEndDate ? { endDate: spendEndDate } : {})
        },
        token
      );
      const [nextPlans, nextSummary] = await Promise.all([
        apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${spendSourceId}/spend-plans`, token),
        apiGet<SourceSpendSummary>("/v1/pipeline/spend-summary", token)
      ]);
      setSpendPlans(nextPlans);
      setSpendSummary(nextSummary);
      setSpendAmount("400");
      setSpendEndDate("");
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not create spend plan.");
    }
  }

  function startEditingSpendPlan(plan: SourceSpendPlan) {
    setEditingSpendPlanId(plan.id);
    setEditSpendFrequency(plan.frequency);
    setEditSpendAmount(String(plan.amount));
    setEditSpendStartDate(plan.startDate);
    setEditSpendEndDate(plan.endDate ?? "");
    setSpendError("");
  }

  async function saveSpendPlan(planId: string) {
    if (!token || !spendSourceId) {
      return;
    }

    setSpendError("");
    try {
      await apiPatch<SourceSpendPlan>(
        `/v1/lead-sources/${spendSourceId}/spend-plans/${planId}`,
        {
          frequency: editSpendFrequency,
          amount: Number(editSpendAmount),
          currency: "INR",
          startDate: editSpendStartDate,
          ...(editSpendEndDate ? { endDate: editSpendEndDate } : { endDate: null })
        },
        token
      );
      const [nextPlans, nextSummary] = await Promise.all([
        apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${spendSourceId}/spend-plans`, token),
        apiGet<SourceSpendSummary>("/v1/pipeline/spend-summary", token)
      ]);
      setSpendPlans(nextPlans);
      setSpendSummary(nextSummary);
      setEditingSpendPlanId(null);
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not update spend plan.");
    }
  }

  async function deleteSpendPlan(planId: string) {
    if (!token || !spendSourceId) {
      return;
    }

    setSpendError("");
    try {
      await apiDelete<SourceSpendPlan>(`/v1/lead-sources/${spendSourceId}/spend-plans/${planId}`, token);
      const [nextPlans, nextSummary] = await Promise.all([
        apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${spendSourceId}/spend-plans`, token),
        apiGet<SourceSpendSummary>("/v1/pipeline/spend-summary", token)
      ]);
      setSpendPlans(nextPlans);
      setSpendSummary(nextSummary);
      if (editingSpendPlanId === planId) {
        setEditingSpendPlanId(null);
      }
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not delete spend plan.");
    }
  }

  async function updateStage(leadId: string, pipelineStage: Lead["pipelineStage"]) {
    if (!token || !pipelineStage) {
      return;
    }

    const updated = await apiPatch<Lead>(`/v1/pipeline/${leadId}`, { pipelineStage }, token);
    setPipeline((current) => current.map((lead) => (lead.id === leadId ? updated : lead)));

    if (pipelineStage !== "won" || updated.clientId) {
      return;
    }

    if (!globalThis.confirm("Convert this won lead into a client now?")) {
      return;
    }

    const conversion = await apiPost<LeadClientConversion>(`/v1/pipeline/${leadId}/convert-to-client`, {}, token);
    setPipeline((current) => current.map((lead) => (lead.id === leadId ? conversion.lead : lead)));
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Pipeline</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Only leads manually pushed from the Leads page appear here.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <form className="grid gap-3 rounded-md border border-line bg-white p-4 md:grid-cols-4" onSubmit={createSource}>
          <div className="md:col-span-4">
            <h3 className="text-lg font-semibold">Source setup</h3>
            <p className="mt-1 text-sm text-neutral-500">
              Add acquisition channels here, then use them when capturing leads.
            </p>
          </div>
          <input
            className="rounded border border-line px-3 py-2"
            onChange={(event) => setSourceName(event.target.value)}
            placeholder="Source name"
            required
            value={sourceName}
          />
          <select
            className="rounded border border-line px-3 py-2"
            onChange={(event) => setSourceCategory(event.target.value)}
            value={sourceCategory}
          >
            <option value="social">Social</option>
            <option value="marketplace">Marketplace</option>
            <option value="referral">Referral</option>
            <option value="ads">Ads</option>
            <option value="organic">Organic</option>
            <option value="outbound">Outbound</option>
            <option value="other">Other</option>
          </select>
          <select
            className="rounded border border-line px-3 py-2"
            onChange={(event) => setSourceCostType(event.target.value)}
            value={sourceCostType}
          >
            <option value="free">Free</option>
            <option value="paid">Paid</option>
            <option value="mixed">Mixed</option>
          </select>
          <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">
            Add source
          </button>
          {sourceError ? <p className="text-sm text-red-600 md:col-span-4">{sourceError}</p> : null}
        </form>

        <div className="rounded-md border border-line bg-white p-4">
          <h3 className="text-lg font-semibold">Sources</h3>
          <div className="mt-4 space-y-2" ref={sourcesListRef}>
            {sources.map((source) => (
              <div className="rounded border border-line px-3 py-2 text-sm" key={source.id}>
                {editingSourceId === source.id ? (
                  <div className="grid gap-2">
                    <input
                      className="rounded border border-line px-3 py-2"
                      onChange={(event) => setEditSourceName(event.target.value)}
                      value={editSourceName}
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        className="rounded border border-line px-3 py-2"
                        onChange={(event) => setEditSourceCategory(event.target.value)}
                        value={editSourceCategory}
                      >
                        <option value="social">Social</option>
                        <option value="marketplace">Marketplace</option>
                        <option value="referral">Referral</option>
                        <option value="ads">Ads</option>
                        <option value="organic">Organic</option>
                        <option value="outbound">Outbound</option>
                        <option value="other">Other</option>
                      </select>
                      <select
                        className="rounded border border-line px-3 py-2"
                        onChange={(event) => setEditSourceCostType(event.target.value)}
                        value={editSourceCostType}
                      >
                        <option value="free">Free</option>
                        <option value="paid">Paid</option>
                        <option value="mixed">Mixed</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button className="rounded bg-neutral-900 px-3 py-1 text-white" onClick={() => saveSource(source.id)} type="button">
                        Save
                      </button>
                      <button className="rounded border border-line px-3 py-1" onClick={() => setEditingSourceId(null)} type="button">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{source.name}</div>
                      <div className="text-neutral-500">{titleCase(source.category)} / {titleCase(source.costType)}</div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        aria-label={`Edit ${source.name}`}
                        className="rounded border border-line px-2 py-1"
                        onClick={() => startEditingSource(source)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        aria-label={`Delete ${source.name}`}
                        className="rounded border border-line px-2 py-1 text-red-700"
                        onClick={() => deleteSource(source)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {sources.length === 0 ? <p className="text-sm text-neutral-500">No sources yet.</p> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Active deals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.active}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Won deals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.won}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Pipeline value</p>
          <p className="mt-3 text-2xl font-semibold">INR {totals.value}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4 md:col-span-3 lg:col-span-1">
          <p className="text-sm text-neutral-500">This month planned spend</p>
          <p className="mt-3 text-2xl font-semibold">INR {spendSummary?.totalPlanned ?? 0}</p>
          <p className="mt-2 text-sm text-neutral-500">{spendSummary?.month ?? currentMonth}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <form className="grid gap-3 rounded-md border border-line bg-white p-4" onSubmit={createSpendPlan}>
          <div>
            <h3 className="text-lg font-semibold">Spend plans</h3>
            <p className="mt-1 text-sm text-neutral-500">
              Add recurring or one-time spend rules per source. For daily ads, set amount per day and the end date if known.
            </p>
          </div>
          <select className="rounded border border-line px-3 py-2" onChange={(event) => setSpendSourceId(event.target.value)} value={spendSourceId}>
            <option value="">Choose source</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
          </select>
          <div className="grid gap-3 sm:grid-cols-2">
            <select className="rounded border border-line px-3 py-2" onChange={(event) => setSpendFrequency(event.target.value as SourceSpendPlan["frequency"])} value={spendFrequency}>
              <option value="one_time">One time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <input className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setSpendAmount(event.target.value)} placeholder="Amount" required type="number" value={spendAmount} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" onChange={(event) => setSpendStartDate(event.target.value)} required type="date" value={spendStartDate} />
            <input className="rounded border border-line px-3 py-2" onChange={(event) => setSpendEndDate(event.target.value)} type="date" value={spendEndDate} />
          </div>
          <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">
            Add spend plan
          </button>
          {spendError ? <p className="text-sm text-red-600">{spendError}</p> : null}
        </form>

        <div className="rounded-md border border-line bg-white p-4">
          <h3 className="text-lg font-semibold">Monthly spend by source</h3>
          <div className="mt-4 space-y-2">
            {spendSummary?.items.map((item) => (
              <div className="flex items-center justify-between gap-3 rounded border border-line px-3 py-2 text-sm" key={item.sourceId}>
                <div>
                  <div className="font-medium">{item.sourceName}</div>
                  <div className="text-neutral-500">{item.activePlans} active plan{item.activePlans === 1 ? "" : "s"}</div>
                </div>
                <div className="font-semibold">INR {item.totalPlanned}</div>
              </div>
            ))}
            {!spendSummary || spendSummary.items.length === 0 ? (
              <p className="text-sm text-neutral-500">No planned spend recorded for this month yet.</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-md border border-line bg-white p-4">
        <h3 className="text-lg font-semibold">Current source spend plans</h3>
        <div className="mt-4 space-y-2" ref={spendPlansListRef}>
          {spendPlans.map((plan, index) => (
            <div className="rounded border border-line px-3 py-2 text-sm" key={plan.id}>
              {editingSpendPlanId === plan.id ? (
                <div className="grid gap-2">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select className="rounded border border-line px-3 py-2" onChange={(event) => setEditSpendFrequency(event.target.value as SourceSpendPlan["frequency"])} value={editSpendFrequency}>
                      <option value="one_time">One time</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                    <input className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setEditSpendAmount(event.target.value)} type="number" value={editSpendAmount} />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input className="rounded border border-line px-3 py-2" onChange={(event) => setEditSpendStartDate(event.target.value)} type="date" value={editSpendStartDate} />
                    <input className="rounded border border-line px-3 py-2" onChange={(event) => setEditSpendEndDate(event.target.value)} type="date" value={editSpendEndDate} />
                  </div>
                  <div className="flex gap-2">
                    <button className="rounded bg-neutral-900 px-3 py-1 text-white" onClick={() => saveSpendPlan(plan.id)} type="button">
                      Save
                    </button>
                    <button className="rounded border border-line px-3 py-1" onClick={() => setEditingSpendPlanId(null)} type="button">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium">
                      {titleCase(plan.frequency)} / INR {plan.amount}
                    </div>
                    <div className="text-neutral-500">
                      {plan.startDate}
                      {plan.endDate ? ` to ${plan.endDate}` : " onward"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      aria-label={`Edit spend plan ${index + 1}`}
                      className="rounded border border-line px-2 py-1"
                      onClick={() => startEditingSpendPlan(plan)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      aria-label={`Delete spend plan ${index + 1}`}
                      className="rounded border border-line px-2 py-1 text-red-700"
                      onClick={() => deleteSpendPlan(plan.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {spendPlans.length === 0 ? <p className="text-sm text-neutral-500">No spend plans for the selected source yet.</p> : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-md border border-line bg-white p-4">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Source mix</h3>
            <p className="mt-1 text-sm text-neutral-500">Promoted opportunities by acquisition channel.</p>
          </div>
          <PieChart data={sourceMix} emptyLabel="Push leads into the pipeline to see source distribution." />
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Stage mix</h3>
            <p className="mt-1 text-sm text-neutral-500">Current split across pipeline stages.</p>
          </div>
          <PieChart data={stageMix} emptyLabel="Pipeline stages will appear after a lead is promoted." />
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Opportunity</th>
              <th className="p-3">Source</th>
              <th className="p-3">Value</th>
              <th className="p-3">Stage</th>
            </tr>
          </thead>
          <tbody ref={pipelineTableRef}>
            {pipeline.map((lead) => (
              <tr className="border-b border-line last:border-0" key={lead.id}>
                <td className="p-3">
                  <div className="font-medium">{lead.title}</div>
                  <div className="text-neutral-500">{lead.contactName ?? lead.email ?? lead.phone}</div>
                  {lead.clientId ? <div className="text-xs text-neutral-500">Client linked</div> : null}
                </td>
                <td className="p-3">{lead.sourceName} ({lead.sourceCostType})</td>
                <td className="p-3">{lead.currency} {lead.value}</td>
                <td className="p-3">
                  <select
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateStage(lead.id, event.target.value as Lead["pipelineStage"])}
                    value={lead.pipelineStage ?? "new"}
                  >
                    {stages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {pipeline.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={4}>
                  No pipeline opportunities yet. Push a lead from the Leads page first.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
