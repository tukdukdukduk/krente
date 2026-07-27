import type { Proposal } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/ui/button";
import { apiGet, apiPost } from "../lib/apiClient";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  WalletCards,
  XCircle
} from "lucide-react";

function proposalStatusTone(status: string) {
  if (status === "accepted") return "border-[#A8D9BF] bg-[#E6F3EA] text-[#0B3429]";
  if (status === "declined") return "border-[#E6B8B8] bg-[#FCEEEE] text-[#8B2B2B]";
  return "border-[#E4D6A8] bg-[#FFF7D8] text-[#694F10]";
}

export function PublicProposalPage() {
  const { username = "", proposalId = "", publicToken = "" } = useParams();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [typedSignature, setTypedSignature] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    if (!username || !proposalId || !publicToken) return;

    apiGet<Proposal>(`/v1/public/proposals/${username}/${proposalId}/${publicToken}`)
      .then((data) => {
        setProposal(data);
        if (data.contactName) setSignerName(data.contactName);
        if (data.contactEmail) setSignerEmail(data.contactEmail);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this proposal."));
  }, [proposalId, publicToken, username]);

  async function handleAcceptWithSignature(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username || !proposalId || !publicToken) return;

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
      setStatus("Proposal accepted and digitally signed. The freelancer has been notified.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete proposal acceptance.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDecline() {
    if (!username || !proposalId || !publicToken) return;
    if (!window.confirm("Are you sure you wish to decline this proposal?")) return;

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

  function formatMoney(amount: number, currency = "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  }

  return (
    <main className="min-h-[100dvh] bg-[#031713] font-sans text-[#10231D]">
      <a
        href="#proposal-document"
        className="sr-only z-50 rounded-lg bg-[#D8F06F] px-4 py-2 font-semibold text-[#031713] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to proposal
      </a>

      <header className="border-b border-white/10 bg-[#0B3429] text-[#FFFEF8]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#15513F]">
              <BrandMark className="h-6 w-6 text-[#FFFEF8]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Centralee</p>
              <p className="truncate text-xs text-[#A8D9BF]">Proposal shared by {username || "a Centralee workspace"}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#D7E8DE]">
            <ShieldCheck className="h-4 w-4 text-[#D8F06F]" aria-hidden="true" />
            <span className="hidden sm:inline">Verified document link</span>
            <span className="sm:hidden">Verified</span>
          </div>
        </div>
      </header>

      <div className="bg-[#F4F2EA] px-3 py-6 sm:px-6 sm:py-10">
        {!proposal ? (
          <section className="mx-auto max-w-3xl rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-6 sm:p-8" aria-live="polite">
            {error ? (
              <>
                <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#10231D]">This proposal could not be opened</h1>
                <p className="mt-3 max-w-[65ch] text-sm leading-6 text-[#617069]">{error}</p>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="text-base font-semibold text-[#10231D]">Opening proposal</h1>
                  <p className="mt-1 text-sm text-[#617069]">Loading the latest scope, terms, and signing status.</p>
                </div>
              </div>
            )}
          </section>
        ) : (
          <article id="proposal-document" className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]">
            <header className="border-b border-[#D7D6CE] p-5 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#617069]">{proposal.engagementType === "monthly_retainer" ? "Monthly retainer" : proposal.templateCategory || "Services proposal"}</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold capitalize ${proposalStatusTone(proposal.status)}`}>
                      {proposal.status === "accepted" ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      {proposal.status === "declined" ? <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      {proposal.status === "sent" ? <Send className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      {proposal.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h1 className="mt-3 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#10231D] sm:text-4xl">
                    {proposal.title}
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-[#617069]">
                    Prepared for <strong className="font-semibold text-[#10231D]">{proposal.contactName || "the client"}</strong>
                    {proposal.contactEmail ? <span className="block sm:inline"> {proposal.contactEmail}</span> : null}
                  </p>
                  {proposal.serviceCommitment ? <p className="mt-1 text-xs font-medium text-[#42534C]">Service commitment: {proposal.serviceCommitment}</p> : null}
                  {(proposal.startDate || proposal.validUntil) ? <p className="mt-2 text-xs text-[#617069]">{proposal.startDate ? `Proposed start: ${new Date(proposal.startDate).toLocaleDateString()} ` : ""}{proposal.validUntil ? `· Valid until: ${new Date(proposal.validUntil).toLocaleDateString()}` : ""}</p> : null}
                </div>

                <div className="shrink-0 rounded-xl bg-[#0B3429] px-5 py-4 text-[#FFFEF8] sm:min-w-52 sm:text-right">
                  <span className="block text-xs font-medium text-[#A8D9BF]">Total investment</span>
                  <span className="mt-1 block font-mono text-2xl font-bold tabular-nums tracking-[-0.02em]">
                    {formatMoney(totalAmount, proposal.currency)}
                  </span>
                </div>
              </div>
            </header>

            <section className="border-b border-[#D7D6CE] p-5 sm:p-8" aria-labelledby="proposal-scope-title">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 id="proposal-scope-title" className="text-xl font-semibold tracking-[-0.02em] text-[#10231D]">Scope and deliverables</h2>
              </div>
              <div className="mt-4 max-w-[75ch] whitespace-pre-wrap text-sm leading-7 text-[#42534C]">
                {proposal.scope || "The commercial deliverables are listed below."}
              </div>
            </section>

            <div className="grid border-b border-[#D7D6CE] md:grid-cols-2 md:divide-x md:divide-[#D7D6CE]">
              <section className="p-5 sm:p-8" aria-labelledby="proposal-timeline-title">
                <div className="flex items-center gap-2 text-[#0B3429]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <h2 id="proposal-timeline-title" className="text-base font-semibold">Timeline and milestones</h2>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#617069]">
                  {proposal.timeline || "The timeline will be confirmed at kickoff."}
                </p>
              </section>
              <section className="border-t border-[#D7D6CE] p-5 sm:p-8 md:border-t-0" aria-labelledby="proposal-terms-title">
                <div className="flex items-center gap-2 text-[#0B3429]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <h2 id="proposal-terms-title" className="text-base font-semibold">Payment terms</h2>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#617069]">
                  {proposal.terms || "Standard payment terms apply when the invoice is issued."}
                </p>
              </section>
            </div>

            {(proposal.clientResponsibilities || proposal.revisionPolicy || proposal.communicationCadence || proposal.cancellationTerms) ? (
              <section className="grid border-b border-[#D7D6CE] sm:grid-cols-2" aria-label="Working agreement details">
                {[
                  ["Client responsibilities", proposal.clientResponsibilities],
                  ["Revisions and changes", proposal.revisionPolicy],
                  ["Communication and reporting", proposal.communicationCadence],
                  ["Cancellation and pauses", proposal.cancellationTerms]
                ].filter((item) => item[1]).map(([label, content]) => (
                  <div key={label} className="border-b border-[#D7D6CE] p-5 last:border-b-0 sm:p-8 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0">
                    <h2 className="text-sm font-semibold text-[#10231D]">{label}</h2>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#617069]">{content}</p>
                  </div>
                ))}
              </section>
            ) : null}

            <section className="border-b border-[#D7D6CE]" aria-labelledby="proposal-pricing-title">
              <div className="flex items-center gap-3 px-5 py-5 sm:px-8">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                  <WalletCards className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 id="proposal-pricing-title" className="text-xl font-semibold tracking-[-0.02em] text-[#10231D]">Commercial breakdown</h2>
              </div>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <thead className="border-y border-[#D7D6CE] bg-[#F4F2EA] text-xs font-semibold text-[#617069]">
                    <tr>
                      <th className="px-8 py-3">Deliverable</th>
                      <th className="px-4 py-3 text-center">Quantity</th>
                      <th className="px-4 py-3 text-right">Unit price</th>
                      <th className="px-8 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D7D6CE]">
                    {proposal.lineItems.map((item, index) => (
                      <tr key={index}>
                        <td className="px-8 py-4 font-medium text-[#10231D]">{item.description}</td>
                        <td className="px-4 py-4 text-center font-mono tabular-nums text-[#617069]">{item.quantity}</td>
                        <td className="px-4 py-4 text-right font-mono tabular-nums text-[#617069]">{formatMoney(item.unitPrice, proposal.currency)}</td>
                        <td className="px-8 py-4 text-right font-mono font-semibold tabular-nums text-[#10231D]">{formatMoney(item.total, proposal.currency)}</td>
                      </tr>
                    ))}
                    {proposal.lineItems.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-8 py-6 text-center text-sm text-[#617069]">
                          Fixed project scope package. Total value: {formatMoney(proposal.value, proposal.currency)}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-[#D7D6CE] border-t border-[#D7D6CE] sm:hidden">
                {proposal.lineItems.map((item, index) => (
                  <div key={index} className="px-5 py-4">
                    <p className="text-sm font-semibold text-[#10231D]">{item.description}</p>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <dt className="text-[#617069]">Quantity</dt>
                        <dd className="mt-1 font-mono font-semibold tabular-nums text-[#10231D]">{item.quantity}</dd>
                      </div>
                      <div className="text-right">
                        <dt className="text-[#617069]">Amount</dt>
                        <dd className="mt-1 font-mono font-semibold tabular-nums text-[#10231D]">{formatMoney(item.total, proposal.currency)}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
                {proposal.lineItems.length === 0 ? (
                  <p className="px-5 py-5 text-sm text-[#617069]">Fixed project scope package. Total value: {formatMoney(proposal.value, proposal.currency)}</p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[#D7D6CE] bg-[#F4F2EA] px-5 py-4 sm:px-8">
                <span className="text-sm font-semibold text-[#10231D]">Total project investment</span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#10231D]">{formatMoney(totalAmount, proposal.currency)}</span>
              </div>
            </section>

            {proposal.questions.length > 0 ? (
              <section className="border-b border-[#D7D6CE] p-5 sm:p-8" aria-labelledby="proposal-discovery-title">
                <h2 id="proposal-discovery-title" className="text-xl font-semibold tracking-[-0.02em] text-[#10231D]">Client inputs and discovery record</h2>
                <dl className="mt-4 divide-y divide-[#D7D6CE] rounded-lg bg-[#F4F2EA] px-4">
                  {proposal.questions.map((item, index) => (
                    <div key={index} className="py-4">
                      <dt className="text-sm font-semibold text-[#10231D]">{item.question}</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#617069]">{item.answer}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            <section className="p-5 sm:p-8" aria-labelledby="proposal-acceptance-title">
              {proposal.status === "accepted" ? (
                <div className="rounded-xl border border-[#A8D9BF] bg-[#E6F3EA] p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B3429] text-[#D8F06F]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="proposal-acceptance-title" className="text-lg font-semibold text-[#0B3429]">Proposal accepted and signed</h2>
                      <p className="mt-1 text-sm text-[#315346]">This document is locked to the recorded signer and acceptance time.</p>
                    </div>
                  </div>
                  <dl className="mt-5 grid gap-4 border-t border-[#A8D9BF] pt-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#617069]">Signer</dt>
                      <dd className="mt-1 font-semibold text-[#10231D]">{proposal.signerName || proposal.contactName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#617069]">Email</dt>
                      <dd className="mt-1 break-all font-semibold text-[#10231D]">{proposal.signerEmail || proposal.contactEmail}</dd>
                    </div>
                    {proposal.typedSignature ? (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#617069]">Digital signature</dt>
                        <dd className="mt-2 font-signature text-3xl text-[#0B3429]">{proposal.typedSignature}</dd>
                      </div>
                    ) : null}
                    {proposal.signedAt ? (
                      <div className="flex items-start gap-2 text-xs text-[#617069] sm:col-span-2">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Signed {new Date(proposal.signedAt).toLocaleString()}
                          {proposal.signatureIp ? ` from IP ${proposal.signatureIp}` : ""}
                        </span>
                      </div>
                    ) : null}
                  </dl>
                </div>
              ) : proposal.status === "declined" ? (
                <div className="rounded-xl border border-[#E6B8B8] bg-[#FCEEEE] p-5 text-center sm:p-6">
                  <XCircle className="mx-auto h-8 w-8 text-[#B63838]" aria-hidden="true" />
                  <h2 id="proposal-acceptance-title" className="mt-3 text-lg font-semibold text-[#7B2727]">This proposal was declined</h2>
                  <p className="mt-2 text-sm text-[#8B4A4A]">Contact the freelancer if you would like a revised proposal.</p>
                </div>
              ) : (
                <form onSubmit={handleAcceptWithSignature} className="rounded-xl bg-[#F4F2EA] p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#0B3429] text-[#D8F06F]">
                      <FileCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="proposal-acceptance-title" className="text-lg font-semibold text-[#10231D]">Accept and sign</h2>
                      <p className="mt-1 max-w-[70ch] text-sm leading-6 text-[#617069]">
                        Your signature confirms the scope, timeline, and commercial terms in this proposal.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="proposal-signer-name" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Full legal name</label>
                      <input
                        id="proposal-signer-name"
                        type="text"
                        required
                        value={signerName}
                        onChange={(event) => setSignerName(sanitizePersonNameInput(event.target.value))}
                        placeholder="Enter your full legal name"
                        className="min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      />
                    </div>
                    <div>
                      <label htmlFor="proposal-signer-email" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Signer email address</label>
                      <input
                        id="proposal-signer-email"
                        type="email"
                        required
                        value={signerEmail}
                        onChange={(event) => setSignerEmail(event.target.value)}
                        placeholder="Enter your business email"
                        className="min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label htmlFor="proposal-typed-signature" className="mb-1.5 block text-xs font-semibold text-[#10231D]">Digital signature</label>
                    <input
                      id="proposal-typed-signature"
                      type="text"
                      required
                      value={typedSignature}
                      onChange={(event) => setTypedSignature(sanitizePersonNameInput(event.target.value))}
                      placeholder="Type your full legal name"
                      className="min-h-12 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 font-signature text-2xl text-[#0B3429] placeholder:font-sans placeholder:text-sm placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                    />
                    {typedSignature ? (
                      <div className="mt-2 rounded-lg border border-[#A8D9BF] bg-[#FFFEF8] px-4 py-3">
                        <span className="block text-xs text-[#617069]">Signature preview</span>
                        <span className="mt-1 block font-signature text-3xl text-[#0B3429]">{typedSignature}</span>
                      </div>
                    ) : null}
                  </div>

                  <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] p-3 text-sm leading-6 text-[#42534C]">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(event) => setConsentAccepted(event.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-[#617069] text-[#0B3429] focus:ring-2 focus:ring-[#D8F06F] focus:ring-offset-2"
                    />
                    <span>I am authorized to accept this proposal and agree that typing my name creates a binding electronic signature.</span>
                  </label>

                  <div className="mt-5 flex flex-col-reverse gap-3 border-t border-[#D7D6CE] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={handleDecline}
                      disabled={isSubmitting}
                      className="min-h-11 rounded-lg px-4 text-sm font-semibold text-[#B63838] transition-colors hover:bg-[#FCEEEE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B63838] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Decline proposal
                    </button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      isLoading={isSubmitting}
                      className="min-h-11 w-full rounded-lg bg-[#D8F06F] px-5 text-sm font-semibold text-[#031713] shadow-none hover:-translate-y-px hover:bg-[#E8F89A] focus-visible:ring-[#D8F06F] focus-visible:ring-offset-[#F4F2EA] active:translate-y-px sm:w-auto"
                    >
                      {!isSubmitting ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
                      Accept proposal and sign
                    </Button>
                  </div>
                </form>
              )}

              <div className="mt-4" aria-live="polite">
                {error ? <p className="rounded-lg border border-[#E6B8B8] bg-[#FCEEEE] p-3 text-sm font-medium text-[#8B2B2B]">{error}</p> : null}
                {status ? <p className="rounded-lg border border-[#A8D9BF] bg-[#E6F3EA] p-3 text-sm font-medium text-[#0B3429]">{status}</p> : null}
              </div>
            </section>

            <footer className="flex flex-col gap-3 border-t border-[#D7D6CE] bg-[#F4F2EA] px-5 py-4 text-xs text-[#617069] sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <span className="inline-flex items-center gap-2 font-medium text-[#0B3429]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Secure proposal response
              </span>
              <span>Centralee records acceptance details for the freelancer and client.</span>
            </footer>
          </article>
        )}
      </div>
    </main>
  );
}
