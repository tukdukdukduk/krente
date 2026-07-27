import type { PublicContractSigning } from "@centralee/shared";
import fpPromise from "@fingerprintjs/fingerprintjs";
import { FormEvent, useEffect, useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import { useParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/ui/button";
import { apiGet, apiPost } from "../lib/apiClient";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Fingerprint,
  Lock,
  ShieldCheck
} from "lucide-react";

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
      setStatus("Contract successfully signed.");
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
    <main className="min-h-[100dvh] bg-[#031713] font-sans text-[#10231D]">
      <a
        href="#contract-document"
        className="sr-only z-50 rounded-lg bg-[#D8F06F] px-4 py-2 font-semibold text-[#031713] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to contract
      </a>

      <header className="border-b border-white/10 bg-[#0B3429] text-[#FFFEF8]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#15513F]">
              <BrandMark className="h-6 w-6 text-[#FFFEF8]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Centralee</p>
              <p className="truncate text-xs text-[#A8D9BF]">Secure contract signing</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#D7E8DE]">
            <ShieldCheck className="h-4 w-4 text-[#D8F06F]" aria-hidden="true" />
            <span className="hidden sm:inline">Verified signing link</span>
            <span className="sm:hidden">Verified</span>
          </div>
        </div>
      </header>

      <div className="bg-[#F4F2EA] px-3 py-6 sm:px-6 sm:py-10">
        {!contract ? (
          <section className="mx-auto max-w-3xl rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-6 sm:p-8" aria-live="polite">
            {error ? (
              <>
                <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#10231D]">This contract could not be opened</h1>
                <p className="mt-3 max-w-[65ch] text-sm leading-6 text-[#617069]">{error}</p>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="text-base font-semibold text-[#10231D]">Opening contract</h1>
                  <p className="mt-1 text-sm text-[#617069]">Loading the agreement and its current signing status.</p>
                </div>
              </div>
            )}
          </section>
        ) : (
          <article id="contract-document" className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]">
            <header className="border-b border-[#D7D6CE] p-5 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold text-[#617069]">Electronic agreement</p>
                  <h1 className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#10231D] sm:text-4xl">
                    {contract.title}
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-[#617069]">
                    Issued by <strong className="font-semibold text-[#10231D]">{contract.senderName || "the service provider"}</strong>
                    <span className="block sm:inline"> Expires {contract.expiresAt ? new Date(contract.expiresAt).toLocaleDateString() : "when withdrawn"}</span>
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${
                    isSigned
                      ? "border-[#A8D9BF] bg-[#E6F3EA] text-[#0B3429]"
                      : "border-[#E4D6A8] bg-[#FFF7D8] text-[#694F10]"
                  }`}
                >
                  {isSigned ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Clock className="h-4 w-4" aria-hidden="true" />}
                  {isSigned ? "Signed and verified" : "Signature required"}
                </span>
              </div>
            </header>

            <section aria-labelledby="contract-content-title">
              <div className="flex flex-col gap-2 border-b border-[#D7D6CE] bg-[#F4F2EA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <h2 id="contract-content-title" className="flex items-center gap-2 text-sm font-semibold text-[#10231D]">
                  <FileText className="h-4 w-4 text-[#0B3429]" aria-hidden="true" /> Agreement terms
                </h2>
                <span className="break-all font-mono text-[11px] tabular-nums text-[#617069]">
                  SHA-256 {contract.contentHash.slice(0, 16)}...
                </span>
              </div>
              <div className="whitespace-pre-wrap px-5 py-7 text-sm leading-7 text-[#31443C] sm:px-8 sm:py-9">
                {contract.content}
              </div>

              {contract.senderSignatureCertificate ? (
                <div className="mx-5 mb-7 border-t border-[#D7D6CE] pt-6 sm:mx-8 sm:mb-9">
                  <p className="text-xs font-semibold text-[#617069]">Provider signature</p>
                  <p className="mt-2 font-signature text-3xl text-[#0B3429]">
                    {contract.senderSignatureCertificate.typedSignature}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-[#617069]">
                    Signed by {contract.senderSignatureCertificate.signerName} on {new Date(contract.senderSignatureCertificate.signedAt).toLocaleString()}
                  </p>
                </div>
              ) : null}
            </section>

            <section className="border-t border-[#D7D6CE] p-5 sm:p-8" aria-labelledby="contract-signature-title">
              {isSigned ? (
                <div className="rounded-xl border border-[#A8D9BF] bg-[#E6F3EA] p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B3429] text-[#D8F06F]">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="contract-signature-title" className="text-lg font-semibold text-[#0B3429]">Digital signature certificate</h2>
                      <p className="mt-1 text-sm text-[#315346]">The agreement is executed and locked to its audit record.</p>
                    </div>
                  </div>
                  {contract.signatureCertificate ? (
                    <dl className="mt-5 grid gap-4 border-t border-[#A8D9BF] pt-5 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#617069]">Signer</dt>
                        <dd className="mt-1 font-semibold text-[#10231D]">{contract.signatureCertificate.signerName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#617069]">Signer email</dt>
                        <dd className="mt-1 break-all font-semibold text-[#10231D]">{contract.signatureCertificate.signerEmail}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#617069]">Signed at</dt>
                        <dd className="mt-1 font-mono text-xs tabular-nums text-[#10231D]">{new Date(contract.signatureCertificate.signedAt).toLocaleString()}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#617069]">IP address</dt>
                        <dd className="mt-1 font-mono text-xs text-[#10231D]">{contract.signatureCertificate.ipAddress}</dd>
                      </div>
                    </dl>
                  ) : null}
                </div>
              ) : (
                <form className="rounded-xl bg-[#F4F2EA] p-5 sm:p-6" onSubmit={signContract}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B3429] text-[#D8F06F]">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="contract-signature-title" className="text-lg font-semibold text-[#10231D]">Sign this agreement</h2>
                      <p className="mt-1 max-w-[70ch] text-sm leading-6 text-[#617069]">
                        Your signature, timestamp, IP address, and browser fingerprint will be recorded in the audit certificate.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5" aria-live="polite">
                    {error ? (
                      <div className="flex items-start gap-2 rounded-lg border border-[#E6B8B8] bg-[#FCEEEE] p-3 text-sm text-[#8B2B2B]" role="alert">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                    ) : null}
                    {status ? <p className="rounded-lg border border-[#A8D9BF] bg-[#E6F3EA] p-3 text-sm font-medium text-[#0B3429]">{status}</p> : null}
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contract-signer-name" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Full legal name</label>
                      <input
                        id="contract-signer-name"
                        required
                        value={signerName}
                        onChange={(event) => setSignerName(sanitizePersonNameInput(event.target.value))}
                        placeholder="Enter your full legal name"
                        className="min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      />
                    </div>
                    <div>
                      <label htmlFor="contract-signer-email" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Signer email address</label>
                      <input
                        id="contract-signer-email"
                        type="email"
                        required
                        value={signerEmail}
                        onChange={(event) => setSignerEmail(event.target.value)}
                        placeholder="Enter your email address"
                        className="min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contract-typed-signature" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Typed digital signature</label>
                      <input
                        id="contract-typed-signature"
                        required
                        value={typedSignature}
                        onChange={(event) => setTypedSignature(sanitizePersonNameInput(event.target.value))}
                        placeholder="Type your full legal name"
                        className="min-h-[5.5rem] w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 font-signature text-2xl text-[#0B3429] placeholder:font-sans placeholder:text-sm placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex min-h-6 items-center justify-between gap-2">
                        <span id="draw-signature-label" className="text-xs font-semibold text-[#10231D]">Draw signature (optional)</span>
                        <button
                          type="button"
                          onClick={() => sigPad.current?.clear()}
                          className="min-h-9 rounded-md px-2 text-xs font-semibold text-[#617069] transition-colors hover:bg-[#E6E4DC] hover:text-[#10231D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F]"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="h-[5.5rem] w-full overflow-hidden rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] focus-within:ring-2 focus-within:ring-[#D8F06F]" aria-labelledby="draw-signature-label">
                        <SignatureCanvas
                          ref={sigPad}
                          penColor="#10231D"
                          canvasProps={{ className: "h-full w-full cursor-crosshair" }}
                        />
                      </div>
                    </div>
                  </div>

                  <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] p-3 text-sm leading-6 text-[#42534C]">
                    <input
                      type="checkbox"
                      required
                      checked={consentAccepted}
                      onChange={(event) => setConsentAccepted(event.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-[#617069] text-[#0B3429] focus:ring-2 focus:ring-[#D8F06F] focus:ring-offset-2"
                    />
                    <span>I consent to sign this contract electronically and intend this signature to bind me to the terms above.</span>
                  </label>

                  <div className="mt-5 border-t border-[#D7D6CE] pt-5">
                    <Button
                      type="submit"
                      disabled={isSubmitting || !consentAccepted}
                      isLoading={isSubmitting}
                      className="min-h-11 w-full rounded-lg bg-[#D8F06F] px-5 text-sm font-semibold text-[#031713] shadow-none hover:-translate-y-px hover:bg-[#E8F89A] focus-visible:ring-[#D8F06F] focus-visible:ring-offset-[#F4F2EA] active:translate-y-px sm:w-auto"
                    >
                      {!isSubmitting ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
                      Sign contract
                    </Button>
                  </div>
                </form>
              )}
            </section>

            <footer className="flex flex-col gap-3 border-t border-[#D7D6CE] bg-[#F4F2EA] px-5 py-4 text-xs text-[#617069] sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <span className="inline-flex items-center gap-2 font-medium text-[#0B3429]">
                <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" /> Audit details captured securely
              </span>
              <span>Centralee provides the signing record and is not a party to the agreement.</span>
            </footer>
          </article>
        )}
      </div>
    </main>
  );
}
