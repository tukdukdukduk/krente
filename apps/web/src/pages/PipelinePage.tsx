import type { LeadSource, PipelineSourcePerformance, SourceSpendPlan } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "../components/ui/sheet";

const chartColors = ["#165c4a", "#d89122", "#3d6fb6", "#8b5a2b", "#7d6a55", "#222222"];
const sourceCategories = ["social", "marketplace", "referral", "ads", "organic", "outbound", "other"] as const;
const costTypes = ["free", "paid", "mixed"] as const;
const spendFrequencies = ["one_time", "daily", "weekly", "monthly"] as const;

type DistributionDatum = PipelineSourcePerformance["spendDistribution"][number];
type PerformanceRow = PipelineSourcePerformance["rows"][number];
type EditorMode = "create" | "edit";

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatMoney(value: number | null | undefined, currency = "INR") {
  if (value === null || value === undefined) {
    return "--";
  }

  return `${currency} ${Math.round(value).toLocaleString("en-IN")}`;
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function formatRoas(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return "--";
  }

  return `${value.toFixed(1).replace(/\.0$/, "")}x`;
}

function performanceMessage(row: PerformanceRow) {
  if (row.roas !== null && row.roas >= 4) {
    return "Strong performer";
  }

  if (row.roas !== null && row.roas >= 1.5) {
    return "Stable performer";
  }

  return "Needs attention";
}

function PieChart({ data, emptyLabel }: { data: DistributionDatum[]; emptyLabel: string }) {
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  let cursor = 0;
  const gradient =
    total > 0
      ? data
          .map((item, index) => {
            const start = cursor;
            const end = cursor + (item.amount / total) * 360;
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
            <div className="flex items-center justify-between gap-3 text-sm" key={item.sourceId}>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: chartColors[index % chartColors.length] }}
                />
                <span className="truncate">{item.sourceName}</span>
              </span>
              <span className="font-semibold">{formatMoney(item.amount)}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-neutral-500">{emptyLabel}</p>
        )}
      </div>
    </div>
  );
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const PIPELINE_PAGE_SNAPSHOT_NAME = "pipeline-page-v1";

export function PipelinePage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [performance, setPerformance] = useState<PipelineSourcePerformance | null>(null);
  const [spendPlans, setSpendPlans] = useState<SourceSpendPlan[]>([]);
  const [pageError, setPageError] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [spendError, setSpendError] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>("create");
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [detailSourceId, setDetailSourceId] = useState("");
  const [createName, setCreateName] = useState("");
  const [createCategory, setCreateCategory] = useState<(typeof sourceCategories)[number]>("social");
  const [createCostType, setCreateCostType] = useState<(typeof costTypes)[number]>("free");
  const [createSpendFrequency, setCreateSpendFrequency] = useState<(typeof spendFrequencies)[number]>("weekly");
  const [createSpendAmount, setCreateSpendAmount] = useState("1500");
  const [createSpendStartDate, setCreateSpendStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [createSpendEndDate, setCreateSpendEndDate] = useState("");
  const [editSourceName, setEditSourceName] = useState("");
  const [editSourceCategory, setEditSourceCategory] = useState<(typeof sourceCategories)[number]>("social");
  const [editSourceCostType, setEditSourceCostType] = useState<(typeof costTypes)[number]>("free");
  const [spendFrequency, setSpendFrequency] = useState<(typeof spendFrequencies)[number]>("daily");
  const [spendAmount, setSpendAmount] = useState("400");
  const [spendStartDate, setSpendStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [spendEndDate, setSpendEndDate] = useState("");
  const [editingSpendPlanId, setEditingSpendPlanId] = useState<string | null>(null);
  const [editSpendFrequency, setEditSpendFrequency] = useState<(typeof spendFrequencies)[number]>("daily");
  const [editSpendAmount, setEditSpendAmount] = useState("0");
  const [editSpendStartDate, setEditSpendStartDate] = useState("");
  const [editSpendEndDate, setEditSpendEndDate] = useState("");

  const selectedSource = useMemo(
    () => sources.find((source) => source.id === selectedSourceId) ?? null,
    [selectedSourceId, sources]
  );
  const detailSource = useMemo(
    () => sources.find((source) => source.id === detailSourceId) ?? null,
    [detailSourceId, sources]
  );
  const detailRow = useMemo(
    () => performance?.rows?.find((row) => row.sourceId === detailSourceId) ?? null,
    [detailSourceId, performance]
  );
  const createNeedsSpendSetup = createCostType === "paid" || createCostType === "mixed";

  async function loadData(authToken: string) {
    const [nextSources, nextPerformance] = await Promise.all([
      apiGet<LeadSource[]>("/v1/lead-sources", authToken),
      apiGet<PipelineSourcePerformance>("/v1/pipeline/performance", authToken)
    ]);

    setSources(nextSources);
    setPerformance(nextPerformance);
    saveWorkspaceSnapshot(snapshotScope, PIPELINE_PAGE_SNAPSHOT_NAME, {
      sources: nextSources,
      performance: nextPerformance
    });

    if (!selectedSourceId && nextSources[0]) {
      setSelectedSourceId(nextSources[0].id);
    }
  }

  async function loadSpendPlans(sourceId: string, authToken: string) {
    setSpendPlans(await apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${sourceId}/spend-plans`, authToken));
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ sources: LeadSource[]; performance: PipelineSourcePerformance }>(
      snapshotScope,
      PIPELINE_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "sources" in input && "performance" in input ? { success: true, data: input as { sources: LeadSource[]; performance: PipelineSourcePerformance } } : { success: false }) }
    );
    if (cached) {
      setSources(cached.sources);
      setPerformance(cached.performance);
    }

    // 2. Silent background revalidation
    loadData(token).catch((err) => {
      setPageError(err instanceof Error ? err.message : "Could not load pipeline performance.");
    });
  }, [snapshotScope, token]);

  useEffect(() => {
    if (!token || !editorOpen || editorMode !== "edit" || !selectedSourceId) {
      return;
    }

    loadSpendPlans(selectedSourceId, token).catch((err) => {
      setSpendError(err instanceof Error ? err.message : "Could not load spend plans.");
    });
  }, [editorMode, editorOpen, selectedSourceId, token]);

  function openCreateEditor() {
    setEditorMode("create");
    setSelectedSourceId("");
    setCreateName("");
    setCreateCategory("social");
    setCreateCostType("free");
    setCreateSpendFrequency("weekly");
    setCreateSpendAmount("1500");
    setCreateSpendStartDate(new Date().toISOString().slice(0, 10));
    setCreateSpendEndDate("");
    setSourceError("");
    setSpendError("");
    setEditorOpen(true);
  }

  function openEditEditor(source: LeadSource) {
    setEditorMode("edit");
    setSelectedSourceId(source.id);
    setEditSourceName(source.name);
    setEditSourceCategory(source.category);
    setEditSourceCostType(source.costType);
    setSourceError("");
    setSpendError("");
    setEditorOpen(true);
  }

  function openDetails(sourceId: string) {
    setDetailSourceId(sourceId);
    setDetailOpen(true);
  }

  async function createSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setSourceError("");
    setSpendError("");
    try {
      const created = await apiPost<LeadSource>(
        "/v1/lead-sources",
        {
          name: createName,
          category: createCategory,
          costType: createCostType,
          defaultCurrency: "INR",
          defaultCost: createNeedsSpendSetup ? Number(createSpendAmount) : 0
        },
        token
      );
      if (createNeedsSpendSetup) {
        await apiPost(
          `/v1/lead-sources/${created.id}/spend-plans`,
          {
            frequency: createSpendFrequency,
            amount: Number(createSpendAmount),
            currency: "INR",
            startDate: createSpendStartDate,
            ...(createSpendEndDate ? { endDate: createSpendEndDate } : {})
          },
          token
        );
      }
      await loadData(token);
      setEditorOpen(false);
      setSelectedSourceId(created.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create source.";
      if (createNeedsSpendSetup) {
        setSpendError(message);
      } else {
        setSourceError(message);
      }
    }
  }

  async function saveSource() {
    if (!token || !selectedSource) {
      return;
    }

    setSourceError("");
    try {
      await apiPatch<LeadSource>(
        `/v1/lead-sources/${selectedSource.id}`,
        {
          name: editSourceName,
          category: editSourceCategory,
          costType: editSourceCostType
        },
        token
      );
      await loadData(token);
      setEditorOpen(false);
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
      await apiDelete(`/v1/lead-sources/${source.id}`, token);
      await loadData(token);
      if (detailSourceId === source.id) {
        setDetailOpen(false);
      }
      if (selectedSourceId === source.id) {
        setEditorOpen(false);
      }
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not delete source.");
    }
  }

  async function createSpendPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedSource) {
      return;
    }

    setSpendError("");
    try {
      await apiPost(
        `/v1/lead-sources/${selectedSource.id}/spend-plans`,
        {
          frequency: spendFrequency,
          amount: Number(spendAmount),
          currency: selectedSource.defaultCurrency,
          startDate: spendStartDate,
          ...(spendEndDate ? { endDate: spendEndDate } : {})
        },
        token
      );
      await Promise.all([loadSpendPlans(selectedSource.id, token), loadData(token)]);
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
    if (!token || !selectedSource) {
      return;
    }

    setSpendError("");
    try {
      await apiPatch(
        `/v1/lead-sources/${selectedSource.id}/spend-plans/${planId}`,
        {
          frequency: editSpendFrequency,
          amount: Number(editSpendAmount),
          currency: selectedSource.defaultCurrency,
          startDate: editSpendStartDate,
          ...(editSpendEndDate ? { endDate: editSpendEndDate } : { endDate: null })
        },
        token
      );
      await Promise.all([loadSpendPlans(selectedSource.id, token), loadData(token)]);
      setEditingSpendPlanId(null);
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not update spend plan.");
    }
  }

  async function deleteSpendPlan(planId: string) {
    if (!token || !selectedSource) {
      return;
    }

    setSpendError("");
    try {
      await apiDelete(`/v1/lead-sources/${selectedSource.id}/spend-plans/${planId}`, token);
      await Promise.all([loadSpendPlans(selectedSource.id, token), loadData(token)]);
      if (editingSpendPlanId === planId) {
        setEditingSpendPlanId(null);
      }
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not delete spend plan.");
    }
  }

  const totalSpend = performance?.rows?.reduce((sum, row) => sum + row.spend, 0) ?? 0;
  const hasTrend = performance?.rows?.some((row) => row.monthlyRoas?.some((month) => month.roas !== null)) ?? false;

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
          <h2 className="mt-2 text-3xl font-semibold">Pipeline</h2>
          <p className="mt-3 max-w-3xl text-neutral-600">
            Track which acquisition sources are driving leads, clients, and revenue.
          </p>
        </div>
        <button
          className="rounded bg-neutral-900 px-4 py-2 text-white"
          onClick={openCreateEditor}
          type="button"
        >
          Add pipeline source
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="rounded-md border border-line bg-white p-4">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Spend by source</h3>
            <p className="mt-1 text-sm text-neutral-500">Planned spend across the last 3 months.</p>
          </div>
          <PieChart
            data={performance?.spendDistribution ?? []}
            emptyLabel="Add spend plans to see source spend distribution."
          />
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded border border-line bg-neutral-50 p-4">
              <p className="text-sm text-neutral-500">Total pipeline leads</p>
              <p className="mt-2 text-2xl font-semibold">{performance?.totals?.totalPipelineLeads ?? 0}</p>
            </div>
            <div className="rounded border border-line bg-neutral-50 p-4">
              <p className="text-sm text-neutral-500">Lead to client conversion</p>
              <p className="mt-2 text-2xl font-semibold">{formatPercent(performance?.totals?.conversionRate ?? 0)}</p>
            </div>
            <div className="rounded border border-line bg-neutral-50 p-4">
              <p className="text-sm text-neutral-500">Revenue won</p>
              <p className="mt-2 text-2xl font-semibold">{formatMoney(performance?.totals?.revenueWon ?? 0)}</p>
            </div>
            <div className="rounded border border-line bg-neutral-50 p-4">
              <p className="text-sm text-neutral-500">Best source by ROI</p>
              <p className="mt-2 text-2xl font-semibold">{performance?.totals?.bestSourceByRoi ?? "--"}</p>
            </div>
          </div>
          <div className="mt-4 rounded border border-dashed border-line px-4 py-3 text-sm text-neutral-500">
            Total spend across sources: <span className="font-semibold text-neutral-900">{formatMoney(totalSpend)}</span>
          </div>
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Revenue by source</h3>
            <p className="mt-1 text-sm text-neutral-500">Won value attributed to the same 3-month window.</p>
          </div>
          <PieChart
            data={performance?.revenueDistribution ?? []}
            emptyLabel="Move opportunities to won to see revenue distribution."
          />
        </div>
      </div>

      {pageError ? <p className="text-sm text-red-600">{pageError}</p> : null}

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Source table</h3>
            <p className="mt-1 text-sm text-neutral-500">Click into a source to inspect details and ROI.</p>
          </div>
          {performance ? (
            <p className="text-sm text-neutral-500">
              Last 3 months · {performance.window?.startMonth ?? "--"} to {performance.window?.endMonth ?? "--"}
            </p>
          ) : null}
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-3 py-3 font-medium">Source name</th>
              <th className="px-3 py-3 font-medium">Source type</th>
              <th className="px-3 py-3 font-medium">Money spent</th>
              <th className="px-3 py-3 font-medium">Business won</th>
              <th className="px-3 py-3 font-medium">Clients won</th>
              <th className="px-3 py-3 font-medium">ROAS</th>
              <th className="px-3 py-3 font-medium">Average deal value</th>
              <th className="px-3 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(performance?.rows ?? []).map((row) => {
              const source = sources.find((item) => item.id === row.sourceId);

              return (
                <tr className="border-t border-line" key={row.sourceId}>
                  <td className="px-3 py-3">
                    <button
                      aria-label={`View details for ${row.sourceName}`}
                      className="text-left font-medium text-neutral-900 hover:underline"
                      onClick={() => openDetails(row.sourceId)}
                      type="button"
                    >
                      {row.sourceName}
                    </button>
                  </td>
                  <td className="px-3 py-3">{titleCase(row.category)} / {titleCase(row.costType)}</td>
                  <td className="px-3 py-3">{formatMoney(row.spend)}</td>
                  <td className="px-3 py-3">{formatMoney(row.revenueWon)}</td>
                  <td className="px-3 py-3">{row.clientsWon}</td>
                  <td className="px-3 py-3">{formatRoas(row.roas)}</td>
                  <td className="px-3 py-3">{formatMoney(row.averageDealValue)}</td>
                  <td className="px-3 py-3">
                    <div className="flex gap-2">
                      <button
                        aria-label={`Edit ${row.sourceName}`}
                        className="rounded border border-line px-2 py-1"
                        disabled={!source}
                        onClick={() => source && openEditEditor(source)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        aria-label={`Delete ${row.sourceName}`}
                        className="rounded border border-line px-2 py-1 text-red-700"
                        disabled={!source}
                        onClick={() => source && deleteSource(source)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!(performance?.rows?.length ?? 0) ? (
              <tr>
                <td className="px-3 py-8 text-center text-sm text-neutral-500" colSpan={8}>
                  Create a source first. Performance rows will appear once spend and pipeline outcomes exist.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-line bg-white p-4">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">ROAS by source</h3>
          <p className="mt-1 text-sm text-neutral-500">Last 3 months.</p>
        </div>
        {hasTrend ? (
          <div className="space-y-4">
            {performance?.rows.map((row) => (
              <div className="rounded border border-line p-4" key={row.sourceId}>
                <div className="mb-3 font-medium">{row.sourceName}</div>
                <div className="grid gap-3 md:grid-cols-3">
                  {(row.monthlyRoas ?? []).map((month) => (
                    <div className="rounded bg-neutral-50 px-3 py-3 text-sm" key={month.month}>
                      <div className="font-medium">{month.month}</div>
                      <div className="mt-2 text-neutral-500">Spend: {formatMoney(month.spend)}</div>
                      <div className="text-neutral-500">Revenue: {formatMoney(month.revenueWon)}</div>
                      <div className="text-neutral-900">ROAS: {formatRoas(month.roas)}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            We&apos;re gathering data. Add spend and move opportunities to won to see source performance over time.
          </p>
        )}
      </div>

      <Dialog onOpenChange={setEditorOpen} open={editorOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editorMode === "create" ? "Add pipeline source" : "Source editor"}</DialogTitle>
            <DialogDescription>
              {editorMode === "create"
                ? "Create a source with its default settings."
                : "Update source details and manage spend plans in one place."}
            </DialogDescription>
          </DialogHeader>

          {editorMode === "create" ? (
            <form className="grid gap-3" onSubmit={createSource}>
              <input
                className="rounded border border-line px-3 py-2"
                onChange={(event) => setCreateName(event.target.value)}
                placeholder="Source name"
                required
                value={createName}
              />
              <select
                className="rounded border border-line px-3 py-2"
                onChange={(event) => setCreateCategory(event.target.value as (typeof sourceCategories)[number])}
                value={createCategory}
              >
                {sourceCategories.map((category) => (
                  <option key={category} value={category}>
                    {titleCase(category)}
                  </option>
                ))}
              </select>
              <select
                className="rounded border border-line px-3 py-2"
                onChange={(event) => setCreateCostType(event.target.value as (typeof costTypes)[number])}
                value={createCostType}
              >
                {costTypes.map((costType) => (
                  <option key={costType} value={costType}>
                    {titleCase(costType)}
                  </option>
                ))}
              </select>
              {createNeedsSpendSetup ? (
                <div className="grid gap-3 rounded border border-line p-4">
                  <div>
                    <h4 className="font-semibold">Initial spend setup</h4>
                    <p className="mt-1 text-sm text-neutral-500">
                      Capture the first spend rule now for paid and mixed sources.
                    </p>
                  </div>
                  <label className="grid gap-1 text-sm font-medium">
                    <span>Spend frequency</span>
                    <select
                      aria-label="Spend frequency"
                      className="rounded border border-line px-3 py-2 font-normal"
                      onChange={(event) =>
                        setCreateSpendFrequency(event.target.value as (typeof spendFrequencies)[number])
                      }
                      value={createSpendFrequency}
                    >
                      {spendFrequencies.map((frequency) => (
                        <option key={frequency} value={frequency}>
                          {titleCase(frequency)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    <span>Spend amount</span>
                    <input
                      aria-label="Spend amount"
                      className="rounded border border-line px-3 py-2 font-normal"
                      min="0"
                      onChange={(event) => setCreateSpendAmount(event.target.value)}
                      required
                      type="number"
                      value={createSpendAmount}
                    />
                  </label>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="grid gap-1 text-sm font-medium">
                      <span>Start date</span>
                      <input
                        aria-label="Start date"
                        className="rounded border border-line px-3 py-2 font-normal"
                        onChange={(event) => setCreateSpendStartDate(event.target.value)}
                        required
                        type="date"
                        value={createSpendStartDate}
                      />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                      <span>End date</span>
                      <input
                        aria-label="End date"
                        className="rounded border border-line px-3 py-2 font-normal"
                        onChange={(event) => setCreateSpendEndDate(event.target.value)}
                        type="date"
                        value={createSpendEndDate}
                      />
                    </label>
                  </div>
                </div>
              ) : null}
              {sourceError ? <p className="text-sm text-red-600">{sourceError}</p> : null}
              {spendError ? <p className="text-sm text-red-600">{spendError}</p> : null}
              <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">
                Add source
              </button>
            </form>
          ) : selectedSource ? (
            <div className="grid gap-4">
              <div className="grid gap-3 rounded border border-line p-4 md:grid-cols-3">
                <input
                  className="rounded border border-line px-3 py-2 md:col-span-3"
                  onChange={(event) => setEditSourceName(event.target.value)}
                  value={editSourceName}
                />
                <select
                  className="rounded border border-line px-3 py-2"
                  onChange={(event) => setEditSourceCategory(event.target.value as (typeof sourceCategories)[number])}
                  value={editSourceCategory}
                >
                  {sourceCategories.map((category) => (
                    <option key={category} value={category}>
                      {titleCase(category)}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded border border-line px-3 py-2"
                  onChange={(event) => setEditSourceCostType(event.target.value as (typeof costTypes)[number])}
                  value={editSourceCostType}
                >
                  {costTypes.map((costType) => (
                    <option key={costType} value={costType}>
                      {titleCase(costType)}
                    </option>
                  ))}
                </select>
                <div className="md:col-span-3">
                  <button className="rounded bg-neutral-900 px-3 py-2 text-white" onClick={saveSource} type="button">
                    Save source
                  </button>
                </div>
                {sourceError ? <p className="text-sm text-red-600 md:col-span-3">{sourceError}</p> : null}
              </div>

              <div className="grid gap-4 rounded border border-line p-4">
                <div>
                  <h4 className="font-semibold">Spend plans</h4>
                  <p className="mt-1 text-sm text-neutral-500">Keep source-level spend configuration attached to the source.</p>
                </div>
                <form className="grid gap-3 md:grid-cols-4" onSubmit={createSpendPlan}>
                  <select
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => setSpendFrequency(event.target.value as (typeof spendFrequencies)[number])}
                    value={spendFrequency}
                  >
                    {spendFrequencies.map((frequency) => (
                      <option key={frequency} value={frequency}>
                        {titleCase(frequency)}
                      </option>
                    ))}
                  </select>
                  <input
                    className="rounded border border-line px-3 py-2"
                    min="0"
                    onChange={(event) => setSpendAmount(event.target.value)}
                    required
                    type="number"
                    value={spendAmount}
                  />
                  <input
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => setSpendStartDate(event.target.value)}
                    required
                    type="date"
                    value={spendStartDate}
                  />
                  <input
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => setSpendEndDate(event.target.value)}
                    type="date"
                    value={spendEndDate}
                  />
                  <button className="rounded bg-neutral-900 px-4 py-2 text-white md:col-span-4" type="submit">
                    Add spend plan
                  </button>
                </form>

                <div className="space-y-3">
                  {spendPlans.map((plan) => (
                    <div className="rounded border border-line p-3" key={plan.id}>
                      {editingSpendPlanId === plan.id ? (
                        <div className="grid gap-3">
                          <select
                            className="rounded border border-line px-3 py-2"
                            onChange={(event) =>
                              setEditSpendFrequency(event.target.value as (typeof spendFrequencies)[number])
                            }
                            value={editSpendFrequency}
                          >
                            {spendFrequencies.map((frequency) => (
                              <option key={frequency} value={frequency}>
                                {titleCase(frequency)}
                              </option>
                            ))}
                          </select>
                          <input
                            className="rounded border border-line px-3 py-2"
                            min="0"
                            onChange={(event) => setEditSpendAmount(event.target.value)}
                            type="number"
                            value={editSpendAmount}
                          />
                          <input
                            className="rounded border border-line px-3 py-2"
                            onChange={(event) => setEditSpendStartDate(event.target.value)}
                            type="date"
                            value={editSpendStartDate}
                          />
                          <input
                            className="rounded border border-line px-3 py-2"
                            onChange={(event) => setEditSpendEndDate(event.target.value)}
                            type="date"
                            value={editSpendEndDate}
                          />
                          <div className="flex gap-2">
                            <button
                              className="rounded bg-neutral-900 px-3 py-1 text-white"
                              onClick={() => saveSpendPlan(plan.id)}
                              type="button"
                            >
                              Save
                            </button>
                            <button
                              className="rounded border border-line px-3 py-1"
                              onClick={() => setEditingSpendPlanId(null)}
                              type="button"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium">
                              {titleCase(plan.frequency)} / {formatMoney(plan.amount, plan.currency)}
                            </div>
                            <div className="text-xs text-neutral-500">
                              {plan.startDate}
                              {plan.endDate ? ` to ${plan.endDate}` : " onward"}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              aria-label={`Edit spend plan ${plan.id}`}
                              className="rounded border border-line px-2 py-1"
                              onClick={() => startEditingSpendPlan(plan)}
                              type="button"
                            >
                              Edit
                            </button>
                            <button
                              aria-label={`Delete spend plan ${plan.id}`}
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
                  {!spendPlans.length ? (
                    <p className="text-sm text-neutral-500">No spend plans for this source yet.</p>
                  ) : null}
                </div>
                {spendError ? <p className="text-sm text-red-600">{spendError}</p> : null}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Sheet onOpenChange={setDetailOpen} open={detailOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Source details</SheetTitle>
            <SheetDescription>Performance, setup metadata, and 3-month source trend.</SheetDescription>
          </SheetHeader>
          {detailSource && detailRow ? (
            <div className="space-y-5 px-4">
              <div>
                <h3 className="text-2xl font-semibold">{detailSource.name}</h3>
                <p className="mt-1 text-sm text-neutral-500">{performanceMessage(detailRow)}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded border border-line p-3 text-sm">
                  <p className="text-neutral-500">Revenue won</p>
                  <p className="mt-1 font-semibold">{formatMoney(detailRow.revenueWon)}</p>
                </div>
                <div className="rounded border border-line p-3 text-sm">
                  <p className="text-neutral-500">ROAS</p>
                  <p className="mt-1 font-semibold">{formatRoas(detailRow.roas)}</p>
                </div>
                <div className="rounded border border-line p-3 text-sm">
                  <p className="text-neutral-500">Clients won</p>
                  <p className="mt-1 font-semibold">{detailRow.clientsWon}</p>
                </div>
                <div className="rounded border border-line p-3 text-sm">
                  <p className="text-neutral-500">Average deal value</p>
                  <p className="mt-1 font-semibold">{formatMoney(detailRow.averageDealValue)}</p>
                </div>
              </div>

              <div className="rounded border border-line p-4 text-sm">
                <h4 className="font-semibold">Current spend-plan summary</h4>
                <div className="mt-3 space-y-1 text-neutral-600">
                  <p>Category: {titleCase(detailSource.category)}</p>
                  <p>Cost type: {titleCase(detailSource.costType)}</p>
                  <p>Created: {detailSource.createdAt ? detailSource.createdAt.slice(0, 10) : "--"}</p>
                  <p>Updated: {detailSource.updatedAt ? detailSource.updatedAt.slice(0, 10) : "--"}</p>
                  <p>Pipeline leads: {detailRow.totalPipelineLeads}</p>
                  <p>Conversion: {formatPercent(detailRow.conversionRate)}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold">3-month trend</h4>
                <div className="mt-3 space-y-2">
                  {(detailRow.monthlyRoas ?? []).map((month) => (
                    <div className="rounded border border-line p-3 text-sm" key={month.month}>
                      <div className="font-medium">{month.month}</div>
                      <div className="mt-1 text-neutral-500">Spend: {formatMoney(month.spend)}</div>
                      <div className="text-neutral-500">Revenue: {formatMoney(month.revenueWon)}</div>
                      <div className="text-neutral-900">ROAS: {formatRoas(month.roas)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  );
}
