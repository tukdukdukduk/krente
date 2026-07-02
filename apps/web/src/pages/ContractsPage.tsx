import type { Contract, ContractSendResponse, CreateContract } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";

const templateLabels: Record<CreateContract["templateId"], string> = {
  general_service: "General service agreement",
  statement_of_work: "Statement of work",
  retainer: "Retainer agreement",
  nda: "NDA"
};

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function absoluteSigningUrl(path: string) {
  if (typeof window === "undefined") {
    return path;
  }

  return new URL(path, window.location.origin).toString();
}

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const CONTRACTS_PAGE_SNAPSHOT_NAME = "contracts-page-v1";

export function ContractsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [signingPaths, setSigningPaths] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [templateId, setTemplateId] = useState<CreateContract["templateId"]>("general_service");
  const [linkedMode, setLinkedMode] = useState<CreateContract["linkedMode"]>("standalone");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<Contract[]>(
      snapshotScope,
      CONTRACTS_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (Array.isArray(input) ? { success: true, data: input as Contract[] } : { success: false }) }
    );
    if (cached) {
      setContracts(cached);
    }

    // 2. Silent background revalidation
    apiGet<Contract[]>("/v1/contracts", token)
      .then((nextContracts) => {
        setContracts(nextContracts);
        saveWorkspaceSnapshot(snapshotScope, CONTRACTS_PAGE_SNAPSHOT_NAME, nextContracts);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load contracts."));
  }, [snapshotScope, token]);

  const totals = useMemo(
    () => ({
      draft: contracts.filter((contract) => contract.status === "draft" || contract.status === "ready_to_send").length,
      sent: contracts.filter((contract) => contract.status === "sent" || contract.status === "viewed").length,
      signed: contracts.filter((contract) => contract.status === "signed").length,
      voided: contracts.filter((contract) => contract.status === "voided").length
    }),
    [contracts]
  );

  async function createContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");

    try {
      const created = await apiPost<Contract>(
        "/v1/contracts",
        {
          title,
          templateId,
          linkedMode,
          content,
          recipientName: recipientName || undefined,
          recipientEmail: recipientEmail || undefined
        },
        token
      );
      setContracts((current) => [created, ...current]);
      setTitle("");
      setRecipientName("");
      setRecipientEmail("");
      setContent("");
      setLinkedMode("standalone");
      setTemplateId("general_service");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create contract.");
    }
  }

  async function sendContract(contract: Contract) {
    if (!token) {
      return;
    }

    setError("");

    try {
      const sent = await apiPost<ContractSendResponse>(`/v1/contracts/${contract.id}/send`, {}, token);
      setContracts((current) => current.map((item) => (item.id === contract.id ? sent.contract : item)));
      setSigningPaths((current) => ({ ...current, [contract.id]: sent.signingPath }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send contract.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Contracts</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Create contracts from templates, send secure signer links, and keep an electronic-signature audit trail.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Draft" value={totals.draft} />
        <Metric label="Sent or viewed" value={totals.sent} />
        <Metric label="Signed" value={totals.signed} />
        <Metric label="Voided" value={totals.voided} />
      </div>

      <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={createContract}>
        <div>
          <h3 className="text-lg font-semibold">New contract</h3>
          <p className="mt-1 text-sm text-neutral-500">Choose a template and keep pulled details editable before sending.</p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Template</span>
            <select aria-label="Template" className="rounded border border-line px-3 py-2" onChange={(event) => setTemplateId(event.target.value as CreateContract["templateId"])} value={templateId}>
              {Object.entries(templateLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span>Creation mode</span>
            <select aria-label="Creation mode" className="rounded border border-line px-3 py-2" onChange={(event) => setLinkedMode(event.target.value as CreateContract["linkedMode"])} value={linkedMode}>
              <option value="standalone">Standalone</option>
              <option value="project">From project</option>
              <option value="invoice">From invoice</option>
              <option value="project_and_invoice">From both</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span>Contract title</span>
            <input aria-label="Contract title" className="rounded border border-line px-3 py-2" onChange={(event) => setTitle(event.target.value)} required value={title} />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span>Recipient name</span>
            <input aria-label="Recipient name" className="rounded border border-line px-3 py-2" onChange={(event) => setRecipientName(event.target.value)} value={recipientName} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Recipient email</span>
            <input aria-label="Recipient email" className="rounded border border-line px-3 py-2" onChange={(event) => setRecipientEmail(event.target.value)} type="email" value={recipientEmail} />
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Contract content</span>
          <textarea aria-label="Contract content" className="min-h-36 rounded border border-line px-3 py-2" onChange={(event) => setContent(event.target.value)} required value={content} />
        </label>

        <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">Create contract</button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Template</th>
              <th className="p-3">Recipient</th>
              <th className="p-3">Status</th>
              <th className="p-3">Audit</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((contract) => (
              <tr className="border-b border-line last:border-0" key={contract.id}>
                <td className="p-3 font-medium">{contract.title}</td>
                <td className="p-3">{templateLabels[contract.templateId]}</td>
                <td className="p-3">
                  <div>{contract.recipientName ?? "No recipient"}</div>
                  <div className="text-neutral-500">{contract.recipientEmail ?? "No email"}</div>
                </td>
                <td className="p-3">{titleCase(contract.status)}</td>
                <td className="p-3">
                  {contract.signatureCertificate ? (
                    <div>
                      <div>Signed by {contract.signatureCertificate.signerName}</div>
                      <div className="text-neutral-500">IP {contract.signatureCertificate.ipAddress}</div>
                    </div>
                  ) : (
                    `${contract.auditTrail.length} event${contract.auditTrail.length === 1 ? "" : "s"}`
                  )}
                </td>
                <td className="p-3">
                  <button className="rounded border border-line px-3 py-2" disabled={contract.status === "signed"} onClick={() => sendContract(contract)} type="button">
                    Send {contract.title}
                  </button>
                  {signingPaths[contract.id] ? (
                    <div className="mt-2 grid gap-1 text-xs">
                      <a className="font-medium text-accent underline" href={signingPaths[contract.id]}>
                        Open signer link
                      </a>
                      <code className="break-all text-neutral-500">{absoluteSigningUrl(signingPaths[contract.id])}</code>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
            {contracts.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={6}>No contracts yet. Create one from a template first.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-line bg-white p-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}
