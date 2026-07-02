import type { AccountingAccount, CreateMoneyEntry, JournalEntry, MoneyEntry, MoneySummary } from "@centralee/shared";
import type { ReactNode } from "react";
import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";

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

function money(value: number) {
  return `INR ${value}`;
}

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const PAYMENTS_PAGE_SNAPSHOT_NAME = "payments-page-v1";

export function PaymentsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [summary, setSummary] = useState<MoneySummary>(emptySummary);
  const [entries, setEntries] = useState<MoneyEntry[]>([]);
  const [accounts, setAccounts] = useState<AccountingAccount[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [error, setError] = useState("");
  const [entryType, setEntryType] = useState<CreateMoneyEntry["type"]>("income");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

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

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");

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
      setEntries((current) => [created, ...current]);
      setAmount("");
      setDescription("");
      setEntryType("income");
      setDate(today());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record money entry.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Payments</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Manage manual payments, expenses, receivables, journal entries, and freelancer accounting without a payment gateway.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Receivables" value={money(summary.receivables)} />
        <Metric label="Overdue" value={money(summary.overdue)} />
        <Metric label="Paid this month" value={money(summary.paidThisMonth)} />
        <Metric label="Cash position" value={money(summary.cashPosition)} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Expenses this month" value={money(summary.expensesThisMonth)} />
        <Metric label="Tax liability" value={money(summary.taxLiability)} />
        <Metric label="Profit this month" value={money(summary.profitThisMonth)} />
      </div>

      <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={createEntry}>
        <div>
          <h3 className="text-lg font-semibold">Record money entry</h3>
          <p className="mt-1 text-sm text-neutral-500">Use this for manual payments, income, expenses, tax, write-offs, and adjustments.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <label className="grid gap-2 text-sm">
            <span>Entry type</span>
            <select aria-label="Entry type" className="rounded border border-line px-3 py-2" onChange={(event) => setEntryType(event.target.value as CreateMoneyEntry["type"])} value={entryType}>
              <option value="income">Income</option>
              <option value="payment">Payment</option>
              <option value="expense">Expense</option>
              <option value="tax">Tax</option>
              <option value="write_off">Write off</option>
              <option value="adjustment">Adjustment</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span>Entry amount</span>
            <input aria-label="Entry amount" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setAmount(event.target.value)} required type="number" value={amount} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Entry date</span>
            <input aria-label="Entry date" className="rounded border border-line px-3 py-2" onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Entry description</span>
            <input aria-label="Entry description" className="rounded border border-line px-3 py-2" onChange={(event) => setDescription(event.target.value)} required value={description} />
          </label>
        </div>
        <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">Record money entry</button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>

      <div className="grid gap-4 lg:grid-cols-3">
        <Report title="Profit and loss" rows={[
          ["Income", summary.profitAndLoss.income],
          ["Expenses", summary.profitAndLoss.expenses],
          ["Net profit", summary.profitAndLoss.netProfit]
        ]} />
        <Report title="Balance sheet" rows={[
          ["Assets", summary.balanceSheet.assets],
          ["Liabilities", summary.balanceSheet.liabilities],
          ["Equity", summary.balanceSheet.equity]
        ]} />
        <Report title="Cash flow" rows={[
          ["Inflows", summary.cashFlow.inflows],
          ["Outflows", summary.cashFlow.outflows],
          ["Net cash flow", summary.cashFlow.netCashFlow]
        ]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <List title="Chart of accounts">
          {accounts.map((account) => (
            <div className="flex justify-between border-b border-line py-2 text-sm last:border-0" key={account.id}>
              <span>{account.name}</span>
              <span className="text-neutral-500">{account.code} - {titleCase(account.type)}</span>
            </div>
          ))}
        </List>

        <List title="Journal entries">
          {journals.map((journal) => (
            <div className="border-b border-line py-2 text-sm last:border-0" key={journal.id}>
              <div className="font-medium">{journal.memo}</div>
              <div className="text-neutral-500">{journal.occurredOn} - {journal.lines.length} lines</div>
            </div>
          ))}
          {journals.length === 0 ? <p className="text-sm text-neutral-500">Journal entries will appear as accounting records are created.</p> : null}
        </List>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Entry</th>
              <th className="p-3">Type</th>
              <th className="p-3">Date</th>
              <th className="p-3">Amount</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr className="border-b border-line last:border-0" key={entry.id}>
                <td className="p-3">{entry.description}</td>
                <td className="p-3">{titleCase(entry.type)}</td>
                <td className="p-3">{entry.occurredOn}</td>
                <td className="p-3">{money(entry.amount)}</td>
              </tr>
            ))}
            {entries.length === 0 ? (
              <tr><td className="p-4 text-neutral-500" colSpan={4}>No money entries yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function Report({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-3 space-y-2">
        {rows.map(([label, value]) => (
          <div className="flex justify-between text-sm" key={label}>
            <span className="text-neutral-500">{label}</span>
            <span className="font-medium">{money(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function List({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}
