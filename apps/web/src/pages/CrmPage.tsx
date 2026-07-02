import type { CrmSummary } from "@centralee/shared";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet } from "../lib/apiClient";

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

function money(value: number) {
  return `INR ${value}`;
}

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const CRM_PAGE_SNAPSHOT_NAME = "crm-page-v1";

export function CrmPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [summary, setSummary] = useState<CrmSummary>(emptySummary);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<CrmSummary>(
      snapshotScope,
      CRM_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "metrics" in input ? { success: true, data: input as CrmSummary } : { success: false }) }
    );
    if (cached) {
      setSummary(cached);
    }

    // 2. Silent background revalidation
    apiGet<CrmSummary>("/v1/crm", token)
      .then((nextSummary) => {
        setSummary(nextSummary);
        saveWorkspaceSnapshot(snapshotScope, CRM_PAGE_SNAPSHOT_NAME, nextSummary);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load CRM."));
  }, [snapshotScope, token]);

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">CRM</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          One relationship view across leads, pipeline, clients, projects, invoices, contracts, payments, and meetings.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Relationships" value={summary.metrics.totalRelationships} />
        <Metric label="Active clients" value={summary.metrics.activeClients} />
        <Metric label="Pipeline value" value={money(summary.metrics.pipelineValue)} />
        <Metric label="Outstanding" value={money(summary.metrics.outstandingValue)} />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Relationship</th>
              <th className="p-3">Source</th>
              <th className="p-3">Status</th>
              <th className="p-3">Projects</th>
              <th className="p-3">Money</th>
            </tr>
          </thead>
          <tbody>
            {summary.relationships.map((relationship) => (
              <tr className="border-b border-line last:border-0" key={relationship.id}>
                <td className="p-3">
                  <div className="font-medium">{relationship.name}</div>
                  <div className="text-neutral-500">{titleCase(relationship.kind)}</div>
                </td>
                <td className="p-3">{relationship.sourceName ?? "Unknown"}</td>
                <td className="p-3">{titleCase(relationship.status)}</td>
                <td className="p-3">{relationship.projectNames.join(", ") || "No projects yet"}</td>
                <td className="p-3">
                  <div>Expected: {money(relationship.expectedValue)}</div>
                  <div className="text-neutral-500">Paid: {money(relationship.paidValue)}</div>
                  <div className="text-neutral-500">Outstanding: {money(relationship.outstandingValue)}</div>
                </td>
              </tr>
            ))}
            {summary.relationships.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={5}>
                  No relationships yet. Add leads, move opportunities through pipeline, or convert won work into clients.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="rounded-md border border-line bg-white p-4">
        <h3 className="text-lg font-semibold">Relationship timeline</h3>
        <div className="mt-4 space-y-3">
          {summary.timeline.map((event) => (
            <div className="border-b border-line pb-3 last:border-0 last:pb-0" key={event.id}>
              <div className="font-medium">{event.title}</div>
              <div className="text-sm text-neutral-500">
                {event.relationshipName ?? "Workspace"} - {event.occurredAt.slice(0, 10)}
                {typeof event.amount === "number" ? ` - ${money(event.amount)}` : ""}
              </div>
            </div>
          ))}
          {summary.timeline.length === 0 ? <p className="text-sm text-neutral-500">Activity will appear as the workspace moves.</p> : null}
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}
