import type { Lead, LeadSource } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { UsageMeter } from "../components/billing/UsageMeter";
import {
  apiDelete,
  apiGet,
  apiPatchLocalFirst,
  apiPost,
  apiPostLocalFirst,
  isEntitlementError,
  isPermanentMutationError,
  isQuotaError
} from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { sanitizePersonNameInput, sanitizePhoneInput } from "../lib/inputValidation";
import { motion } from "motion/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import {
  Plus,
  Search,
  Users,
  TrendingUp,
  DollarSign,
  Layers,
  ArrowUpRight,
  Edit3,
  Trash2,
  Filter,
  CheckCircle2,
  X,
  Sparkles,
  Phone,
  Mail,
  UserCheck
} from "lucide-react";
import { authorizeGoogleDrive } from "../auth/authActions";
import { findGoogleDriveImportFiles, importLeadsFromText, readGoogleDriveImportFile, type GoogleDriveImportFile } from "../lib/googleDrive";

const LEAD_STATUS_OPTIONS: Array<{ value: Lead["leadStatus"]; label: string; color: string; bg: string; border: string }> = [
  { value: "new", label: "New", color: "text-blue-700", bg: "bg-blue-50 dark:bg-blue-950/40", border: "border-blue-200 dark:border-blue-800" },
  { value: "contacted", label: "Contacted", color: "text-amber-700", bg: "bg-amber-50 dark:bg-amber-950/40", border: "border-amber-200 dark:border-amber-800" },
  { value: "qualified", label: "Qualified", color: "text-purple-700", bg: "bg-purple-50 dark:bg-purple-950/40", border: "border-purple-200 dark:border-purple-800" },
  { value: "proposal_sent", label: "Proposal sent", color: "text-indigo-700", bg: "bg-indigo-50 dark:bg-indigo-950/40", border: "border-indigo-200 dark:border-indigo-800" },
  { value: "closed", label: "Closed", color: "text-emerald-700", bg: "bg-emerald-50 dark:bg-emerald-950/40", border: "border-emerald-200 dark:border-emerald-800" },
  { value: "lost", label: "Lost", color: "text-rose-700", bg: "bg-rose-50 dark:bg-rose-950/40", border: "border-rose-200 dark:border-rose-800" }
];

const LEADS_PAGE_SNAPSHOT_NAME = "leads-page-v1";

export function LeadsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadError, setLeadError] = useState("");
  const [isSavingLead, setIsSavingLead] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [driveAccessToken, setDriveAccessToken] = useState("");
  const [driveFiles, setDriveFiles] = useState<GoogleDriveImportFile[]>([]);
  const [driveSearch, setDriveSearch] = useState("");
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Dialog & Filtering states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeStatusFilter, setActiveStatusFilter] = useState<string>("all");

  // Form states for Add Lead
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

  // Form states for Edit Lead Modal
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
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

  function updateLeads(update: (current: Lead[]) => Lead[]) {
    setLeads((current) => {
      const next = update(current);
      saveWorkspaceSnapshot(snapshotScope, LEADS_PAGE_SNAPSHOT_NAME, { sources, leads: next });
      return next;
    });
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ sources: LeadSource[]; leads: Lead[] }>(
      snapshotScope,
      LEADS_PAGE_SNAPSHOT_NAME,
      {
        safeParse: (input: unknown) =>
          input && typeof input === "object" && "leads" in input
            ? { success: true, data: input as { sources: LeadSource[]; leads: Lead[] } }
            : { success: false }
      }
    );
    if (cached) {
      setSources(cached.sources);
      setLeads(cached.leads);
    }

    // 2. Silent background revalidation
    loadData(token).catch((err) => setLeadError(err instanceof Error ? err.message : "Could not load leads."));
  }, [snapshotScope, token]);

  // Analytics & Aggregations
  const analytics = useMemo(() => {
    const totalLeads = leads.length;
    const totalPipelineValue = leads.reduce((acc, l) => acc + (l.value || 0), 0);
    const closedWonCount = leads.filter((l) => l.leadStatus === "closed").length;
    const conversionRate = totalLeads > 0 ? ((closedWonCount / totalLeads) * 100).toFixed(1) : "0.0";

    // Source breakdown & top source
    const sourceCounts: Record<string, { count: number; value: number }> = {};
    leads.forEach((l) => {
      const srcName = l.sourceName || "Direct / Custom";
      if (!sourceCounts[srcName]) {
        sourceCounts[srcName] = { count: 0, value: 0 };
      }
      sourceCounts[srcName].count += 1;
      sourceCounts[srcName].value += l.value || 0;
    });

    let topSource = "None";
    let maxCount = 0;
    Object.entries(sourceCounts).forEach(([name, data]) => {
      if (data.count > maxCount) {
        maxCount = data.count;
        topSource = name;
      }
    });

    // Funnel stage breakdown
    const funnelStages = LEAD_STATUS_OPTIONS.map((opt) => {
      const stageLeads = leads.filter((l) => l.leadStatus === opt.value);
      const stageValue = stageLeads.reduce((acc, l) => acc + (l.value || 0), 0);
      const pct = totalLeads > 0 ? Math.round((stageLeads.length / totalLeads) * 100) : 0;
      return {
        ...opt,
        count: stageLeads.length,
        totalStageValue: stageValue,
        percentage: pct
      };
    });

    // Source list sorted by value
    const sourceStatsList = Object.entries(sourceCounts)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.value - a.value);

    return {
      totalLeads,
      totalPipelineValue,
      conversionRate,
      topSource,
      funnelStages,
      sourceStatsList
    };
  }, [leads]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const matchesStatus = activeStatusFilter === "all" || l.leadStatus === activeStatusFilter;
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        l.title.toLowerCase().includes(term) ||
        (l.contactName && l.contactName.toLowerCase().includes(term)) ||
        (l.email && l.email.toLowerCase().includes(term)) ||
        (l.phone && l.phone.toLowerCase().includes(term)) ||
        (l.sourceName && l.sourceName.toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [leads, activeStatusFilter, searchTerm]);

  async function createLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || isSavingLead) {
      return;
    }

    const sourceNameValue = selectedSource?.name ?? customSourceName;
    const sourceCostValue = selectedSource?.costType ?? customSourceCostType;
    const payload = {
      title: leadTitle,
      ...(contactName ? { contactName } : {}),
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(selectedSource?.id ? { sourceId: selectedSource.id } : {}),
      sourceName: sourceNameValue,
      sourceCostType: sourceCostValue as Lead["sourceCostType"],
      leadStatus,
      value: leadValue ? Number(leadValue) : 0,
      notes: notes || undefined
    };
    const now = new Date().toISOString();
    const localId = `local_${crypto.randomUUID()}`;
    const localLead: Lead = {
      id: localId,
      ...payload,
      acquisitionCost: 0,
      currency: "INR",
      pipelineStatus: "not_started",
      pipelineStage: null,
      enteredPipelineAt: null,
      wonAt: null,
      createdAt: now,
      updatedAt: now
    };

    setLeadError("");
    setIsSavingLead(true);
    try {
      updateLeads((current) => [localLead, ...current]);
      setLeadTitle("");
      setContactName("");
      setEmail("");
      setPhone("");
      setCustomSourceName("");
      setLeadValue("");
      setNotes("");
      setLeadStatus("new");
      setIsAddDialogOpen(false);
      const { completion } = await apiPostLocalFirst<Lead>("/v1/leads", payload, token);
      void completion
        .then((saved) => updateLeads((current) => current.map((lead) => lead.id === localId ? saved : lead)))
        .catch((err) => {
          if (!isPermanentMutationError(err)) return;
          updateLeads((current) => current.filter((lead) => lead.id !== localId));
          setLeadError(err instanceof Error ? err.message : "Could not create lead.");
        });
    } catch (err) {
      updateLeads((current) => current.filter((lead) => lead.id !== localId));
      setLeadError(err instanceof Error ? err.message : "Could not create lead.");
    } finally {
      setIsSavingLead(false);
    }
  }

  async function connectDriveForImport(search = "") {
    setIsLoadingDriveFiles(true);
    setLeadError("");
    try {
      const accessToken = driveAccessToken || await authorizeGoogleDrive();
      setDriveAccessToken(accessToken);
      setDriveFiles(await findGoogleDriveImportFiles(accessToken, search));
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not connect Google Drive.");
    } finally {
      setIsLoadingDriveFiles(false);
    }
  }

  async function importDriveFile(file: GoogleDriveImportFile) {
    if (!token || !driveAccessToken || isImporting) return;
    setIsImporting(true);
    setLeadError("");
    try {
      const imported = importLeadsFromText(await readGoogleDriveImportFile(driveAccessToken, file));
      if (!imported.length) throw new Error("No lead rows found. Use a header row with fields such as Name, Email, Company, Status, or Budget.");
      const created = await Promise.all(imported.map((lead) => apiPost<Lead>("/v1/leads", { ...lead, sourceName: `Google Drive: ${file.name}`, sourceCostType: "free" }, token)));
      setLeads((current) => [...created, ...current]);
      setIsImportDialogOpen(false);
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not import leads.");
    } finally {
      setIsImporting(false);
    }
  }

  async function importCsvFile(file?: File) {
    if (!token || !file || isImporting) return;
    setIsImporting(true);
    setLeadError("");
    try {
      const imported = importLeadsFromText(await file.text());
      if (!imported.length) throw new Error("No lead rows found. Add a header row with fields such as Name, Email, Company, Status, or Budget.");
      const created = await Promise.all(imported.map((lead) => apiPost<Lead>("/v1/leads", { ...lead, sourceName: `CSV: ${file.name}`, sourceCostType: "free" }, token)));
      setLeads((current) => [...created, ...current]);
      setIsImportDialogOpen(false);
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not import the CSV file.");
    } finally {
      setIsImporting(false);
      if (csvInputRef.current) csvInputRef.current.value = "";
    }
  }

  async function pushToPipeline(leadId: string) {
    if (!token) {
      return;
    }

    try {
      const promoted = await apiPost<Lead>(`/v1/leads/${leadId}/pipeline`, {}, token);
      setLeads((current) => current.map((lead) => (lead.id === leadId ? promoted : lead)));
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not push lead to pipeline.");
    }
  }

  function openEditModal(lead: Lead) {
    setEditingLead(lead);
    setEditingTitle(lead.title);
    setEditingContactName(lead.contactName ?? "");
    setEditingEmail(lead.email ?? "");
    setEditingPhone(lead.phone ?? "");
    setEditingLeadStatus(lead.leadStatus);
    setEditingLeadValue(String(lead.value));
    setEditingNotes(lead.notes ?? "");
  }

  async function saveLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !editingLead || isSavingLead) {
      return;
    }

    setLeadError("");
    setIsSavingLead(true);
    const original = editingLead;
    const payload = {
      title: editingTitle,
      contactName: editingContactName || undefined,
      email: editingEmail || undefined,
      phone: editingPhone || undefined,
      leadStatus: editingLeadStatus,
      value: editingLeadValue ? Number(editingLeadValue) : 0,
      notes: editingNotes || undefined
    };

    try {
      updateLeads((current) => current.map((lead) =>
        lead.id === original.id ? { ...lead, ...payload, updatedAt: new Date().toISOString() } : lead
      ));
      setEditingLead(null);
      const { completion } = await apiPatchLocalFirst<Lead>(`/v1/leads/${original.id}`, payload, token);
      void completion
        .then((saved) => updateLeads((current) => current.map((lead) => lead.id === original.id ? saved : lead)))
        .catch((err) => {
          if (!isPermanentMutationError(err)) return;
          updateLeads((current) => current.map((lead) => lead.id === original.id ? original : lead));
          setLeadError(err instanceof Error ? err.message : "Could not update lead.");
        });
    } catch (err) {
      updateLeads((current) => current.map((lead) => lead.id === original.id ? original : lead));
      setLeadError(err instanceof Error ? err.message : "Could not update lead.");
    } finally {
      setIsSavingLead(false);
    }
  }

  async function updateLeadStatus(leadId: string, nextStatus: Lead["leadStatus"]) {
    if (!token) {
      return;
    }

    setLeadError("");
    const original = leads.find((lead) => lead.id === leadId);
    if (!original) return;
    updateLeads((current) => current.map((lead) =>
      lead.id === leadId ? { ...lead, leadStatus: nextStatus, updatedAt: new Date().toISOString() } : lead
    ));

    try {
      const { completion } = await apiPatchLocalFirst<Lead>(
        `/v1/leads/${leadId}`,
        { leadStatus: nextStatus },
        token
      );
      void completion
        .then((saved) => updateLeads((current) => current.map((lead) => lead.id === leadId ? saved : lead)))
        .catch((err) => {
          if (!isPermanentMutationError(err)) return;
          updateLeads((current) => current.map((lead) => lead.id === leadId ? original : lead));
          setLeadError(err instanceof Error ? err.message : "Could not update lead status.");
        });
    } catch (err) {
      updateLeads((current) => current.map((lead) => lead.id === leadId ? original : lead));
      setLeadError(err instanceof Error ? err.message : "Could not update lead status.");
    }
  }

  async function deleteLead(leadId: string) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    if (!token) {
      return;
    }

    setLeadError("");

    try {
      await apiDelete(`/v1/leads/${leadId}`, token);
      setLeads((current) => current.filter((lead) => lead.id !== leadId));
      if (editingLead?.id === leadId) {
        setEditingLead(null);
      }
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : "Could not delete lead.");
    }
  }

  function formatMoney(amount: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Page Header & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="leads-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Find work
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Leads</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Keep context close, know the next move, and turn a promising conversation into paid work.
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={() => { setIsImportDialogOpen(true); if (!driveFiles.length) void connectDriveForImport(); }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition-all shrink-0" type="button">Import from Google Drive</button>
          <button data-tour="leads-create" onClick={() => setIsAddDialogOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95 shrink-0" type="button"><Plus className="h-4 w-4" /> Add New Lead</button>
        </div>
      </div>

      {leadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{leadError}</span>
          <button onClick={() => setLeadError("")} className="text-rose-500 hover:text-rose-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Executive Bento Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" data-tour="leads-metrics">
        {/* Large Pipeline Value spanning 2 columns */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="group rounded-2xl border border-border/60 bg-card p-5 sm:p-6 sm:col-span-2 relative overflow-hidden transition-all duration-300 hover:border-emerald-500/40">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block relative z-10">Pipeline Value</span>
          <div className="mt-2 flex flex-col relative z-10">
            <span className="text-4xl font-extrabold text-foreground tabular-nums tracking-tight">{formatMoney(analytics.totalPipelineValue)}</span>
            <span className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5 text-emerald-500" /> Total estimated potential revenue</span>
          </div>
        </motion.div>

        {/* Regular Metric Cards */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Total Leads</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{analytics.totalLeads}</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            <span className="font-semibold text-emerald-600">{analytics.funnelStages.find((f) => f.value === "closed")?.count || 0} won</span> ·{" "}
            {analytics.funnelStages.find((f) => f.value === "lost")?.count || 0} lost
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Win Rate</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{analytics.conversionRate}%</span>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Lead-to-closed velocity</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="group flex flex-col justify-between rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 sm:p-5 transition-all hover:border-amber-500/40 hover:bg-amber-500/10 relative overflow-hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block relative z-10">Top Channel</span>
          <div className="mt-3 flex items-baseline justify-between relative z-10">
            <span className="text-xl font-extrabold text-amber-600 truncate max-w-[120px]" title={analytics.topSource}>{analytics.topSource}</span>
            <Layers className="h-4 w-4 text-amber-500 shrink-0" />
          </div>
          <span className="text-[11px] text-amber-600/80 font-semibold mt-1 block relative z-10">Highest volume source</span>
        </motion.div>
      </div>

      {/* Visual Charts & Analytics Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Lead Status Funnel Breakdown Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" /> Lead Pipeline Funnel
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Distribution of leads across lifecycle stages</p>
            </div>
            <span className="text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
              {analytics.totalLeads} Total Leads
            </span>
          </div>

          <div className="space-y-4">
            {analytics.funnelStages.map((stage) => (
              <div key={stage.value} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="flex items-center gap-2 text-foreground">
                    <span className={`h-2.5 w-2.5 rounded-full ${stage.bg.replace("bg-", "bg-").replace("/40", "")}`} />
                    <span className="font-semibold">{stage.label}</span>
                  </span>
                  <span className="text-muted-foreground font-mono">
                    {stage.count} leads ({stage.percentage}%) · <span className="text-foreground font-semibold">{formatMoney(stage.totalStageValue)}</span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-muted/60 overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      stage.value === "closed"
                        ? "bg-emerald-500"
                        : stage.value === "lost"
                        ? "bg-rose-500"
                        : stage.value === "proposal_sent"
                        ? "bg-indigo-500"
                        : stage.value === "qualified"
                        ? "bg-purple-500"
                        : stage.value === "contacted"
                        ? "bg-amber-500"
                        : "bg-blue-500"
                    }`}
                    style={{ width: `${Math.max(stage.percentage, stage.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Value by Source Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-border/80 bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <Layers className="h-4 w-4 text-amber-500" /> Revenue by Source
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Estimated pipeline value by acquisition source</p>
              </div>
            </div>

            <div className="space-y-3">
              {analytics.sourceStatsList.length > 0 ? (
                analytics.sourceStatsList.map((src) => {
                  const pct = analytics.totalPipelineValue > 0 ? Math.round((src.value / analytics.totalPipelineValue) * 100) : 0;
                  return (
                    <div key={src.name} className="p-3 rounded-xl border border-border/50 bg-muted/30 hover:bg-muted/60 transition-colors">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-foreground truncate">{src.name}</span>
                        <span className="text-foreground font-mono">{formatMoney(src.value)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{src.count} lead{src.count === 1 ? "" : "s"}</span>
                        <span>{pct}% of pipeline</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground py-8 text-center">No lead sources recorded yet.</p>
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
            <span>Configure custom channels in Pipeline</span>
            <span className="font-semibold text-primary">Live Sync</span>
          </div>
        </div>
      </div>

      {/* Main Content Card: Leads List & Controls */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden" data-tour="leads-directory">
        {/* Table Toolbar: Search & Filter Tabs */}
        <div className="p-5 border-b border-border/60 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search leads by title, contact, email..."
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-muted-foreground font-medium">
              Showing <span className="font-semibold text-foreground">{filteredLeads.length}</span> of {leads.length} leads
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveStatusFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                activeStatusFilter === "all"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              All Stages ({leads.length})
            </button>

            {LEAD_STATUS_OPTIONS.map((statusOpt) => {
              const count = leads.filter((l) => l.leadStatus === statusOpt.value).length;
              const isActive = activeStatusFilter === statusOpt.value;
              return (
                <button
                  key={statusOpt.value}
                  onClick={() => setActiveStatusFilter(statusOpt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                    isActive
                      ? `${statusOpt.bg} ${statusOpt.color} border ${statusOpt.border} font-bold shadow-xs`
                      : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{statusOpt.label}</span>
                  <span className="rounded-full bg-background/80 px-1.5 py-0.2 text-[10px]">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
              <tr>
                <th className="px-5 py-3.5">Lead Opportunity</th>
                <th className="px-5 py-3.5">Contact Info</th>
                <th className="px-5 py-3.5">Source Channel</th>
                <th className="px-5 py-3.5">Est. Value</th>
                <th className="px-5 py-3.5">Status Stage</th>
                <th className="px-5 py-3.5">Pipeline Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredLeads.map((lead) => {
                const statusMeta = LEAD_STATUS_OPTIONS.find((s) => s.value === lead.leadStatus) || LEAD_STATUS_OPTIONS[0];

                return (
                  <tr key={lead.id} className="group hover:bg-muted/30 transition-colors">
                    {/* Title & Notes */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{lead.title}</div>
                      {lead.notes ? (
                        <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{lead.notes}</div>
                      ) : (
                        <div className="text-[11px] text-muted-foreground/60 italic mt-0.5">No notes attached</div>
                      )}
                    </td>

                    {/* Contact Info */}
                    <td className="px-5 py-4">
                      <div className="space-y-0.5">
                        <div className="font-medium text-foreground text-xs flex items-center gap-1.5">
                          <UserCheck className="h-3 w-3 text-muted-foreground" />
                          {lead.contactName || "Unassigned"}
                        </div>
                        {lead.email && (
                          <a href={`mailto:${lead.email}`} className="text-[11px] text-muted-foreground hover:text-primary flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {lead.email}
                          </a>
                        )}
                        {lead.phone && (
                          <a href={`tel:${lead.phone}`} className="text-[11px] text-muted-foreground hover:text-primary flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {lead.phone}
                          </a>
                        )}
                      </div>
                    </td>

                    {/* Source */}
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground">
                        {lead.sourceName || "Custom Direct"}
                        <span className="text-[10px] text-muted-foreground uppercase">({lead.sourceCostType || "free"})</span>
                      </span>
                    </td>

                    {/* Value */}
                    <td className="px-5 py-4 font-mono font-bold text-foreground tabular-nums">
                      {formatMoney(lead.value || 0)}
                    </td>

                    {/* Status Dropdown */}
                    <td className="px-5 py-4">
                      <select
                        aria-label={`Update status for ${lead.title}`}
                        value={lead.leadStatus}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value as Lead["leadStatus"])}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 ${statusMeta.bg} ${statusMeta.color} ${statusMeta.border}`}
                      >
                        {LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Pipeline Stage */}
                    <td className="px-5 py-4">
                      {lead.pipelineStatus === "not_started" ? (
                        <button
                          onClick={() => pushToPipeline(lead.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-lg transition-all"
                          type="button"
                        >
                          Push to pipeline <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground capitalize">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {lead.pipelineStage || "In Pipeline"}
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(lead)}
                          aria-label={`Edit lead ${lead.title}`}
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                          title="Edit Lead Details"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteLead(lead.id)}
                          aria-label={`Delete lead ${lead.title}`}
                          className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete Lead"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16">
                    <div className="mx-auto flex max-w-md flex-col items-center justify-center space-y-4 rounded-3xl border border-border/60 bg-card p-10 text-center relative overflow-hidden">
                      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-primary/5 blur-3xl"></div>
                      <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-500/5 blur-3xl"></div>
                      
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted border border-border/80 shadow-xs relative z-10">
                        <Users className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div className="relative z-10">
                        <p className="text-lg font-bold text-foreground">No leads found</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {searchTerm || activeStatusFilter !== "all"
                            ? "Try adjusting your filters or search terms."
                            : "Click '+ Add New Lead' to create your first lead opportunity."}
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

      {/* CREATE LEAD MODAL DIALOG */}
      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent className="sm:max-w-xl rounded-2xl border-border bg-card p-6 shadow-2xl">
          <DialogHeader><DialogTitle>Import leads</DialogTitle><DialogDescription>Upload a CSV or choose a Google Sheet, Google Doc, or CSV from Drive. Headers are mapped automatically.</DialogDescription></DialogHeader>
          <div className="mt-4 space-y-3">
            <input ref={csvInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void importCsvFile(event.target.files?.[0])} />
            <button type="button" onClick={() => csvInputRef.current?.click()} disabled={isImporting} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{isImporting ? "Importing…" : "Upload a CSV file"}</button>
            <p className="text-center text-xs text-muted-foreground">or choose from Google Drive</p>
            <form onSubmit={(event) => { event.preventDefault(); void connectDriveForImport(driveSearch); }} className="flex gap-2"><input value={driveSearch} onChange={(event) => setDriveSearch(event.target.value)} placeholder="Find a Drive file" className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm" /><button type="submit" className="rounded-xl border border-border px-3 text-sm font-semibold" disabled={isLoadingDriveFiles}>{isLoadingDriveFiles ? "Loading…" : "Search"}</button></form>
            <div className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border">{driveFiles.map((file) => <button key={file.id} type="button" onClick={() => void importDriveFile(file)} disabled={isImporting} className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-muted disabled:opacity-60"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{file.name}</span><span className="text-xs text-muted-foreground">{file.mimeType.includes("spreadsheet") ? "Google Sheet" : file.mimeType.includes("document") ? "Google Doc" : "CSV"}</span></span><span className="text-xs font-semibold text-primary">{isImporting ? "Importing…" : "Import"}</span></button>)}{!isLoadingDriveFiles && !driveFiles.length && <p className="p-5 text-sm text-muted-foreground">No compatible files found.</p>}</div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-2xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Create New Lead Opportunity
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Enter commercial details and contact information to track a new client prospect.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={createLead} className="space-y-4 mt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-foreground mb-1 block">Lead Opportunity Title *</label>
                <input
                  type="text"
                  required
                  value={leadTitle}
                  onChange={(e) => setLeadTitle(e.target.value)}
                  placeholder="e.g. Acme Corp Web Redesign"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Contact Name</label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(sanitizePersonNameInput(e.target.value))}
                  placeholder="e.g. Sarah Jenkins"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Contact Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. sarah@acme.com"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Phone Number</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{7,15}"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  placeholder="e.g. 919876543210"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Estimated Value (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={leadValue}
                  onChange={(e) => setLeadValue(e.target.value)}
                  placeholder="e.g. 150000"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Acquisition Channel / Source</label>
                <select
                  aria-label="Acquisition Channel / Source"
                  value={selectedSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Custom / Direct Channel</option>
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.name} ({src.costType})
                    </option>
                  ))}
                </select>
              </div>

              {!selectedSource && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Custom Source Name *</label>
                    <input
                      type="text"
                      required
                      value={customSourceName}
                      onChange={(e) => setCustomSourceName(e.target.value)}
                      placeholder="e.g. LinkedIn Referral"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Cost Type</label>
                    <select
                      aria-label="Cost Type"
                      value={customSourceCostType}
                      onChange={(e) => setCustomSourceCostType(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="free">Free Channel</option>
                      <option value="paid">Paid Channel</option>
                      <option value="mixed">Mixed</option>
                    </select>
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-foreground mb-1 block">Initial Status Stage</label>
                <select
                  aria-label="Initial Status Stage"
                  value={leadStatus}
                  onChange={(e) => setLeadStatus(e.target.value as Lead["leadStatus"])}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {LEAD_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-foreground mb-1 block">Opportunity Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add specific requirements, budget details, or scope notes..."
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsAddDialogOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
                <button
                  type="submit"
                  disabled={isSavingLead}
                  className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                >
                  {isSavingLead ? "Saving…" : "Create Lead"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* EDIT LEAD MODAL DIALOG */}
      <Dialog open={Boolean(editingLead)} onOpenChange={(open) => !open && setEditingLead(null)}>
        <DialogContent className="sm:max-w-2xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Edit3 className="h-5 w-5 text-primary" /> Edit Lead Opportunity
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update lead title, status, commercial value, or contact info.
            </DialogDescription>
          </DialogHeader>

          {editingLead && (
            <form onSubmit={saveLead} className="space-y-4 mt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground mb-1 block">Lead Opportunity Title *</label>
                  <input
                    type="text"
                    required
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Contact Name</label>
                  <input
                    type="text"
                    value={editingContactName}
                    onChange={(e) => setEditingContactName(sanitizePersonNameInput(e.target.value))}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Contact Email</label>
                  <input
                    type="email"
                    value={editingEmail}
                    onChange={(e) => setEditingEmail(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Phone Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{7,15}"
                    value={editingPhone}
                    onChange={(e) => setEditingPhone(sanitizePhoneInput(e.target.value))}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Estimated Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editingLeadValue}
                    onChange={(e) => setEditingLeadValue(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground mb-1 block">Status Stage</label>
                  <select
                    aria-label="Status Stage"
                    value={editingLeadStatus}
                    onChange={(e) => setEditingLeadStatus(e.target.value as Lead["leadStatus"])}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {LEAD_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground mb-1 block">Opportunity Notes</label>
                  <textarea
                    rows={3}
                    value={editingNotes}
                    onChange={(e) => setEditingNotes(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => editingLead && deleteLead(editingLead.id)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Lead
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingLead(null)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingLead}
                    className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                  >
                    {isSavingLead ? "Saving…" : "Save Changes"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
