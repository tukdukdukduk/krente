import type { LeadSource, PipelineSourcePerformance, SourceSpendPlan } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPatchLocalFirst,
  apiPost,
  apiPostLocalFirst,
  isPermanentMutationError
} from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { blockNonNumericKeystrokes } from "../lib/inputValidation";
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
import {
  TrendingUp,
  Target,
  DollarSign,
  PieChart as PieChartIcon,
  Plus,
  XCircle,
  Sparkles,
  Edit2,
  Trash2,
  Eye,
  ArrowUpRight,
  ChevronRight,
  Award,
  Zap,
  Tag,
  Calendar,
  Layers,
  LoaderCircle
} from "lucide-react";

const PIPELINE_PAGE_SNAPSHOT_NAME = "pipeline-page-v2";

const chartColors = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899", "#64748b"];
const sourceCategories = ["social", "marketplace", "referral", "ads", "organic", "outbound", "other"] as const;
const costTypes = ["free", "paid", "mixed"] as const;
const spendFrequencies = ["one_time", "daily", "weekly", "monthly"] as const;

type DistributionDatum = PipelineSourcePerformance["spendDistribution"][number];
type PerformanceRow = PipelineSourcePerformance["rows"][number];
type EditorMode = "create" | "edit";

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatINR(value: number | null | undefined) {
  if (value === null || value === undefined) return "--";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function formatRoas(value: number | null | undefined) {
  if (value === null || value === undefined) return "--";
  return `${value.toFixed(1).replace(/\.0$/, "")}x`;
}

function performanceMessage(row: PerformanceRow) {
  if (row.roas !== null && row.roas >= 4) return "Strong Performer";
  if (row.roas !== null && row.roas >= 1.5) return "Stable Performer";
  return "Needs Attention";
}

function getPerformanceBadgeColor(row: PerformanceRow) {
  if (row.roas !== null && row.roas >= 4) return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40";
  if (row.roas !== null && row.roas >= 1.5) return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40";
  return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40";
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
      : "#e2e8f0 0deg 360deg";

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div
        aria-label={total > 0 ? "Pipeline distribution chart" : emptyLabel}
        className="h-32 w-32 shrink-0 rounded-full border-4 border-card shadow-md transition-all hover:scale-105"
        role="img"
        style={{ background: `conic-gradient(${gradient})` }}
      />
      <div className="min-w-0 flex-1 space-y-2.5 w-full">
        {total > 0 ? (
          data.map((item, index) => (
            <div className="flex items-center justify-between gap-3 text-xs" key={item.sourceId}>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: chartColors[index % chartColors.length] }}
                />
                <span className="truncate font-semibold text-foreground">{item.sourceName}</span>
              </span>
              <span className="font-bold text-foreground">{formatINR(item.amount)}</span>
            </div>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">{emptyLabel}</p>
        )}
      </div>
    </div>
  );
}

export function PipelinePage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [performance, setPerformance] = useState<PipelineSourcePerformance | null>(null);
  const [spendPlans, setSpendPlans] = useState<SourceSpendPlan[]>([]);
  const [pageError, setPageError] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [spendError, setSpendError] = useState("");
  const [isSavingSource, setIsSavingSource] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>("create");
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [detailSourceId, setDetailSourceId] = useState("");

  // Create Source Form State
  const [createName, setCreateName] = useState("");
  const [createCategory, setCreateCategory] = useState<(typeof sourceCategories)[number]>("social");
  const [createCostType, setCreateCostType] = useState<(typeof costTypes)[number]>("free");
  const [createSpendFrequency, setCreateSpendFrequency] = useState<(typeof spendFrequencies)[number]>("weekly");
  const [createSpendAmount, setCreateSpendAmount] = useState("1500");
  const [createSpendStartDate, setCreateSpendStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [createSpendEndDate, setCreateSpendEndDate] = useState("");

  // Edit Source Form State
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

  function updateSources(update: (current: LeadSource[]) => LeadSource[]) {
    setSources((current) => {
      const next = update(current);
      if (performance) {
        saveWorkspaceSnapshot(snapshotScope, PIPELINE_PAGE_SNAPSHOT_NAME, {
          sources: next,
          performance
        });
      }
      return next;
    });
  }

  async function loadSpendPlans(sourceId: string, authToken: string) {
    setSpendPlans(await apiGet<SourceSpendPlan[]>(`/v1/lead-sources/${sourceId}/spend-plans`, authToken));
  }

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ sources: LeadSource[]; performance: PipelineSourcePerformance }>(
      snapshotScope,
      PIPELINE_PAGE_SNAPSHOT_NAME,
      {
        safeParse: (input: unknown) =>
          input && typeof input === "object" && "sources" in input && "performance" in input
            ? { success: true, data: input as any }
            : { success: false }
      }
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
    if (!token || !editorOpen || editorMode !== "edit" || !selectedSourceId) return;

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
    if (!token || isSavingSource) return;

    setSourceError("");
    setSpendError("");
    setIsSavingSource(true);
    const payload = {
      name: createName,
      category: createCategory,
      costType: createCostType,
      defaultCurrency: "INR",
      defaultCost: createNeedsSpendSetup ? Number(createSpendAmount) : 0
    };
    const now = new Date().toISOString();
    const localId = `local_${crypto.randomUUID()}`;
    const localSource: LeadSource = {
      id: localId,
      ...payload,
      status: "active",
      createdAt: now,
      updatedAt: now
    };
    try {
      updateSources((current) => [localSource, ...current]);
      setEditorOpen(false);
      setSelectedSourceId(localId);
      const { completion } = await apiPostLocalFirst<LeadSource>("/v1/lead-sources", payload, token);
      void completion
        .then(async (created) => {
          updateSources((current) => current.map((source) => source.id === localId ? created : source));
          setSelectedSourceId((current) => current === localId ? created.id : current);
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
        })
        .catch((err) => {
          if (!isPermanentMutationError(err)) return;
          updateSources((current) => current.filter((source) => source.id !== localId));
          setSourceError(err instanceof Error ? err.message : "Could not create source.");
        });
    } catch (err) {
      updateSources((current) => current.filter((source) => source.id !== localId));
      const message = err instanceof Error ? err.message : "Could not create source.";
      if (createNeedsSpendSetup) {
        setSpendError(message);
      } else {
        setSourceError(message);
      }
    } finally {
      setIsSavingSource(false);
    }
  }

  async function saveSource() {
    if (!token || !selectedSource || isSavingSource) return;

    setSourceError("");
    setIsSavingSource(true);
    const original = selectedSource;
    const payload = {
      name: editSourceName,
      category: editSourceCategory,
      costType: editSourceCostType
    };
    try {
      updateSources((current) => current.map((source) =>
        source.id === original.id ? { ...source, ...payload, updatedAt: new Date().toISOString() } : source
      ));
      setEditorOpen(false);
      const { completion } = await apiPatchLocalFirst<LeadSource>(
        `/v1/lead-sources/${original.id}`,
        payload,
        token
      );
      void completion
        .then((saved) => updateSources((current) => current.map((source) => source.id === original.id ? saved : source)))
        .catch((err) => {
          if (!isPermanentMutationError(err)) return;
          updateSources((current) => current.map((source) => source.id === original.id ? original : source));
          setSourceError(err instanceof Error ? err.message : "Could not update source.");
        });
    } catch (err) {
      updateSources((current) => current.map((source) => source.id === original.id ? original : source));
      setSourceError(err instanceof Error ? err.message : "Could not update source.");
    } finally {
      setIsSavingSource(false);
    }
  }

  async function deleteSource(source: LeadSource) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    if (!token) return;

    setSourceError("");
    try {
      await apiDelete(`/v1/lead-sources/${source.id}`, token);
      await loadData(token);
      if (detailSourceId === source.id) setDetailOpen(false);
      if (selectedSourceId === source.id) setEditorOpen(false);
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : "Could not delete source.");
    }
  }

  async function createSpendPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedSource) return;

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
    if (!token || !selectedSource) return;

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
    if (!window.confirm("Are you sure you want to delete this?")) return;
    if (!token || !selectedSource) return;

    setSpendError("");
    try {
      await apiDelete(`/v1/lead-sources/${selectedSource.id}/spend-plans/${planId}`, token);
      await Promise.all([loadSpendPlans(selectedSource.id, token), loadData(token)]);
    } catch (err) {
      setSpendError(err instanceof Error ? err.message : "Could not delete spend plan.");
    }
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Quick Action Launcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="pipeline-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Target className="h-3 w-3" /> Find work
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Lead channels</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            See which channels bring the right work, what they cost, and how reliably they convert.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="pipeline-create"
            onClick={openCreateEditor}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <Plus className="h-4 w-4" />
            Add Lead Source
          </button>
        </div>
      </div>

      {pageError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{pageError}</span>
          <button onClick={() => setPageError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* 4 Executive KPI Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Won Revenue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-emerald-600">
              {formatINR(performance?.totals?.revenueWon)}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total revenue won from leads</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Conversion Rate</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 group-hover:scale-110 transition-transform">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-blue-600">
              {formatPercent(performance?.totals?.conversionRate ?? 0)}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Lead to client conversion win rate</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pipeline Leads</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 group-hover:scale-110 transition-transform">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">
              {performance?.totals?.totalPipelineLeads ?? 0}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total leads tracked in pipeline</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Channels</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 group-hover:scale-110 transition-transform">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{sources.length}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Lead acquisition sources</p>
        </div>
      </div>

      {/* Spend & Revenue Distribution Donut Grid */}
      <div className="grid gap-6 lg:grid-cols-2" data-tour="pipeline-charts">
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-purple-600" /> Marketing Spend Distribution
            </h3>
            <span className="text-xs text-muted-foreground font-semibold">By lead source</span>
          </div>
          <PieChart
            data={performance?.spendDistribution ?? []}
            emptyLabel="No spend recorded across channels yet."
          />
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> Revenue Yield Distribution
            </h3>
            <span className="text-xs text-muted-foreground font-semibold">By lead source</span>
          </div>
          <PieChart
            data={performance?.revenueDistribution ?? []}
            emptyLabel="No pipeline revenue linked to sources yet."
          />
        </div>
      </div>

      {/* Main Channel Performance Matrix Table */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden" data-tour="pipeline-matrix">
        <div className="p-5 border-b border-border/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" /> Channel Performance Matrix
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              ROAS multipliers, conversion rates, and spend efficiency by lead channel
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
              <tr>
                <th className="px-5 py-3.5">Lead Channel</th>
                <th className="px-5 py-3.5">Category & Type</th>
                <th className="px-5 py-3.5 text-right">Spend</th>
                <th className="px-5 py-3.5 text-right">Revenue</th>
                <th className="px-5 py-3.5 text-right">ROAS</th>
                <th className="px-5 py-3.5 text-center">Performance</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {performance?.rows?.map((row) => {
                const source = sources.find((s) => s.id === row.sourceId);
                return (
                  <tr key={row.sourceId} className="group hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-bold text-foreground">{row.sourceName}</div>
                      <div className="text-[11px] text-muted-foreground">{row.totalPipelineLeads} leads generated</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground capitalize">
                          {titleCase(row.category)}
                        </span>
                        <span className="text-[10px] uppercase font-mono text-muted-foreground">
                          {row.costType}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right font-semibold text-foreground">{formatINR(row.spend)}</td>
                    <td className="px-5 py-4 text-right font-bold text-emerald-600">{formatINR(row.revenueWon)}</td>
                    <td className="px-5 py-4 text-right font-extrabold text-foreground">{formatRoas(row.roas)}</td>
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${getPerformanceBadgeColor(row)}`}>
                        {performanceMessage(row)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openDetails(row.sourceId)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                          title="Inspect details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {source && (
                          <button
                            onClick={() => openEditEditor(source)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Edit lead source"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {(!performance?.rows || performance.rows.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Target className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-semibold">No lead sources added yet</p>
                      <p className="text-xs max-w-xs text-muted-foreground">
                        Click 'Add Lead Source' to define marketing acquisition channels.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT / CREATE LEAD SOURCE DIALOG MODAL */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="sm:max-w-xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {editorMode === "create" ? "Add Lead Acquisition Source" : `Edit Source: ${selectedSource?.name}`}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Configure lead sources, cost structure, and spend allocations.
            </DialogDescription>
          </DialogHeader>

          {editorMode === "create" ? (
            <form className="space-y-4 mt-3" onSubmit={createSource}>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Source Name *</label>
                <input
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Google Search Ads or LinkedIn Outreach"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Category</label>
                  <select
                    value={createCategory}
                    onChange={(e) => setCreateCategory(e.target.value as any)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 capitalize"
                  >
                    {sourceCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {titleCase(cat)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Cost Structure</label>
                  <select
                    value={createCostType}
                    onChange={(e) => setCreateCostType(e.target.value as any)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 uppercase"
                  >
                    {costTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {createNeedsSpendSetup && (
                <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
                  <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4 text-emerald-600" /> Initial Spend Allocation
                  </h4>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground mb-1 flex items-center justify-between">
                        <span>Amount (₹)</span>
                        {createSpendAmount && !isNaN(parseFloat(createSpendAmount)) && parseFloat(createSpendAmount) > 0 ? (
                          <span className="text-[10px] font-mono font-bold text-emerald-600">
                            ₹{parseFloat(createSpendAmount).toLocaleString("en-IN")}
                          </span>
                        ) : null}
                      </label>
                      <input
                        type="number"
                        min="0"
                        onKeyDown={blockNonNumericKeystrokes}
                        value={createSpendAmount}
                        onChange={(e) => setCreateSpendAmount(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Frequency</label>
                      <select
                        value={createSpendFrequency}
                        onChange={(e) => setCreateSpendFrequency(e.target.value as any)}
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground capitalize"
                      >
                        {spendFrequencies.map((f) => (
                          <option key={f} value={f}>
                            {titleCase(f)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {sourceError ? <p className="text-xs text-rose-600">{sourceError}</p> : null}

              <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSource}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
                >
                  {isSavingSource ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {isSavingSource ? "Saving…" : "Save Source"}
                </button>
              </div>
            </form>
          ) : (
            /* EDIT SOURCE MODE */
            <div className="space-y-6 mt-3">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Source Name</label>
                  <input
                    value={editSourceName}
                    onChange={(e) => setEditSourceName(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Category</label>
                    <select
                      value={editSourceCategory}
                      onChange={(e) => setEditSourceCategory(e.target.value as any)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground capitalize"
                    >
                      {sourceCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {titleCase(cat)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Cost Type</label>
                    <select
                      value={editSourceCostType}
                      onChange={(e) => setEditSourceCostType(e.target.value as any)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground uppercase"
                    >
                      {costTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={saveSource}
                    disabled={isSavingSource}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                  >
                    {isSavingSource ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                    {isSavingSource ? "Saving…" : "Save Source Details"}
                  </button>

                  {selectedSource && (
                    <button
                      type="button"
                      onClick={() => deleteSource(selectedSource)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Source
                    </button>
                  )}
                </div>
              </div>

              {/* Spend Plans List for Edit Mode */}
              <div className="border-t border-border/60 pt-4 space-y-3">
                <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 text-purple-600" /> Active Spend Schedules ({spendPlans.length})
                </h4>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {spendPlans.map((plan) => (
                    <div key={plan.id} className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 text-xs">
                      <div>
                        <span className="font-bold text-foreground">{formatINR(plan.amount)}</span>
                        <span className="text-muted-foreground capitalize"> / {plan.frequency.replace(/_/g, " ")}</span>
                        <div className="text-[10px] text-muted-foreground">From {plan.startDate}</div>
                      </div>
                      <button
                        onClick={() => deleteSpendPlan(plan.id)}
                        className="p-1 text-rose-600 hover:text-rose-700"
                        title="Delete spend plan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {spendPlans.length === 0 && (
                    <p className="text-xs text-muted-foreground py-2">No active spend schedules linked.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* CHANNEL DETAILS INSPECTOR SHEET */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent className="sm:max-w-md border-border bg-card p-6 shadow-2xl">
          <SheetHeader>
            <SheetTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" /> Channel Performance Inspector
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Detailed performance metrics for {detailSource?.name}
            </SheetDescription>
          </SheetHeader>

          {detailRow && (
            <div className="space-y-6 mt-6 text-xs">
              <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Channel Name</span>
                  <span className="font-bold text-foreground">{detailRow.sourceName}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-semibold capitalize text-foreground">{detailRow.category}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Cost Structure</span>
                  <span className="font-mono uppercase text-foreground">{detailRow.costType}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Leads Generated</span>
                  <span className="font-bold text-foreground">{detailRow.totalPipelineLeads}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Total Spend</span>
                  <span className="font-bold text-foreground">{formatINR(detailRow.spend)}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-muted-foreground">Revenue Generated</span>
                  <span className="font-extrabold text-emerald-600">{formatINR(detailRow.revenueWon)}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground font-bold">ROAS Multiplier</span>
                  <span className="font-extrabold text-lg text-primary">{formatRoas(detailRow.roas)}</span>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
