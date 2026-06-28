import type { Lead } from "@centralee/shared";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch } from "../lib/apiClient";

const stages = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;

export function PipelinePage() {
  const { token } = useAuth();
  const [pipeline, setPipeline] = useState<Lead[]>([]);
  const [error, setError] = useState("");

  const totals = useMemo(() => {
    const active = pipeline.filter((lead) => lead.pipelineStatus === "active").length;
    const won = pipeline.filter((lead) => lead.pipelineStatus === "won").length;
    const value = pipeline.reduce((sum, lead) => sum + lead.value, 0);
    return { active, won, value };
  }, [pipeline]);

  useEffect(() => {
    if (!token) {
      return;
    }

    apiGet<Lead[]>("/v1/pipeline", token)
      .then(setPipeline)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load pipeline."));
  }, [token]);

  async function updateStage(leadId: string, pipelineStage: Lead["pipelineStage"]) {
    if (!token || !pipelineStage) {
      return;
    }

    const updated = await apiPatch<Lead>(`/v1/pipeline/${leadId}`, { pipelineStage }, token);
    setPipeline((current) => current.map((lead) => (lead.id === leadId ? updated : lead)));
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Pipeline</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Only leads manually pushed from the Leads page appear here.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Active deals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.active}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Won deals</p>
          <p className="mt-3 text-2xl font-semibold">{totals.won}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Pipeline value</p>
          <p className="mt-3 text-2xl font-semibold">INR {totals.value}</p>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Opportunity</th>
              <th className="p-3">Source</th>
              <th className="p-3">Value</th>
              <th className="p-3">Stage</th>
            </tr>
          </thead>
          <tbody>
            {pipeline.map((lead) => (
              <tr className="border-b border-line last:border-0" key={lead.id}>
                <td className="p-3">
                  <div className="font-medium">{lead.title}</div>
                  <div className="text-neutral-500">{lead.contactName ?? lead.email ?? lead.phone}</div>
                </td>
                <td className="p-3">{lead.sourceName} ({lead.sourceCostType})</td>
                <td className="p-3">{lead.currency} {lead.value}</td>
                <td className="p-3">
                  <select
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateStage(lead.id, event.target.value as Lead["pipelineStage"])}
                    value={lead.pipelineStage ?? "new"}
                  >
                    {stages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {pipeline.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={4}>
                  No pipeline opportunities yet. Push a lead from the Leads page first.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
