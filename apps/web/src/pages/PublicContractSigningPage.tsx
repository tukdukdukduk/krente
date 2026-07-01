import type { PublicContractSigning } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiGet, apiPost } from "../lib/apiClient";

export function PublicContractSigningPage() {
  const { signingToken = "" } = useParams();
  const [contract, setContract] = useState<PublicContractSigning | null>(null);
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [typedSignature, setTypedSignature] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!signingToken) {
      return;
    }

    apiGet<PublicContractSigning>(`/v1/public/contracts/${signingToken}`)
      .then((nextContract) => {
        setContract(nextContract);
        setSignerName(nextContract.recipientName ?? "");
        setSignerEmail(nextContract.recipientEmail ?? "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this contract."));
  }, [signingToken]);

  async function signContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");

    try {
      await apiPost(`/v1/public/contracts/${signingToken}/sign`, {
        signerName,
        signerEmail,
        typedSignature,
        consentAccepted
      });
      setStatus("Contract signed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign this contract.");
    }
  }

  return (
    <main className="min-h-screen bg-paper px-5 py-8 text-ink">
      <section className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase text-accent">Centralee e-sign</p>
          <h1 className="mt-2 text-3xl font-semibold">{contract?.title ?? "Loading contract..."}</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Sender: {contract?.senderName ?? "Workspace"} - Expires: {contract?.expiresAt.slice(0, 10) ?? ""}
          </p>
        </div>

        {contract ? (
          <div className="rounded-md border border-line bg-white p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-6">{contract.content}</pre>
            <p className="mt-4 text-xs text-neutral-500">Content hash: {contract.contentHash}</p>
          </div>
        ) : null}

        <form className="grid gap-4 rounded-md border border-line bg-white p-4" onSubmit={signContract}>
          <div>
            <h2 className="text-lg font-semibold">Electronic signature</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Your IP address, browser user agent, consent, timestamp, and signature will be stored in the audit trail.
            </p>
          </div>
          <label className="grid gap-2 text-sm">
            <span>Signer name</span>
            <input aria-label="Signer name" className="rounded border border-line px-3 py-2" onChange={(event) => setSignerName(event.target.value)} required value={signerName} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Signer email</span>
            <input aria-label="Signer email" className="rounded border border-line px-3 py-2" onChange={(event) => setSignerEmail(event.target.value)} required type="email" value={signerEmail} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Typed signature</span>
            <input aria-label="Typed signature" className="rounded border border-line px-3 py-2" onChange={(event) => setTypedSignature(event.target.value)} required value={typedSignature} />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input aria-label="I consent to sign this contract electronically" checked={consentAccepted} onChange={(event) => setConsentAccepted(event.target.checked)} required type="checkbox" />
            <span>I consent to sign this contract electronically and intend this typed signature to bind me to the contract.</span>
          </label>
          <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">Sign contract</button>
          {status ? <p className="text-sm font-medium text-accent">{status}</p> : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </form>
      </section>
    </main>
  );
}
