import { exploreMoneyPreview, type AccountingAccount, type CreateMoneyEntry, type JournalEntry, type MoneyEntry, type MoneySummary, type Project, type Lead, type Contract } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";
import { useBilling } from "../billing/BillingProvider";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { blockNonNumericKeystrokes } from "../lib/inputValidation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Wallet,
  PieChart,
  Plus,
  Search,
  XCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Scale,
  Receipt,
  FileText,
  Sparkles,
  BookOpen,
  Zap,
  CheckCircle2,
  Filter,
  Layers,
  Calendar,
  FolderKanban,
  ShieldCheck,
  ChevronRight,
  Target,
  ArrowRight
} from "lucide-react";

const PAYMENTS_PAGE_SNAPSHOT_NAME = "payments-page-v3";

const emptySummary: MoneySummary = {
  currency: "INR",
  receivables: 0,
  overdue: 0,
  paidThisMonth: 0,
  expensesThisMonth: 0,
  taxLiability: 0,
  profitThisMonth: 0,
  cashPosition: 0,
  forecastPipelineValue: 0,
  forecastLeadValue: 0,
  accounts: [],
  profitAndLoss: { income: 0, expenses: 0, netProfit: 0 },
  balanceSheet: { assets: 0, liabilities: 0, equity: 0 },
  cashFlow: { inflows: 0, outflows: 0, netCashFlow: 0 }
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function PaymentsPage() {
  const { token, session } = useAuth();
  const { context: billing } = useBilling();
  const clientManagementEnabled = billing?.entitlements.clientManagement === true;
  const signaturesEnabled = billing?.entitlements.digitalSignatures === true;
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;

  const [summary, setSummary] = useState<MoneySummary>(emptySummary);
  const [entries, setEntries] = useState<MoneyEntry[]>([]);
  const [accounts, setAccounts] = useState<AccountingAccount[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [error, setError] = useState("");

  // Auto-pulled ecosystem state
  const [projects, setProjects] = useState<Project[]>([]);
  const [pipeline, setPipeline] = useState<Lead[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);

  // Filter & Modal State
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Entry Form State
  const [entryType, setEntryType] = useState<CreateMoneyEntry["type"]>("income");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{
      summary: MoneySummary;
      entries: MoneyEntry[];
      accounts: AccountingAccount[];
      journals: JournalEntry[];
    }>(snapshotScope, PAYMENTS_PAGE_SNAPSHOT_NAME, {
      safeParse: (input: unknown) =>
        input && typeof input === "object" && "summary" in input
          ? { success: true, data: input as any }
          : { success: false }
    });

    if (cached) {
      setSummary(billing?.status === "exploring" ? exploreMoneyPreview : cached.summary);
      setEntries(cached.entries);
      setAccounts(cached.accounts);
      setJournals(cached.journals);
    }

    // Load auto-pulled ecosystem snapshots
    const cachedProjects = loadWorkspaceSnapshot<Project[]>(snapshotScope, "projects-page-v2", {
      safeParse: (i) => (Array.isArray(i) ? { success: true, data: i } : { success: false })
    });
    if (cachedProjects) setProjects(cachedProjects);

    const cachedPipeline = loadWorkspaceSnapshot<Lead[]>(snapshotScope, "pipeline-page-v2", {
      safeParse: (i) => (Array.isArray(i) ? { success: true, data: i } : { success: false })
    });
    if (clientManagementEnabled && cachedPipeline) setPipeline(cachedPipeline);

    const cachedContracts = loadWorkspaceSnapshot<Contract[]>(snapshotScope, "contracts-page-v1", {
      safeParse: (i) => (Array.isArray(i) ? { success: true, data: i } : { success: false })
    });
    if (signaturesEnabled && cachedContracts) setContracts(cachedContracts);

    // 2. Silent background revalidation
    Promise.all([
      apiGet<MoneySummary>("/v1/money", token),
      apiGet<MoneyEntry[]>("/v1/money/entries", token),
      apiGet<AccountingAccount[]>("/v1/money/accounts", token),
      apiGet<JournalEntry[]>("/v1/money/journal-entries", token),
      apiGet<Project[]>("/v1/projects", token).catch(() => []),
      clientManagementEnabled ? apiGet<Lead[]>("/v1/pipeline", token).catch(() => []) : Promise.resolve([]),
      signaturesEnabled ? apiGet<Contract[]>("/v1/contracts", token).catch(() => []) : Promise.resolve([])
    ])
      .then(([nextSummary, nextEntries, nextAccounts, nextJournals, fetchedProjects, fetchedPipeline, fetchedContracts]) => {
        const visibleSummary = billing?.status === "exploring" ? exploreMoneyPreview : nextSummary;
        setSummary(visibleSummary);
        setEntries(nextEntries);
        setAccounts(nextAccounts);
        setJournals(nextJournals);
        if (Array.isArray(fetchedProjects)) setProjects(fetchedProjects);
        if (Array.isArray(fetchedPipeline)) setPipeline(fetchedPipeline);
        if (Array.isArray(fetchedContracts)) setContracts(fetchedContracts);

        saveWorkspaceSnapshot(snapshotScope, PAYMENTS_PAGE_SNAPSHOT_NAME, {
          summary: visibleSummary,
          entries: nextEntries,
          accounts: nextAccounts,
          journals: nextJournals
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load payments."));
  }, [billing?.status, clientManagementEnabled, signaturesEnabled, snapshotScope, token]);

  // Ecosystem Calculations
  const totalActiveProjectWorth = useMemo(() => {
    return projects.reduce((acc, p) => acc + (p.worth || 0), 0);
  }, [projects]);

  const totalContractedWorth = useMemo(() => {
    return contracts.reduce((acc, c) => acc + (c.linkedSnapshot?.invoiceTotal || 0), 0);
  }, [contracts]);

  const totalPipelineWorth = useMemo(() => {
    return pipeline.reduce((acc, p) => acc + (p.value || 0), 0);
  }, [pipeline]);

  const totalPipelineAcquisitionCost = useMemo(() => {
    return pipeline.reduce((acc, p) => acc + (p.acquisitionCost || 0), 0);
  }, [pipeline]);

  const netPipelineYield = useMemo(() => {
    return (summary.forecastPipelineValue || totalPipelineWorth) - totalPipelineAcquisitionCost;
  }, [summary.forecastPipelineValue, totalPipelineWorth, totalPipelineAcquisitionCost]);

  // Filtered Entries List
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch = !term || entry.description.toLowerCase().includes(term) || entry.type.toLowerCase().includes(term);
      if (!matchesSearch) return false;

      if (activeTab === "income") return entry.type === "income" || entry.type === "payment";
      if (activeTab === "expense") return entry.type === "expense";
      if (activeTab === "tax") return entry.type === "tax";
      return true;
    });
  }, [entries, searchTerm, activeTab]);

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !amount || !description) return;

    setError("");
    setIsSubmitting(true);

    try {
      const created = await apiPost<MoneyEntry>(
        "/v1/money/entries",
        {
          type: entryType,
          amount: Number(amount),
          currency: "INR",
          occurredOn: date,
          description
        },
        token
      );
      const nextEntries = [created, ...entries];
      setEntries(nextEntries);
      setAmount("");
      setDescription("");
      setEntryType("income");
      setDate(today());
      setIsEntryModalOpen(false);

      saveWorkspaceSnapshot(snapshotScope, PAYMENTS_PAGE_SNAPSHOT_NAME, {
        summary,
        entries: nextEntries,
        accounts,
        journals
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record money entry.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function getEntryBadge(type: string) {
    switch (type) {
      case "income":
      case "payment":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40";
      case "expense":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40";
      case "tax":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800";
    }
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Quick Action Launcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="payments-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Get paid
            </span>
            {billing?.status === "exploring" && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">Example data</span>}
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Money</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            See what came in, what is still due, and what the next few weeks are likely to bring.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="payments-create"
            onClick={() => setIsEntryModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <Plus className="h-4 w-4" />
            Record Money Entry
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

      {/* 6 Executive Financial Metric Cards (Including Ecosystem Auto-Pulled Data) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Receivables</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-foreground">{formatINR(summary.receivables)}</span>
            <Receipt className="h-4 w-4 text-blue-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            {summary.overdue > 0 ? `Overdue: ${formatINR(summary.overdue)}` : "Invoice receivables"}
          </span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Paid This Month</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-emerald-600">{formatINR(summary.paidThisMonth)}</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Collected revenue</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Expenses</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-foreground">{formatINR(summary.expensesThisMonth)}</span>
            <ArrowUpRight className="h-4 w-4 text-rose-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Monthly operating costs</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Cash Position</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-foreground">{formatINR(summary.cashPosition)}</span>
            <Wallet className="h-4 w-4 text-purple-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Available treasury</span>
        </div>

        {/* AUTO-PULLED ECOSYSTEM METRIC CARDS */}
        {clientManagementEnabled ? <div className="group rounded-2xl border border-blue-200/80 bg-blue-50/30 dark:bg-blue-950/20 p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 block">Pipeline Forecast</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-blue-700">{formatINR(summary.forecastPipelineValue || totalPipelineWorth)}</span>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <span className="text-[11px] text-blue-600/80 font-semibold mt-1 block">{pipeline.length} deals in pipeline</span>
        </div> : null}

        <div className="group rounded-2xl border border-purple-200/80 bg-purple-50/30 dark:bg-purple-950/20 p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 block">Active Project Worth</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-purple-700">{formatINR(totalActiveProjectWorth)}</span>
            <FolderKanban className="h-4 w-4 text-purple-600" />
          </div>
          <span className="text-[11px] text-purple-600/80 font-semibold mt-1 block">{projects.length} delivery projects</span>
        </div>
      </div>

      {/* ECOSYSTEM FINANCIAL INTELLIGENCE PANEL */}
      <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4" data-tour="payments-radar">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Cash-flow outlook</h3>
          </div>
          <span className="text-xs text-muted-foreground font-semibold">Auto-synced across modules</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {/* Pipeline Deal Pipeline Box */}
          {clientManagementEnabled ? <Link
            to="/pipeline"
            className="group rounded-xl border border-blue-200/80 bg-blue-50/20 p-4 space-y-2 hover:bg-blue-50/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-blue-600" /> Pipeline Forecast & CAC
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-blue-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="flex items-baseline justify-between">
              <div className="text-lg font-extrabold text-blue-700">{formatINR(summary.forecastPipelineValue || totalPipelineWorth)}</div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Net: {formatINR(netPipelineYield)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>{pipeline.length} active deals</span>
              <span className="text-rose-600 font-medium">CAC Exp: - {formatINR(totalPipelineAcquisitionCost)}</span>
            </p>
          </Link> : null}

          {/* Active Projects Box */}
          {signaturesEnabled ? <Link
            to="/projects"
            className="group rounded-xl border border-purple-200/80 bg-purple-50/20 p-4 space-y-2 hover:bg-purple-50/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                <FolderKanban className="h-3.5 w-3.5 text-purple-600" /> Active Delivery Budgets
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-purple-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="text-lg font-extrabold text-purple-700">{formatINR(totalActiveProjectWorth)}</div>
            <p className="text-[11px] text-muted-foreground">
              {projects.length} active projects in delivery pipeline
            </p>
          </Link> : null}

          {/* Signed Contracts Box */}
          <Link
            to="/contracts"
            className="group rounded-xl border border-amber-200/80 bg-amber-50/20 p-4 space-y-2 hover:bg-amber-50/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" /> Contract Commitments
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="text-lg font-extrabold text-amber-700">{formatINR(totalContractedWorth)}</div>
            <p className="text-[11px] text-muted-foreground">
              {contracts.length} executed & pending legal contracts
            </p>
          </Link>
        </div>
      </div>

      {/* Financial Statements Grid (P&L, Balance Sheet, Cash Flow) */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Profit & Loss Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> Profit & Loss Statement
            </h3>
            <span className="text-[10px] uppercase font-mono text-muted-foreground font-semibold">P&L</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Total Operating Income</span>
              <span className="font-bold text-emerald-600">{formatINR(summary.profitAndLoss.income)}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Total Operating Expenses</span>
              <span className="font-bold text-rose-600">{formatINR(summary.profitAndLoss.expenses)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 pt-2 font-extrabold text-sm">
              <span>Net Operating Profit</span>
              <span className={summary.profitAndLoss.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}>
                {formatINR(summary.profitAndLoss.netProfit)}
              </span>
            </div>
          </div>
        </div>

        {/* Balance Sheet Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Scale className="h-4 w-4 text-blue-600" /> Balance Sheet
            </h3>
            <span className="text-[10px] uppercase font-mono text-muted-foreground font-semibold">BS</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Total Current Assets</span>
              <span className="font-bold text-foreground">{formatINR(summary.balanceSheet.assets)}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Total Liabilities</span>
              <span className="font-bold text-foreground">{formatINR(summary.balanceSheet.liabilities)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 pt-2 font-extrabold text-sm">
              <span>Owner's Equity</span>
              <span className="text-blue-600">{formatINR(summary.balanceSheet.equity)}</span>
            </div>
          </div>
        </div>

        {/* Cash Flow Statement Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <PieChart className="h-4 w-4 text-purple-600" /> Cash Flow Statement
            </h3>
            <span className="text-[10px] uppercase font-mono text-muted-foreground font-semibold">CF</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Gross Cash Inflows</span>
              <span className="font-bold text-emerald-600">{formatINR(summary.cashFlow.inflows)}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border/40">
              <span className="text-muted-foreground">Gross Cash Outflows</span>
              <span className="font-bold text-rose-600">{formatINR(summary.cashFlow.outflows)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 pt-2 font-extrabold text-sm">
              <span>Net Cash Movement</span>
              <span className={summary.cashFlow.netCashFlow >= 0 ? "text-purple-600" : "text-rose-600"}>
                {formatINR(summary.cashFlow.netCashFlow)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Transaction Ledger Table & General Ledger Side Panel */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Transaction Ledger Table (Span 2) */}
        <div className="lg:col-span-2 space-y-4" data-tour="payments-ledger">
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
                    placeholder="Search transaction entries by description..."
                    className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      <XCircle className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-muted-foreground font-medium">
                  Showing <span className="font-semibold text-foreground">{filteredEntries.length}</span> of {entries.length} entries
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: "all", label: `All Entries (${entries.length})` },
                  { id: "income", label: "Income & Payments" },
                  { id: "expense", label: "Expenses" },
                  { id: "tax", label: "Tax & Adjustments" }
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
                    <th className="px-5 py-3.5">Entry Description</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredEntries.map((entry) => (
                    <tr key={entry.id} className="group hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-4 font-semibold text-foreground">{entry.description}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${getEntryBadge(entry.type)}`}>
                          {titleCase(entry.type)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-muted-foreground font-mono">{entry.occurredOn}</td>
                      <td className={`px-5 py-4 text-right font-extrabold ${entry.type === "expense" ? "text-rose-600" : "text-emerald-600"}`}>
                        {entry.type === "expense" ? `- ${formatINR(entry.amount)}` : `+ ${formatINR(entry.amount)}`}
                      </td>
                    </tr>
                  ))}

                  {filteredEntries.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Receipt className="h-8 w-8 text-muted-foreground/50" />
                          <p className="text-sm font-semibold">No money entries recorded yet</p>
                          <p className="text-xs max-w-xs text-muted-foreground">
                            Click 'Record Money Entry' to record income, expenses, or payments.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* General Ledger Side Panel (Chart of Accounts & Journals) */}
        <div className="space-y-6">
          {/* Chart of Accounts */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> Chart of Accounts
              </h3>
              <span className="text-[11px] text-muted-foreground font-semibold">{accounts.length} accounts</span>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {accounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20 text-xs">
                  <span className="font-bold text-foreground">{account.name}</span>
                  <span className="text-muted-foreground font-mono text-[11px]">
                    {account.code} · {titleCase(account.type)}
                  </span>
                </div>
              ))}

              {accounts.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Default ledger accounts will load automatically.
                </div>
              )}
            </div>
          </div>

          {/* Double-Entry Journal Records */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" /> Double-Entry Journals
              </h3>
              <span className="text-[11px] text-muted-foreground font-semibold">{journals.length} records</span>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {journals.map((journal) => (
                <div key={journal.id} className="p-3 rounded-xl border border-border/60 bg-muted/20 text-xs space-y-1">
                  <div className="font-bold text-foreground">{journal.memo}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>{journal.occurredOn}</span>
                    <span className="font-mono">{journal.lines.length} accounting lines</span>
                  </div>
                </div>
              ))}

              {journals.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Journal entries generate automatically from financial events.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RECORD MONEY ENTRY MODAL DIALOG */}
      <Dialog open={isEntryModalOpen} onOpenChange={setIsEntryModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Record Money Entry
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Record manual income, client payments, vendor expenses, taxes, write-offs, or accounting adjustments.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4 mt-3" onSubmit={createEntry}>
            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Entry Type *</label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as CreateMoneyEntry["type"])}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="income">Income (Revenue)</option>
                <option value="payment">Payment Collected</option>
                <option value="expense">Expense (Operating Cost)</option>
                <option value="tax">Tax Payment / Liability</option>
                <option value="write_off">Write Off</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 flex items-center justify-between">
                  <span>Amount (₹) *</span>
                  {amount && !isNaN(parseFloat(amount)) && parseFloat(amount) > 0 ? (
                    <span className="text-[11px] font-mono font-bold text-emerald-600">
                      ₹{parseFloat(amount).toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </label>
                <input
                  type="number"
                  min="0"
                  onKeyDown={blockNonNumericKeystrokes}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Entry Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Entry Description *</label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Web Development retainer payment for June"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsEntryModalOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <Button
                type="submit"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                {!isSubmitting && <Plus className="h-4 w-4" />}
                Record Entry
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
