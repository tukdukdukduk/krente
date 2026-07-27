import { exploreCrmPreview, type ClientWorkspace, type CrmSummary } from "@centralee/shared";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet } from "../lib/apiClient";
import { useBilling } from "../billing/BillingProvider";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../components/ui/sheet";
import {
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  Search,
  XCircle,
  Plus,
  ArrowRight,
  ExternalLink,
  FileText,
  Receipt,
  ShieldCheck,
  Calendar,
  Briefcase,
  Layers,
  Activity,
  Sparkles,
  ChevronRight,
  FolderKanban,
  UserCheck,
  Zap,
  CheckCircle2,
  AlertCircle,
  Globe2
} from "lucide-react";

const CRM_PAGE_SNAPSHOT_NAME = "crm-page-v2";

const emptySummary: CrmSummary = {
  metrics: {
    totalRelationships: 0,
    activeClients: 0,
    pipelineValue: 0,
    outstandingValue: 0
  },
  relationships: [],
  timeline: []
};

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function CrmPage() {
  const { token, session } = useAuth();
  const { context: billing } = useBilling();
  const [searchParams, setSearchParams] = useSearchParams();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [summary, setSummary] = useState<CrmSummary>(emptySummary);
  const [error, setError] = useState("");

  // Filter & Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [isQuickLauncherOpen, setIsQuickLauncherOpen] = useState(false);
  const [clientWorkspace, setClientWorkspace] = useState<ClientWorkspace | null>(null);
  const [isClientWorkspaceOpen, setIsClientWorkspaceOpen] = useState(false);
  const [isClientWorkspaceLoading, setIsClientWorkspaceLoading] = useState(false);

  async function openClientWorkspace(clientId?: string) {
    if (!token || !clientId) return;
    setIsClientWorkspaceOpen(true);
    setIsClientWorkspaceLoading(true);
    try {
      setClientWorkspace(await apiGet<ClientWorkspace>(`/v1/clients/${clientId}/workspace`, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open client workspace.");
      setIsClientWorkspaceOpen(false);
    } finally {
      setIsClientWorkspaceLoading(false);
    }
  }

  useEffect(() => {
    const clientId = searchParams.get("client");
    if (!clientId || !token) return;
    openClientWorkspace(clientId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("client");
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams, token]);

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<CrmSummary>(snapshotScope, CRM_PAGE_SNAPSHOT_NAME, {
      safeParse: (input: unknown) =>
        input && typeof input === "object" && "metrics" in input
          ? { success: true, data: input as CrmSummary }
          : { success: false }
    });
    if (cached) {
      setSummary(cached);
    }

    // 2. Silent background revalidation
    apiGet<CrmSummary>("/v1/crm", token)
      .then((nextSummary) => {
        const visibleSummary = billing?.status === "exploring" ? exploreCrmPreview : nextSummary;
        setSummary(visibleSummary);
        saveWorkspaceSnapshot(snapshotScope, CRM_PAGE_SNAPSHOT_NAME, visibleSummary);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load CRM."));
  }, [billing?.status, snapshotScope, token]);

  // Breakdown metrics
  const totals = useMemo(() => {
    const leads = summary.relationships.filter((r) => r.kind === "lead").length;
    const pipeline = summary.relationships.filter((r) => r.kind === "pipeline").length;
    const clients = summary.relationships.filter((r) => r.kind === "client").length;
    const totalExpected = summary.relationships.reduce((acc, r) => acc + (r.expectedValue || 0), 0);
    const totalPaid = summary.relationships.reduce((acc, r) => acc + (r.paidValue || 0), 0);

    return {
      leads,
      pipeline,
      clients,
      totalExpected,
      totalPaid
    };
  }, [summary.relationships]);

  // Filtered relationship list
  const filteredRelationships = useMemo(() => {
    return summary.relationships.filter((r) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        r.name.toLowerCase().includes(term) ||
        (r.sourceName && r.sourceName.toLowerCase().includes(term)) ||
        (r.projectNames && r.projectNames.some((p) => p.toLowerCase().includes(term)));

      if (!matchesSearch) return false;

      if (activeTab === "lead") return r.kind === "lead";
      if (activeTab === "pipeline") return r.kind === "pipeline";
      if (activeTab === "client") return r.kind === "client";
      return true;
    });
  }, [summary.relationships, searchTerm, activeTab]);

  function getEventIcon(type: string) {
    switch (type) {
      case "lead_created":
        return <Users className="h-3.5 w-3.5 text-blue-500" />;
      case "pipeline_updated":
        return <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />;
      case "client_created":
        return <UserCheck className="h-3.5 w-3.5 text-emerald-500" />;
      case "project_created":
        return <Briefcase className="h-3.5 w-3.5 text-purple-500" />;
      case "invoice_created":
      case "invoice_paid":
        return <Receipt className="h-3.5 w-3.5 text-emerald-600" />;
      case "contract_sent":
      case "contract_signed":
        return <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />;
      case "meeting_requested":
        return <Calendar className="h-3.5 w-3.5 text-pink-500" />;
      default:
        return <Activity className="h-3.5 w-3.5 text-primary" />;
    }
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Quick Action Launcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="crm-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Your relationships
            </span>
            {billing?.status === "exploring" && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">Example data</span>}
          </div>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Relationship overview</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Follow every relationship from first conversation to signed work, delivery, and payment.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="crm-quick-actions"
            onClick={() => setIsQuickLauncherOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <Zap className="h-4 w-4" />
            Quick Actions
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-2xl border border-primary/20 bg-primary/[0.05] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Globe2 className="h-5 w-5" /></span>
          <div><h3 className="font-bold text-foreground">Turn WordPress enquiries into leads</h3><p className="mt-1 text-sm text-muted-foreground">Connect Contact Form 7 once and new website enquiries arrive here automatically.</p></div>
        </div>
        <Link to="/settings/account#wordpress-lead-capture" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          Set up WordPress <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Executive Bento Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Large Pipeline Value spanning 2 columns */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="group rounded-2xl border border-border/60 bg-card p-5 sm:p-6 sm:col-span-2 relative overflow-hidden transition-all duration-300 hover:border-primary/40">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block relative z-10">Pipeline Value</span>
          <div className="mt-2 flex flex-col relative z-10">
            <span className="text-4xl font-extrabold text-foreground tabular-nums tracking-tight">{formatINR(summary.metrics.pipelineValue)}</span>
            <span className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-blue-500" /> Active deals in pipeline motion</span>
          </div>
        </motion.div>

        {/* Regular Metric Cards */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Active Clients</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{summary.metrics.activeClients}</span>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Revenue accounts</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Relationships</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{summary.metrics.totalRelationships}</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            {totals.leads} Leads · {totals.pipeline} Pipeline
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="group flex flex-col justify-between rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 sm:p-5 transition-all hover:border-amber-500/40 hover:bg-amber-500/10 relative overflow-hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block relative z-10">Outstanding Balance</span>
          <div className="mt-3 flex items-baseline justify-between relative z-10">
            <span className="text-2xl font-extrabold text-amber-600 tabular-nums">{formatINR(summary.metrics.outstandingValue)}</span>
            <DollarSign className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-[11px] text-amber-600/80 font-semibold mt-1 block relative z-10">Uncollected funds</span>
        </motion.div>
      </div>

      {/* Main Relationship Matrix & Activity Stream Layout */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Relationship Matrix (Span 2) */}
        <div className="lg:col-span-2 space-y-4" data-tour="crm-relationships">
          <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden">
            {/* Toolbar */}
            <div className="p-5 border-b border-border/60 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by relationship name, source, or project..."
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      <XCircle className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-muted-foreground font-medium">
                  Showing <span className="font-semibold text-foreground">{filteredRelationships.length}</span> of {summary.relationships.length} relationships
                </div>
              </div>

              {/* Stage Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: "all", label: `All (${summary.relationships.length})` },
                  { id: "lead", label: `Leads (${totals.leads})` },
                  { id: "pipeline", label: `Pipeline (${totals.pipeline})` },
                  { id: "client", label: `Clients (${totals.clients})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold shrink-0 transition-all ${
                      activeTab === tab.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                  <tr>
                    <th className="px-5 py-3.5">Relationship</th>
                    <th className="px-5 py-3.5">Source & Stage</th>
                    <th className="px-5 py-3.5">Linked Deliverables</th>
                    <th className="px-5 py-3.5">Financial Health (Expected / Paid / Due)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredRelationships.map((rel) => {
                    const totalVal = rel.expectedValue || 1;
                    const paidPercent = Math.min(100, Math.round(((rel.paidValue || 0) / totalVal) * 100));

                    return (
                      <tr key={rel.id} className="group hover:bg-muted/30 transition-colors">
                        {/* Name & Kind */}
                        <td className="px-5 py-4">
                          <button type="button" onClick={() => openClientWorkspace(rel.clientId)} disabled={!rel.clientId} className="flex items-center gap-2 text-left font-bold text-foreground transition-colors hover:text-primary disabled:cursor-default disabled:hover:text-foreground">
                            {rel.kind === "client" ? (
                              <UserCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : rel.kind === "pipeline" ? (
                              <TrendingUp className="h-4 w-4 text-blue-500 shrink-0" />
                            ) : (
                              <Users className="h-4 w-4 text-slate-500 shrink-0" />
                            )}
                            {rel.name}
                            {rel.clientId ? <ChevronRight className="h-3.5 w-3.5 opacity-50" /> : null}
                          </button>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Status: <span className="font-medium text-foreground">{titleCase(rel.status)}</span>
                          </div>
                        </td>

                        {/* Source & Stage */}
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground capitalize">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                rel.kind === "client"
                                  ? "bg-emerald-500"
                                  : rel.kind === "pipeline"
                                  ? "bg-blue-500"
                                  : "bg-slate-500"
                              }`}
                            />
                            {titleCase(rel.kind)}
                          </span>
                          <div className="text-xs text-muted-foreground mt-1">
                            Source: <span className="font-medium text-foreground">{rel.sourceName ?? "Direct / Organic"}</span>
                          </div>
                        </td>

                        {/* Linked Projects */}
                        <td className="px-5 py-4">
                          {rel.projectNames && rel.projectNames.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {rel.projectNames.map((proj, idx) => (
                                <span key={idx} className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 text-purple-600 border border-purple-500/20 px-2 py-0.5 text-[11px] font-semibold">
                                  <FolderKanban className="h-3 w-3" /> {proj}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">No projects yet</span>
                          )}
                        </td>

                        {/* Financial Bar */}
                        <td className="px-5 py-4 min-w-[200px]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-foreground tabular-nums">{formatINR(rel.expectedValue)}</span>
                              <span className="text-muted-foreground text-[11px]">
                                Paid: <strong className="text-emerald-600 tabular-nums">{formatINR(rel.paidValue)}</strong>
                              </span>
                            </div>

                            {/* Progress Bar */}
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                style={{ width: `${paidPercent}%` }}
                              />
                            </div>

                            {rel.outstandingValue > 0 ? (
                              <div className="text-[11px] text-amber-600 font-semibold flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" /> Due: <span className="tabular-nums">{formatINR(rel.outstandingValue)}</span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Fully Paid / Settled
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredRelationships.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-16">
                        <div className="mx-auto flex max-w-md flex-col items-center justify-center space-y-4 rounded-3xl border border-border/60 bg-card p-10 text-center relative overflow-hidden">
                          <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-primary/5 blur-3xl"></div>
                          <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-500/5 blur-3xl"></div>
                          
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted border border-border/80 shadow-xs relative z-10">
                            <Users className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div className="relative z-10">
                            <p className="text-lg font-bold text-foreground">No relationships found</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {searchTerm || activeTab !== "all"
                                ? "Try adjusting your search filters."
                                : "Start by adding leads or creating client accounts."}
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Real-Time Activity Stream (Span 1) */}
        <div className="space-y-4" data-tour="crm-timeline">
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" /> Real-Time Workspace Feed
              </h3>
              <span className="text-[11px] text-muted-foreground font-semibold">
                {summary.timeline.length} events
              </span>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {summary.timeline.map((event, idx) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <Link
                    to={event.sourcePath}
                    className="group block rounded-xl border border-border/60 bg-muted/20 p-3 hover:bg-muted/60 transition-all"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-background border border-border shrink-0 group-hover:scale-105 transition-transform">
                        {getEventIcon(event.type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                          <span className="truncate">{event.title}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </div>

                        <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="truncate">{event.relationshipName ?? "Workspace"}</span>
                          <span>{new Date(event.occurredAt).toLocaleDateString()}</span>
                        </div>

                        {typeof event.amount === "number" && event.amount > 0 && (
                          <div className="mt-1 text-[11px] font-bold text-emerald-600 tabular-nums">
                            + {formatINR(event.amount)}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}

              {summary.timeline.length === 0 && (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No activity recorded yet. Events will appear as you manage leads, projects, and contracts.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS LAUNCHER DIALOG */}
      <Dialog open={isQuickLauncherOpen} onOpenChange={setIsQuickLauncherOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" /> Workspace Quick Launcher
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Jump directly into creating leads, managing pipeline deals, drafting contracts, or creating projects.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2.5 mt-4">
            {[
              { title: "Add New Lead", desc: "Capture lead contact & source", href: "/leads", icon: Users, color: "text-blue-500" },
              { title: "Manage Pipeline", desc: "Move deal stages & values", href: "/pipeline", icon: TrendingUp, color: "text-indigo-500" },
              { title: "Client Accounts", desc: "View & onboard won clients", href: "/clients", icon: UserCheck, color: "text-emerald-500" },
              { title: "Delivery & Projects", desc: "Manage scopes & tasks", href: "/projects", icon: FolderKanban, color: "text-purple-500" },
              { title: "New contract", desc: "Draft terms and collect signatures", href: "/contracts", icon: ShieldCheck, color: "text-amber-500" },
              { title: "Invoices & Billing", desc: "Issue invoices & payment links", href: "/invoices", icon: Receipt, color: "text-emerald-600" }
            ].map((action, idx) => {
              const Icon = action.icon;
              return (
                <Link
                  key={idx}
                  to={action.href}
                  onClick={() => setIsQuickLauncherOpen(false)}
                  className="flex items-center justify-between p-3 rounded-xl border border-border/80 bg-background hover:bg-muted/60 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-muted/50 ${action.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">{action.title}</div>
                      <div className="text-[11px] text-muted-foreground">{action.desc}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </Link>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Sheet open={isClientWorkspaceOpen} onOpenChange={setIsClientWorkspaceOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-border bg-background p-0 sm:max-w-2xl">
          <SheetHeader className="border-b border-border bg-[#0B3429] px-6 py-5 text-left text-[#FFFEF8]">
            <SheetTitle className="text-[#FFFEF8]">{clientWorkspace?.client.name || "Client workspace"}</SheetTitle>
            <SheetDescription className="text-[#A8D9BF]">One relationship, every agreement, delivery, and payment.</SheetDescription>
          </SheetHeader>
          {isClientWorkspaceLoading || !clientWorkspace ? (
            <div className="space-y-3 p-6" role="status"><div className="h-20 animate-pulse rounded-xl bg-muted" /><div className="h-40 animate-pulse rounded-xl bg-muted" /><span className="sr-only">Loading client workspace</span></div>
          ) : (
            <div className="space-y-6 p-5 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-muted/50 p-4"><span className="text-xs text-muted-foreground">Contracted</span><strong className="mt-1 block font-mono text-lg">{formatINR(clientWorkspace.client.totalExpectedRevenue)}</strong></div>
                <div className="rounded-xl bg-emerald-50 p-4"><span className="text-xs text-emerald-700">Paid</span><strong className="mt-1 block font-mono text-lg text-emerald-800">{formatINR(clientWorkspace.client.totalPaid)}</strong></div>
                <div className="rounded-xl bg-amber-50 p-4"><span className="text-xs text-amber-700">Remaining</span><strong className="mt-1 block font-mono text-lg text-amber-800">{formatINR(clientWorkspace.client.totalOutstanding)}</strong></div>
              </div>

              <section aria-labelledby="journey-title"><h3 id="journey-title" className="text-sm font-semibold">Relationship map</h3><div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {[
                  ["Lead", Boolean(clientWorkspace.lead), "/leads"],
                  ["Proposal", clientWorkspace.proposals.length > 0, "/proposals"],
                  ["Contract", clientWorkspace.contracts.length > 0, "/contracts"],
                  ["Project", clientWorkspace.projects.length > 0, "/projects"],
                  ["Invoice", clientWorkspace.invoices.length > 0, "/invoices"],
                  ["Payment", clientWorkspace.payments.length > 0, "/payments"]
                ].map(([label, active, href], index) => <div key={String(label)} className="flex items-center gap-2">{index > 0 ? <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" /> : null}<Link to={String(href)} className={`min-h-9 rounded-lg border px-3 py-2 font-semibold ${active ? "border-primary/30 bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{label}</Link></div>)}
              </div></section>

              {[
                { title: "Proposals", items: clientWorkspace.proposals, href: "/proposals", label: (item: any) => `${item.title} · ${item.status} · ${formatINR(item.value)}` },
                { title: "Contracts", items: clientWorkspace.contracts, href: "/contracts", label: (item: any) => `${item.title} · ${item.status}` },
                { title: "Projects", items: clientWorkspace.projects, href: "/projects", label: (item: any) => `${item.name} · ${item.status} · ${formatINR(item.worth)}` },
                { title: "Invoices", items: clientWorkspace.invoices, href: "/invoices", label: (item: any) => `${item.invoiceNumber} · ${item.status} · ${formatINR(item.total)}` }
              ].map((group) => (
                <section key={group.title} className="border-t border-border pt-4"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">{group.title}</h3><span className="text-xs text-muted-foreground">{group.items.length}</span></div><div className="mt-2 divide-y divide-border rounded-xl border border-border bg-card">{group.items.length ? group.items.map((item: any) => <Link key={item.id} to={group.href} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-xs font-medium hover:bg-muted"><span className="truncate">{group.label(item)}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></Link>) : <p className="px-3 py-4 text-xs text-muted-foreground">No {group.title.toLowerCase()} yet.</p>}</div></section>
              ))}

              <section className="border-t border-border pt-4"><h3 className="text-sm font-semibold">Contact</h3><dl className="mt-2 grid gap-3 text-xs sm:grid-cols-2"><div><dt className="text-muted-foreground">Email</dt><dd className="mt-1 font-medium">{clientWorkspace.client.email || "Not provided"}</dd></div><div><dt className="text-muted-foreground">Phone</dt><dd className="mt-1 font-medium">{clientWorkspace.client.phone || "Not provided"}</dd></div><div><dt className="text-muted-foreground">Source</dt><dd className="mt-1 font-medium">{clientWorkspace.client.sourceName}</dd></div><div><dt className="text-muted-foreground">Meetings</dt><dd className="mt-1 font-medium">{clientWorkspace.meetings.length}</dd></div></dl></section>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
