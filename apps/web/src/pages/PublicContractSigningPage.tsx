import type { PublicContractSigning } from "@centralee/shared";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import SignatureCanvas from "react-signature-canvas";
import fpPromise from "@fingerprintjs/fingerprintjs";
import { apiGet, apiPost } from "../lib/apiClient";
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Lock,
  Building2,
  AlertCircle,
  Sparkles
} from "lucide-react";
import { Button } from "../components/ui/button";

export function PublicContractSigningPage() {
  const { signingToken = "" } = useParams();
  const [contract, setContract] = useState<PublicContractSigning | null>(null);
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [typedSignature, setTypedSignature] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sigPad = useRef<SignatureCanvas>(null);

  useEffect(() => {
    if (!signingToken) return;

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
    setIsSubmitting(true);

    try {
      const drawnSignatureBase64 = sigPad.current && !sigPad.current.isEmpty() 
        ? sigPad.current.getTrimmedCanvas().toDataURL("image/png")
        : undefined;

      const fpTask = (async () => {
        const fp = await fpPromise.load();
        return await fp.get();
      })();

      const fpResult = await Promise.race([
        fpTask,
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500))
      ]).catch(() => ({ visitorId: "blocked-or-timeout" }));
      const deviceFingerprint = fpResult.visitorId;

      await apiPost(`/v1/public/contracts/${signingToken}/sign`, {
        signerName,
        signerEmail,
        typedSignature,
        drawnSignatureBase64,
        deviceFingerprint,
        consentAccepted
      });
      setStatus("Contract successfully executed and signed!");
      // Re-fetch updated state
      const updated = await apiGet<PublicContractSigning>(`/v1/public/contracts/${signingToken}`);
      setContract(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign this contract.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSigned = contract?.status === "signed" || status.includes("successfully");

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8 text-foreground font-sans">
      <section className="mx-auto max-w-4xl space-y-6">
        {/* Header Banner */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="h-3 w-3" /> E-Signature Verified Document
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {contract?.title ?? "Loading Contract..."}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Issued by <strong className="text-foreground">{contract?.senderName ?? "Workspace"}</strong> · Expires: {contract?.expiresAt ? new Date(contract.expiresAt).toLocaleDateString() : "N/A"}
            </p>
          </div>

          <div className="shrink-0">
            {isSigned ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 border border-emerald-200 px-3.5 py-2 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Legally Signed & Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/40 border border-amber-200 px-3.5 py-2 text-xs font-bold">
                <Clock className="h-4 w-4 text-amber-600" /> Pending E-Signature
              </span>
            )}
          </div>
        </div>

        {/* Legal Paper Viewer */}
        {contract && (
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="border-b border-border/60 bg-muted/40 p-4 flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <FileText className="h-4 w-4 text-primary" /> Contract Document Content
              </span>
              <span className="font-mono text-[11px]">SHA-256 Hash: {contract.contentHash.slice(0, 16)}...</span>
            </div>

            <div className="p-6 sm:p-8 bg-card text-foreground text-sm leading-relaxed font-mono whitespace-pre-wrap">
              {contract.content}

              {/* Freelancer/Sender Signature Block */}
              {contract.senderSignatureCertificate && (
                <div className="mt-12 pt-8 border-t border-border/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Provider Signature
                  </p>
                  <p className="font-signature text-3xl text-foreground">
                    {contract.senderSignatureCertificate.typedSignature}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-2">
                    Signed by {contract.senderSignatureCertificate.signerName} on {new Date(contract.senderSignatureCertificate.signedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* E-Signature Certificate & Form */}
        {isSigned ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" /> Digital E-Signature Certificate
            </h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              This agreement has been executed and locked with cryptographic timestamping.
            </p>
            {contract?.signatureCertificate && (
              <div className="grid gap-2 sm:grid-cols-2 text-xs font-mono pt-2 border-t border-emerald-200/60 text-emerald-900 dark:text-emerald-200">
                <div><strong>Signer Name:</strong> {contract.signatureCertificate.signerName}</div>
                <div><strong>Signer Email:</strong> {contract.signatureCertificate.signerEmail}</div>
                <div><strong>Signed At:</strong> {new Date(contract.signatureCertificate.signedAt).toLocaleString()}</div>
                <div><strong>IP Address:</strong> {contract.signatureCertificate.ipAddress}</div>
              </div>
            )}
          </div>
        ) : (
          <form className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4" onSubmit={signContract}>
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" /> Binding Electronic Signature
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                By typing your legal name and checking consent, your timestamp, IP address, and browser fingerprint will be recorded in the audit certificate.
              </p>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Full Legal Name *</label>
                <input
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="e.g. Sarah Connor"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Signer Email Address *</label>
                <input
                  type="email"
                  required
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  placeholder="e.g. sarah@acme.com"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Typed Digital Signature *</label>
                <input
                  required
                  value={typedSignature}
                  onChange={(e) => setTypedSignature(e.target.value)}
                  placeholder="Type your full legal name as your signature..."
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-2xl font-signature"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-foreground block">Draw Signature (Optional)</label>
                  <button 
                    type="button" 
                    onClick={() => sigPad.current?.clear()} 
                    className="text-[10px] text-muted-foreground hover:text-foreground font-semibold"
                  >
                    Clear
                  </button>
                </div>
                <div className="rounded-xl border border-input bg-background overflow-hidden w-full h-[88px] cursor-crosshair">
                  <SignatureCanvas
                    ref={sigPad}
                    penColor="black"
                    canvasProps={{ className: "w-full h-full" }}
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-muted-foreground pt-1">
              <input
                type="checkbox"
                required
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 rounded border-input text-primary focus:ring-primary/20"
              />
              <span>
                I consent to sign this contract electronically and intend this typed signature to bind me legally to all terms and conditions outlined above.
              </span>
            </label>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={isSubmitting || !consentAccepted}
                isLoading={isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {!isSubmitting && <CheckCircle2 className="h-4 w-4" />}
                Sign Contract Electronically
              </Button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
