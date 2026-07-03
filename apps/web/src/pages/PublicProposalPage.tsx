import type { Proposal } from "@centralee/shared";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiGet, apiPost } from "../lib/apiClient";
import {
  CheckCircle2,
  XCircle,
  FileCheck,
  ShieldCheck,
  Lock,
  Clock,
  Calendar,
  DollarSign,
  FileText,
  Send,
  Sparkles,
  Award
} from "lucide-react";
import { Button } from "../components/ui/button";

export function PublicProposalPage() {
  const { username = "", proposalId = "", publicToken = "" } = useParams();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // E-Signature Form Inputs
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [typedSignature, setTypedSignature] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    if (!username || !proposalId || !publicToken) {
      return;
    }

    apiGet<Proposal>(`/v1/public/proposals/${username}/${proposalId}/${publicToken}`)
      .then((data) => {
        setProposal(data);
        if (data.contactName) setSignerName(data.contactName);
        if (data.contactEmail) setSignerEmail(data.contactEmail);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this proposal."));
  }, [proposalId, publicToken, username]);

  async function handleAcceptWithSignature(e: React.FormEvent) {
    e.preventDefault();
    if (!username || !proposalId || !publicToken) {
      return;
    }

    if (!consentAccepted) {
      setError("Please check the consent box to accept the electronic signature terms.");
      return;
    }

    if (!signerName.trim() || !typedSignature.trim()) {
      setError("Please enter your full name and digital signature.");
      return;
    }

    setError("");
    setStatus("");
    setIsSubmitting(true);

    try {
      const updated = await apiPost<Proposal>(
        `/v1/public/proposals/${username}/${proposalId}/${publicToken}/accept`,
        {
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          typedSignature: typedSignature.trim()
        }
      );
      setProposal(updated);
      setStatus("Proposal accepted and digitally signed! The freelancer has been notified to prepare the next steps.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete proposal acceptance.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDecline() {
    if (!username || !proposalId || !publicToken) {
      return;
    }

    if (!window.confirm("Are you sure you wish to decline this proposal?")) {
      return;
    }

    setError("");
    setStatus("");
    setIsSubmitting(true);

    try {
      const updated = await apiPost<Proposal>(
        `/v1/public/proposals/${username}/${proposalId}/${publicToken}/decline`,
        {}
      );
      setProposal(updated);
      setStatus("Proposal marked as declined.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update proposal status.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const lineItemsTotal = proposal?.lineItems.reduce((sum, item) => sum + item.total, 0) ?? 0;
  const totalAmount = lineItemsTotal > 0 ? lineItemsTotal : proposal?.value ?? 0;

  function formatMoney(amount: number, curr = "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: curr,
      maximumFractionDigits: 0
    }).format(amount);
  }

  return (
    <main className="min-h-screen bg-neutral-50/50 dark:bg-neutral-950 px-4 py-10 font-sans text-foreground">
      <section className="mx-auto max-w-4xl space-y-8">
        {/* Top Branding Bar */}
        <div className="flex items-center justify-between border-b border-border/60 pb-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Client Proposal Document</p>
              <h2 className="text-sm font-bold text-foreground">{username || "Centralee Workspace"}</h2>
            </div>
          </div>

          {proposal && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                proposal.status === "accepted"
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                  : proposal.status === "declined"
                  ? "bg-rose-100 text-rose-800 border border-rose-300"
                  : "bg-blue-100 text-blue-800 border border-blue-300"
              }`}
            >
              {proposal.status === "accepted" && <CheckCircle2 className="h-3.5 w-3.5" />}
              {proposal.status === "declined" && <XCircle className="h-3.5 w-3.5" />}
              {proposal.status === "sent" && <Send className="h-3.5 w-3.5" />}
              {proposal.status.toUpperCase()}
            </span>
          )}
        </div>

        {/* Main Document Body */}
        {proposal ? (
          <div className="space-y-6">
            {/* Document Header Card */}
            <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                    {proposal.templateCategory || "Services Proposal"}
                  </span>
                  <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{proposal.title}</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Prepared for <strong className="text-foreground">{proposal.contactName || "Valued Client"}</strong>
                    {proposal.contactEmail ? ` (${proposal.contactEmail})` : ""}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-muted/40 p-4 text-left md:text-right shrink-0">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">Total Investment</span>
                  <span className="text-2xl font-extrabold font-mono text-foreground">{formatMoney(totalAmount, proposal.currency)}</span>
                </div>
              </div>
            </div>

            {/* Scope & Deliverables Section */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                <FileText className="h-4 w-4 text-primary" /> Scope of Work & Deliverables
              </h2>
              <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed">
                {proposal.scope || "Detailed scope of work is listed in the commercial deliverables table below."}
              </div>
            </div>

            {/* Timeline & Terms Section Grid */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-2">
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                  <Calendar className="h-4 w-4 text-indigo-500" /> Project Timeline & Milestones
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {proposal.timeline || "Timeline to be confirmed upon kickoff."}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-2">
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-3">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" /> Payment Terms & Structure
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {proposal.terms || "Standard payment terms apply upon invoice issuance."}
                </p>
              </div>
            </div>

            {/* Commercial Deliverables Pricing Table */}
            <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="p-5 border-b border-border/60 bg-muted/30">
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-600" /> Commercial Breakdown
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                    <tr>
                      <th className="px-5 py-3">Deliverable Description</th>
                      <th className="px-5 py-3 text-center">Quantity</th>
                      <th className="px-5 py-3 text-right">Unit Price</th>
                      <th className="px-5 py-3 text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {proposal.lineItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-foreground">{item.description}</td>
                        <td className="px-5 py-3.5 text-center text-muted-foreground">{item.quantity}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-muted-foreground">{formatMoney(item.unitPrice, proposal.currency)}</td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-foreground">{formatMoney(item.total, proposal.currency)}</td>
                      </tr>
                    ))}

                    {proposal.lineItems.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-6 text-center text-muted-foreground text-xs">
                          Fixed project scope package — Total value: {formatMoney(proposal.value, proposal.currency)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-5 bg-muted/40 border-t border-border/60 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Project Investment</span>
                <span className="text-xl font-extrabold font-mono text-foreground">{formatMoney(totalAmount, proposal.currency)}</span>
              </div>
            </div>

            {/* DIGITAL E-SIGNATURE SECTION */}
            {proposal.status === "accepted" ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold shadow-sm">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-200">
                      Digitally Signed & Accepted Proposal
                    </h3>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300">
                      This document has been accepted and electronically signed.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-white dark:bg-emerald-900/50 p-4 space-y-2 text-xs">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <span className="text-muted-foreground block">Signer Name:</span>
                      <strong className="text-foreground">{proposal.signerName || proposal.contactName}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Signer Email:</span>
                      <strong className="text-foreground">{proposal.signerEmail || proposal.contactEmail}</strong>
                    </div>
                  </div>

                  {proposal.typedSignature && (
                    <div className="pt-2 border-t border-emerald-100 dark:border-emerald-800">
                      <span className="text-muted-foreground block">Digital Signature Verification:</span>
                      <span className="font-serif italic text-lg font-bold text-emerald-900 dark:text-emerald-100">
                        {proposal.typedSignature}
                      </span>
                    </div>
                  )}

                  {proposal.signedAt && (
                    <div className="text-[11px] text-muted-foreground pt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Signed on {new Date(proposal.signedAt).toLocaleString()}
                      {proposal.signatureIp ? ` (IP: ${proposal.signatureIp})` : ""}
                    </div>
                  )}
                </div>
              </div>
            ) : proposal.status === "declined" ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
                <XCircle className="h-8 w-8 text-rose-600 mx-auto" />
                <h3 className="text-base font-bold text-rose-900">This proposal was declined</h3>
                <p className="text-xs text-rose-700">Please contact the freelancer if you wish to request a revised proposal.</p>
              </div>
            ) : (
              /* E-Signature Input Form */
              <form onSubmit={handleAcceptWithSignature} className="rounded-2xl border border-primary/30 bg-card p-6 shadow-md space-y-5">
                <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                  <FileCheck className="h-5 w-5 text-primary" />
                  <h3 className="text-base font-bold text-foreground">Accept & Electronic Signature Block</h3>
                </div>

                <p className="text-xs text-muted-foreground">
                  By completing this section and clicking "Accept Proposal & Sign", you agree to the project scope, deliverables, timeline, and commercial terms stated in this document.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Full Name of Signer *</label>
                    <input
                      type="text"
                      required
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Enter your full legal name"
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
                      placeholder="Enter your business email"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Digital Signature (Type your full name) *</label>
                  <input
                    type="text"
                    required
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                    placeholder="e.g. / John Doe /"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-base font-serif italic text-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {typedSignature && (
                    <div className="mt-2 p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
                      <span className="text-xs text-muted-foreground block">Signature Preview:</span>
                      <span className="font-serif italic text-xl font-bold text-primary">{typedSignature}</span>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/80 bg-muted/30 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                  <span className="text-xs text-muted-foreground leading-relaxed">
                    I acknowledge that I am authorized to accept this proposal and agree that typing my name above constitutes a binding electronic signature under applicable digital signature regulations.
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border/60">
                  <button
                    type="button"
                    onClick={handleDecline}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 px-4 py-2.5 text-xs font-semibold transition-colors"
                  >
                    Decline Proposal
                  </button>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-emerald-700 transition-all duration-200 active:scale-95 disabled:opacity-50"
                  >
                    {!isSubmitting && <CheckCircle2 className="h-4 w-4" />} Accept Proposal & E-Sign
                  </Button>
                </div>
              </form>
            )}

            {error ? <p className="text-xs font-semibold text-rose-600 text-center">{error}</p> : null}
            {status ? <p className="text-xs font-semibold text-emerald-600 text-center">{status}</p> : null}
          </div>
        ) : (
          <div className="py-20 text-center text-muted-foreground">
            <Clock className="h-10 w-10 text-muted-foreground/40 mx-auto animate-pulse" />
            <p className="mt-4 text-sm font-semibold">Loading proposal document...</p>
          </div>
        )}
      </section>
    </main>
  );
}
