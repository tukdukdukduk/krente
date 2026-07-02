import type { AccountingAccount, CreateMoneyEntry, JournalEntry, MoneyEntry, MoneySummary } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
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
  Calendar
} from "lucide-react";

const PAYMENTS_PAGE_SNAPSHOT_NAME = "payments-page-v2";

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
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [summary, setSummary] = useState<MoneySummary>(emptySummary);
  const [entries, setEntries] = useState<MoneyEntry[]>([]);
  const [accounts, setAccounts] = useState<AccountingAccount[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [error, setError] = useState("");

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
          ? {
              success: true,
              data: input as {
                summary: MoneySummary;
                entries: MoneyEntry[];
                accounts: AccountingAccount[];
                journals: JournalEntry[];
              }
            }
          : { success: false }
    });

    if (cached) {
      setSummary(cached.summary);
      setEntries(cached.entries);
      setAccounts(cached.accounts);
      setJournals(cached.journals);
    }

    // 2. Silent background revalidation
    Promise.all([
      apiGet<MoneySummary>("/v1/money", token),
      apiGet<MoneyEntry[]>("/v1/money/entries", token),
      apiGet<AccountingAccount[]>("/v1/money/accounts", token),
      apiGet<JournalEntry[]>("/v1/money/journal-entries", token)
    ])
      .then(([nextSummary, nextEntries, nextAccounts, nextJournals]) => {
        setSummary(nextSummary);
        setEntries(nextEntries);
        setAccounts(nextAccounts);
        setJournals(nextJournals);
        saveWorkspaceSnapshot(snapshotScope, PAYMENTS_PAGE_SNAPSHOT_NAME, {
          summary: nextSummary,
          entries: nextEntries,
          accounts: nextAccounts,
          journals: nextJournals
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load payments."));
  }, [snapshotScope, token]);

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Financial Accounting & Control
            </span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">Payments & Treasury</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Track receivables, operating expenses, tax liability, financial statements (P&L, Balance Sheet), and manual money entries.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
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

      {/* 4 Primary Financial Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Receivables</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 group-hover:scale-110 transition-transform">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{formatINR(summary.receivables)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {summary.overdue > 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                ⚠️ Overdue: {formatINR(summary.overdue)}
              </span>
            ) : (
              "All receivables on schedule"
            )}
          </p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Paid This Month</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-emerald-600">{formatINR(summary.paidThisMonth)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Collected client revenue</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Expenses This Month</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 group-hover:scale-110 transition-transform">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{formatINR(summary.expensesThisMonth)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Operating & vendor expenses</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cash Position</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 group-hover:scale-110 transition-transform">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tracking-tight text-foreground">{formatINR(summary.cashPosition)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Available liquid treasury</p>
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
        <div className="lg:col-span-2 space-y-4">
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
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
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
                <label className="text-xs font-semibold text-foreground mb-1 block">Amount (₹) *</label>
                <input
                  type="number"
                  min="0"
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
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {isSubmitting ? "Saving..." : "Record Entry"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
