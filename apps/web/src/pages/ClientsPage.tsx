import type { ClientSummary } from "@centralee/shared";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet } from "../lib/apiClient";

const chartColors = ["#165c4a", "#d89122", "#3d6fb6", "#8b5a2b", "#7d6a55", "#222222"];

type ChartDatum = {
  label: string;
  value: number;
};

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

export function ClientsPage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState<ClientSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    apiGet<ClientSummary>("/v1/clients", token)
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load clients."));
  }, [token]);

  const revenueMix = useMemo<ChartDatum[]>(
    () => (summary?.revenueMix ?? []).map((item) => ({ label: item.clientName, value: item.value })),
    [summary]
  );

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Clients</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Track converted clients, their projects, expected revenue, paid amount, outstanding balance, and acquisition cost by source.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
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

      <div className="rounded-md border border-line bg-white p-4">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Revenue mix</h3>
          <p className="mt-1 text-sm text-neutral-500">How much projected revenue is coming from each client.</p>
        </div>
        <PieChart data={revenueMix} emptyLabel="Client revenue mix will appear after leads are converted into clients." />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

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
                <td className="p-4 text-neutral-500" colSpan={5}>
                  No clients yet. Convert won pipeline leads into clients first.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
