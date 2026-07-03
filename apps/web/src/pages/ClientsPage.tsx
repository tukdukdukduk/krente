import type { ClientSummary, CreateClient, Lead, LeadSource } from "@centralee/shared";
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
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import {
  Users,
  DollarSign,
  TrendingUp,
  Plus,
  Search,
  XCircle,
  FolderKanban,
  Sparkles,
  CheckCircle2,
  Mail,
  Phone,
  ArrowRight,
  PieChart as PieChartIcon,
  Building2,
  Tag,
  CreditCard,
  UserPlus,
  ExternalLink,
  ShieldCheck,
  Zap
} from "lucide-react";

const chartColors = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#8b5cf6", // Purple
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#6366f1"  // Indigo
];

const MANUAL_SOURCE_ID = "manual";
const CLIENTS_PAGE_SNAPSHOT_NAME = "clients-page-v1";

type ChartDatum = {
  label: string;
  value: number;
};

type ClientComposerMode = "new" | "lead";

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 65%, 45%)`;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function RevenueDonutChart({ data, emptyLabel }: { data: ChartDatum[]; emptyLabel: string }) {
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
      : "#e5e7eb 0deg 360deg";

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 p-4">
      <div className="relative flex items-center justify-center shrink-0">
        <div
          aria-label={total > 0 ? "Client revenue chart" : emptyLabel}
          className="h-32 w-32 shrink-0 rounded-full border-4 border-background shadow-sm"
          role="img"
          style={{ background: `conic-gradient(${gradient})` }}
        />
        <div className="absolute h-20 w-20 rounded-full bg-card shadow-inner flex flex-col items-center justify-center text-center p-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Total</span>
          <span className="text-xs font-extrabold text-foreground truncate max-w-full px-1 font-mono">
            {total > 0 ? `₹${(total / 1000).toFixed(0)}k` : "₹0"}
          </span>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-2.5">
        {total > 0 ? (
          data.slice(0, 5).map((item, index) => {
            const pct = Math.round((item.value / total) * 100);
            return (
              <div className="flex items-center justify-between gap-3 text-xs" key={item.label}>
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: chartColors[index % chartColors.length] }}
                  />
                  <span className="truncate font-semibold text-foreground">{item.label}</span>
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-muted-foreground">{pct}%</span>
                  <span className="font-bold text-foreground">₹{item.value.toLocaleString("en-IN")}</span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-4 text-xs text-muted-foreground">
            <PieChartIcon className="h-6 w-6 text-muted-foreground/40 mx-auto mb-1" />
            <p>{emptyLabel}</p>
          </div>
        )}
        {data.length > 5 && (
          <p className="text-[10px] text-muted-foreground text-right font-medium">+ {data.length - 5} more clients</p>
        )}
      </div>
    </div>
  );
}

export function ClientsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [summary, setSummary] = useState<ClientSummary | null>(null);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Search & Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "projects" | "outstanding">("all");

  // Form composer states
  const [clientMode, setClientMode] = useState<ClientComposerMode>("new");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState(MANUAL_SOURCE_ID);
  const [sourceName, setSourceName] = useState("Manual");
  const [sourceCostType, setSourceCostType] = useState<CreateClient["sourceCostType"]>("free");
  const [expectedRevenue, setExpectedRevenue] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState("");

  async function loadData(authToken: string) {
    const [clientSummary, leadSources, nextLeads] = await Promise.all([
      apiGet<ClientSummary>("/v1/clients", authToken),
      apiGet<LeadSource[]>("/v1/lead-sources", authToken),
      apiGet<Lead[]>("/v1/leads", authToken)
    ]);

    setSummary(clientSummary);
    setSources(leadSources);
    setLeads(nextLeads);
    saveWorkspaceSnapshot(snapshotScope, CLIENTS_PAGE_SNAPSHOT_NAME, {
      summary: clientSummary,
      sources: leadSources,
      leads: nextLeads
    });
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ summary: ClientSummary; sources: LeadSource[]; leads: Lead[] }>(
      snapshotScope,
      CLIENTS_PAGE_SNAPSHOT_NAME,
      {
        safeParse: (input: unknown) =>
          input && typeof input === "object" && "summary" in input && "sources" in input
            ? { success: true, data: input as { summary: ClientSummary; sources: LeadSource[]; leads: Lead[] } }
            : { success: false }
      }
    );
    if (cached) {
      setSummary(cached.summary);
      setSources(cached.sources);
      setLeads(cached.leads);
    }

    // 2. Silent background revalidation
    loadData(token).catch((err) => setError(err instanceof Error ? err.message : "Could not load clients."));
  }, [snapshotScope, token]);

  const revenueMix = useMemo<ChartDatum[]>(
    () => (summary?.revenueMix ?? []).map((item) => ({ label: item.clientName, value: item.value })),
    [summary]
  );

  const convertibleLeads = useMemo(
    () => leads.filter((lead) => lead.leadStatus !== "archived" && !lead.clientId),
    [leads]
  );

  const selectedLead = useMemo(
    () => convertibleLeads.find((lead) => lead.id === selectedLeadId) ?? null,
    [convertibleLeads, selectedLeadId]
  );

  // Filtered Client List
  const filteredClients = useMemo(() => {
    return (summary?.items ?? []).filter((client) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        client.name.toLowerCase().includes(term) ||
        (client.companyName && client.companyName.toLowerCase().includes(term)) ||
        (client.email && client.email.toLowerCase().includes(term)) ||
        (client.phone && client.phone.toLowerCase().includes(term));

      if (!matchesSearch) return false;

      if (activeTab === "projects") {
        return client.projectNames && client.projectNames.length > 0;
      }
      if (activeTab === "outstanding") {
        return (client.totalOutstanding ?? 0) > 0;
      }
      return true;
    });
  }, [summary, searchTerm, activeTab]);

  function resetComposer() {
    setClientMode("new");
    setName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setSelectedSourceId(MANUAL_SOURCE_ID);
    setSourceName("Manual");
    setSourceCostType("free");
    setExpectedRevenue("");
    setSelectedLeadId("");
    setIsSaving(false);
    setError("");
  }

  function openComposer() {
    resetComposer();
    setIsComposerOpen(true);
  }

  function handleComposerOpenChange(nextOpen: boolean) {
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
          setError("Choose a lead to convert.");
          setIsSaving(false);
          return;
        }

        await apiPost(`/v1/pipeline/${selectedLeadId}/convert-to-client`, {}, token);
        await loadData(token);
        handleComposerOpenChange(false);
        return;
      }

      await apiPost(
        "/v1/clients",
        {
          name,
          companyName: companyName || undefined,
          email: email || undefined,
          phone: phone || undefined,
          sourceName,
          sourceCostType,
          totalExpectedRevenue: expectedRevenue ? Number(expectedRevenue) : 0
        },
        token
      );

      await loadData(token);
      handleComposerOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create client.");
      setIsSaving(false);
    }
  }

  function formatMoney(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  }

  const totals = summary?.totals;
  const collectionRate = totals && totals.totalExpectedRevenue > 0
    ? Math.round((totals.totalPaid / totals.totalExpectedRevenue) * 100)
    : 0;

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="clients-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Users className="h-3 w-3" /> Client CRM Engine
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Clients</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Track active client accounts, contract values, payment progress, and acquisition sources in one unified dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="clients-create"
            onClick={openComposer}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <UserPlus className="h-4 w-4" />
            Add Client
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

      {/* 4 Executive KPI Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Accounts</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{totals?.totalClients ?? 0}</span>
            <span className="text-xs text-muted-foreground">clients</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Active client portfolio</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Expected Revenue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 group-hover:scale-110 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{formatMoney(totals?.totalExpectedRevenue ?? 0)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total contract worth</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Collected Revenue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{formatMoney(totals?.totalPaid ?? 0)}</span>
            <span className="text-xs font-semibold text-emerald-500">{collectionRate}% paid</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Collected to date</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Outstanding</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 group-hover:scale-110 transition-transform">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{formatMoney(totals?.totalOutstanding ?? 0)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Pending collections</p>
        </div>
      </div>

      {/* Main Grid: Data Table & Revenue Mix Donut */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(18rem,0.9fr)]">
        {/* Main Data Table */}
        <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden flex flex-col justify-between" data-tour="clients-directory">
          <div>
            {/* Toolbar */}
            <div className="p-5 border-b border-border/60 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search clients by name, company, email..."
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      <XCircle className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-muted-foreground font-medium">
                  Showing <span className="font-semibold text-foreground">{filteredClients.length}</span> of {summary?.items.length ?? 0} clients
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: `All Clients (${summary?.items.length ?? 0})` },
                  { id: "projects", label: `With Projects (${summary?.items.filter((c) => c.projectNames && c.projectNames.length > 0).length ?? 0})` },
                  { id: "outstanding", label: `Outstanding (${summary?.items.filter((c) => (c.totalOutstanding ?? 0) > 0).length ?? 0})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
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
                    <th className="px-5 py-3.5">Client & Contact</th>
                    <th className="px-5 py-3.5">Linked Projects</th>
                    <th className="px-5 py-3.5">Acquisition Source</th>
                    <th className="px-5 py-3.5">Financial Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredClients.map((client) => {
                    const avatarBg = getAvatarColor(client.name);
                    const initials = getInitials(client.name);
                    const expected = client.totalExpectedRevenue || 0;
                    const paid = client.totalPaid || 0;
                    const outstanding = client.totalOutstanding || 0;
                    const paidPct = expected > 0 ? Math.min(100, Math.round((paid / expected) * 100)) : 0;

                    return (
                      <tr key={client.id} className="group hover:bg-muted/30 transition-colors">
                        {/* Client & Contact */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold text-white text-xs shadow-xs"
                              style={{ backgroundColor: avatarBg }}
                            >
                              {initials}
                            </div>
                            <div>
                              <div className="font-bold text-foreground group-hover:text-primary transition-colors">
                                {client.name}
                              </div>
                              {client.companyName && (
                                <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <Building2 className="h-3 w-3" /> {client.companyName}
                                </div>
                              )}
                              <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                                {client.email && (
                                  <a href={`mailto:${client.email}`} className="hover:text-primary flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> {client.email}
                                  </a>
                                )}
                                {client.phone && (
                                  <a href={`tel:${client.phone}`} className="hover:text-primary flex items-center gap-1">
                                    <Phone className="h-3 w-3" /> {client.phone}
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Linked Projects */}
                        <td className="px-5 py-4">
                          {client.projectNames && client.projectNames.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {client.projectNames.map((proj, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 rounded-md bg-muted/80 px-2 py-0.5 text-[11px] font-medium text-foreground border border-border/50"
                                >
                                  <FolderKanban className="h-3 w-3 text-primary" /> {proj}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground/60 italic">No projects linked yet</span>
                          )}
                        </td>

                        {/* Acquisition Source */}
                        <td className="px-5 py-4">
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground bg-muted px-2.5 py-0.5 rounded-full border border-border/50">
                              <Tag className="h-3 w-3 text-primary" /> {client.sourceName}
                            </span>
                            <div className="text-[11px] text-muted-foreground">
                              {titleCase(client.sourceCostType)} · CAC: ₹{client.acquisitionCost}
                            </div>
                          </div>
                        </td>

                        {/* Financial Progress */}
                        <td className="px-5 py-4 min-w-[12rem]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className="font-bold text-foreground">Expected: {formatMoney(expected)}</span>
                              <span className="font-semibold text-emerald-500">{paidPct}%</span>
                            </div>

                            {/* Progress Bar */}
                            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${paidPct}%` }}
                              />
                            </div>

                            <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                              <span>Paid: ₹{paid.toLocaleString("en-IN")}</span>
                              {outstanding > 0 ? (
                                <span className="text-amber-500 font-semibold">Left: ₹{outstanding.toLocaleString("en-IN")}</span>
                              ) : (
                                <span className="text-emerald-500 font-semibold">Fully paid</span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredClients.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Users className="h-8 w-8 text-muted-foreground/50" />
                          <p className="text-sm font-semibold">No clients found</p>
                          <p className="text-xs max-w-xs text-muted-foreground">
                            {searchTerm || activeTab !== "all"
                              ? "Try adjusting your search query or filter tabs."
                              : "Click 'Add Client' to create a new client account or convert a lead."}
                          </p>
                          <button
                            onClick={openComposer}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add First Client
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Revenue Mix Analytics Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4 h-fit" data-tour="clients-analytics">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-primary" /> Revenue Contribution Mix
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Projected revenue breakdown by individual client accounts.
            </p>
          </div>

          <RevenueDonutChart
            data={revenueMix}
            emptyLabel="Client revenue mix will populate once clients are created with expected revenue."
          />

          <div className="pt-3 border-t border-border/60 space-y-2 text-xs">
            <div className="p-3 rounded-xl bg-muted/40 border border-border/50 flex items-center justify-between">
              <span className="text-muted-foreground">Total Portfolio Worth:</span>
              <span className="font-mono font-bold text-foreground">{formatMoney(totals?.totalExpectedRevenue ?? 0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ADD CLIENT / CONVERT LEAD MODAL DIALOG */}
      <Dialog onOpenChange={handleComposerOpenChange} open={isComposerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" /> Client Creation Studio
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Create a direct client or pick an existing lead to convert into a won client.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-5 mt-3" onSubmit={createClient}>
            {/* Mode Selector Tabs */}
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  clientMode === "new"
                    ? "border-primary bg-primary/5 text-primary font-bold shadow-xs"
                    : "border-border/80 text-foreground hover:bg-muted/50"
                }`}
                onClick={() => setClientMode("new")}
                type="button"
              >
                <div className="flex items-center gap-2 text-sm">
                  <UserPlus className="h-4 w-4" /> New Standalone Client
                </div>
                <div className="mt-1 text-[11px] font-normal text-muted-foreground">
                  Enter direct client contact details and set acquisition source.
                </div>
              </button>

              <button
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  clientMode === "lead"
                    ? "border-primary bg-primary/5 text-primary font-bold shadow-xs"
                    : "border-border/80 text-foreground hover:bg-muted/50"
                }`}
                onClick={() => setClientMode("lead")}
                type="button"
              >
                <div className="flex items-center gap-2 text-sm">
                  <Zap className="h-4 w-4 text-amber-500" /> Convert From Lead
                </div>
                <div className="mt-1 text-[11px] font-normal text-muted-foreground">
                  Convert a qualified lead into a won client account.
                </div>
              </button>
            </div>

            {clientMode === "new" ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Client Name *</label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sarah Connor"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Company Name</label>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Corporation"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. sarah@acme.com"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Phone Number</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Acquisition Source</label>
                    <select
                      value={selectedSourceId}
                      onChange={(e) => updateSourceSelection(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value={MANUAL_SOURCE_ID}>Manual / Untracked</option>
                      {sources.map((source) => (
                        <option key={source.id} value={source.id}>
                          {source.name} ({titleCase(source.costType)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Expected Contract Revenue (INR)</label>
                    <input
                      type="number"
                      min="0"
                      value={expectedRevenue}
                      onChange={(e) => setExpectedRevenue(e.target.value)}
                      placeholder="e.g. 150000"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground bg-muted/40 p-3 rounded-xl border border-border/50">
                  💡 Customer Acquisition Cost (CAC) will be calculated automatically by dividing total source spend by all clients acquired from that channel.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Select Lead to Convert *</label>
                  <select
                    required
                    value={selectedLeadId}
                    onChange={(e) => setSelectedLeadId(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Choose a lead to convert...</option>
                    {convertibleLeads.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {(lead.contactName ?? lead.title)} · {lead.sourceName} · ₹{lead.value}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedLead ? (
                  <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1.5 text-xs">
                    <p className="font-bold text-foreground text-sm">{selectedLead.contactName ?? selectedLead.title}</p>
                    <p><strong className="text-foreground">Lead Title:</strong> {selectedLead.title}</p>
                    <p><strong className="text-foreground">Current Lead Status:</strong> {titleCase(selectedLead.leadStatus)}</p>
                    <p><strong className="text-foreground">Acquisition Channel:</strong> {selectedLead.sourceName} ({titleCase(selectedLead.sourceCostType)})</p>
                    <p><strong className="text-foreground">Expected Contract Value:</strong> ₹{selectedLead.value}</p>
                  </div>
                ) : null}

                {!convertibleLeads.length ? (
                  <p className="text-xs text-muted-foreground italic text-center py-2">
                    No open leads available for conversion right now.
                  </p>
                ) : null}

                <p className="text-[11px] text-muted-foreground">
                  Converting a lead automatically marks it as <strong className="text-foreground">Won</strong> and establishes a permanent client account.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || (clientMode === "lead" && !convertibleLeads.length)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isSaving ? "Saving..." : clientMode === "lead" ? "Convert Lead to Client" : "Save Client Account"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
