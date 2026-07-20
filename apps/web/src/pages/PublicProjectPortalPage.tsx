import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { DocumentPdfModal } from "../components/pdf/DocumentPdfModal";
import { apiGet, apiPost } from "../lib/apiClient";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  ShieldCheck,
  WalletCards
} from "lucide-react";

type PublicProjectPortalData = {
  projectId: string;
  projectName: string;
  projectSlug: string;
  clientName?: string;
  meetingBookingEnabled: boolean;
  meetingAvailability: Array<{
    id: string;
    day: string;
    startTime: string;
    endTime: string;
  }>;
  workspaceTimeZone: string;
  invoices: Array<any>;
  contracts: Array<any>;
  proposals: Array<any>;
  deliverables: Array<{
    id: string;
    name: string;
    mimeType: string;
    webViewLink: string;
    size?: string;
    uploadedAt: string;
  }>;
  deliverablesFolderLink?: string;
  settings: any;
};

function formatMoney(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(amount);
}

function statusTone(status: string) {
  if (["accepted", "signed", "paid", "completed"].includes(status)) {
    return "border-[#A8D9BF] bg-[#E6F3EA] text-[#0B3429]";
  }
  if (["declined", "overdue", "lost", "void"].includes(status)) {
    return "border-[#E6B8B8] bg-[#FCEEEE] text-[#8B2B2B]";
  }
  return "border-[#E4D6A8] bg-[#FFF7D8] text-[#694F10]";
}

function statusLabel(status: string) {
  return status.replace(/_/g, " ");
}

function Milestone({ complete, label }: { complete: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-[#F4F2EA] px-3 py-3">
      <span
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
          complete ? "bg-[#0B3429] text-[#D8F06F]" : "bg-[#E2E0D7] text-[#617069]"
        }`}
        aria-hidden="true"
      >
        {complete ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
      </span>
      <span>
        <span className="block text-sm font-semibold text-[#10231D]">{label}</span>
        <span className="block text-xs text-[#617069]">{complete ? "Complete" : "Waiting"}</span>
      </span>
    </div>
  );
}

const secondaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3.5 py-2 text-xs font-semibold text-[#10231D] transition-[background-color,border-color,transform] duration-200 hover:border-[#A8D9BF] hover:bg-[#F4F2EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] focus-visible:ring-offset-2 active:translate-y-px";

const primaryActionClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#D8F06F] px-3.5 py-2 text-xs font-semibold text-[#031713] transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-[#E8F89A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFEF8] active:translate-y-px";

export function PublicProjectPortalPage() {
  const { username = "", projectSlug = "" } = useParams();
  const [project, setProject] = useState<PublicProjectPortalData | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [requestedStart, setRequestedStart] = useState("");
  const [requestedEnd, setRequestedEnd] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isMeetingSubmitting, setIsMeetingSubmitting] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfModalType, setPdfModalType] = useState<"invoice" | "contract" | "proposal">("invoice");
  const [pdfModalData, setPdfModalData] = useState<any>(null);

  useEffect(() => {
    if (!username || !projectSlug) return;

    apiGet<PublicProjectPortalData>(`/v1/public/projects/${username}/${projectSlug}`)
      .then(setProject)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this project portal."));
  }, [projectSlug, username]);

  async function requestMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username || !projectSlug) return;

    setError("");
    setStatus("");
    setIsMeetingSubmitting(true);

    try {
      await apiPost(`/v1/public/projects/${username}/${projectSlug}/meetings`, {
        clientName,
        clientEmail,
        requestedStartAt: new Date(requestedStart).toISOString(),
        requestedEndAt: new Date(requestedEnd).toISOString(),
        requestedTimezone: project?.workspaceTimeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
      });
      setStatus("Request received. The freelancer will confirm this meeting by email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request this meeting.");
    } finally {
      setIsMeetingSubmitting(false);
    }
  }

  function viewDocumentPdf(type: "invoice" | "contract" | "proposal", data: any) {
    setPdfModalType(type);
    setPdfModalData(data);
    setPdfModalOpen(true);
  }

  const hasAcceptedProposal = project?.proposals.some((proposal) => proposal.status === "accepted") ?? false;
  const hasSignedContract = project?.contracts.some((contract) => contract.status === "signed") ?? false;
  const hasPaidInvoice = project?.invoices.some((invoice) => invoice.status === "paid") ?? false;
  const nextProposal = project?.proposals.find(
    (proposal) => proposal.publicToken && !["accepted", "declined"].includes(proposal.status)
  );
  const nextContract = nextProposal
    ? undefined
    : project?.contracts.find((contract) => contract.status !== "signed" && contract.signingToken);
  const nextInvoice = nextProposal || nextContract
    ? undefined
    : project?.invoices.find((invoice) => invoice.status !== "paid" && invoice.status !== "void");
  const primaryAction = nextProposal
    ? `proposal:${nextProposal.id}`
    : nextContract
      ? `contract:${nextContract.id}`
      : nextInvoice
        ? `invoice:${nextInvoice.id}`
        : "";

  return (
    <main className="min-h-[100dvh] bg-[#031713] font-sans text-[#10231D]">
      <a
        href="#portal-content"
        className="sr-only z-50 rounded-lg bg-[#D8F06F] px-4 py-2 font-semibold text-[#031713] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to project details
      </a>

      <header className="border-b border-white/10 bg-[#0B3429] text-[#FFFEF8]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#15513F]">
              <BrandMark className="h-6 w-6 text-[#FFFEF8]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Centralee</p>
              <p className="truncate text-xs text-[#A8D9BF]">Secure client workspace</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#D7E8DE]">
            <ShieldCheck className="h-4 w-4 text-[#D8F06F]" aria-hidden="true" />
            <span className="hidden sm:inline">Verified project access</span>
            <span className="sm:hidden">Verified</span>
          </div>
        </div>
      </header>

      <section className="bg-[#0B3429] text-[#FFFEF8]">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-7 sm:px-6 sm:pb-12 sm:pt-9">
          <p className="text-sm font-medium text-[#A8D9BF]">Project portal</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] sm:text-4xl">
            {project?.projectName ?? "Your project workspace"}
          </h1>
          <p className="mt-3 text-sm text-[#D7E8DE]">
            Prepared for <span className="font-semibold text-[#FFFEF8]">{project?.clientName || "the project client"}</span>
          </p>
        </div>
      </section>

      <div id="portal-content" className="bg-[#F4F2EA] pb-16">
        {!project ? (
          <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6" aria-live="polite">
            <div className="rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-6 sm:p-8">
              {error ? (
                <>
                  <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#10231D]">This project could not be opened</h2>
                  <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#617069]">{error}</p>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-[#10231D]">Opening your project</h2>
                    <p className="mt-1 text-sm text-[#617069]">Loading the latest documents and project status.</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="mx-auto grid max-w-6xl gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="min-w-0 space-y-6">
              <section className="rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-5 sm:p-6" aria-labelledby="project-progress-title">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div>
                    <h2 id="project-progress-title" className="text-xl font-semibold tracking-[-0.02em] text-[#10231D]">Project progress</h2>
                    <p className="mt-1 text-sm text-[#617069]">A shared view of the commercial milestones.</p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#0B3429]">
                    {[hasAcceptedProposal, hasSignedContract, hasPaidInvoice].filter(Boolean).length}/3
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Milestone complete={hasAcceptedProposal} label="Proposal approved" />
                  <Milestone complete={hasSignedContract} label="Contract signed" />
                  <Milestone complete={hasPaidInvoice} label="Payment settled" />
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]" aria-labelledby="deliverables-title">
                <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                      <HardDrive className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="deliverables-title" className="text-base font-semibold text-[#10231D]">Project deliverables</h2>
                      <p className="text-xs text-[#617069]">Open shared files directly—no Google account is required.</p>
                    </div>
                  </div>
                  {project.deliverablesFolderLink ? (
                    <a
                      href={project.deliverablesFolderLink}
                      target="_blank"
                      rel="noreferrer"
                      className={secondaryActionClass}
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open all files</span>
                    </a>
                  ) : null}
                </div>
                <div className="divide-y divide-[#D7D6CE] border-t border-[#D7D6CE]">
                  {(project.deliverables ?? []).length > 0 ? (
                    (project.deliverables ?? []).map((file) => (
                      <article key={file.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#10231D]">{file.name}</p>
                          <p className="mt-1 text-xs text-[#617069]">
                            Shared {file.uploadedAt ? new Date(file.uploadedAt).toLocaleDateString() : "with this project"}
                          </p>
                        </div>
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className={secondaryActionClass}
                        >
                          <span>View file</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </article>
                    ))
                  ) : (
                    <p className="px-5 py-6 text-sm text-[#617069] sm:px-6">No deliverables have been shared yet.</p>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]" aria-labelledby="proposals-title">
                <div className="flex items-center gap-3 px-5 py-5 sm:px-6">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="proposals-title" className="text-base font-semibold text-[#10231D]">Proposal and scope</h2>
                    <p className="text-xs text-[#617069]">Review the agreed work and commercial value.</p>
                  </div>
                </div>
                <div className="divide-y divide-[#D7D6CE] border-t border-[#D7D6CE]">
                  {project.proposals.length > 0 ? (
                    project.proposals.map((proposal) => {
                      const isPrimary = primaryAction === `proposal:${proposal.id}`;
                      return (
                        <article key={proposal.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#10231D]">{proposal.title}</p>
                            <p className="mt-1 text-xs text-[#617069]">
                              Value <span className="font-mono font-semibold tabular-nums text-[#10231D]">{formatMoney(proposal.value, proposal.currency)}</span>
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <span className={`inline-flex w-fit rounded-md border px-2 py-1 text-xs font-semibold capitalize ${statusTone(proposal.status)}`}>
                              {statusLabel(proposal.status)}
                            </span>
                            {proposal.publicToken ? (
                              <Link
                                to={`/proposals/${username}/${proposal.id}/${proposal.publicToken}`}
                                className={isPrimary ? primaryActionClass : secondaryActionClass}
                              >
                                <span>{isPrimary ? "Review proposal" : "Open proposal"}</span>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            ) : null}
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <p className="px-5 py-6 text-sm text-[#617069] sm:px-6">No proposals are linked to this project yet.</p>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]" aria-labelledby="contracts-title">
                <div className="flex items-center gap-3 px-5 py-5 sm:px-6">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="contracts-title" className="text-base font-semibold text-[#10231D]">Contracts</h2>
                    <p className="text-xs text-[#617069]">Review signing status and certified documents.</p>
                  </div>
                </div>
                <div className="divide-y divide-[#D7D6CE] border-t border-[#D7D6CE]">
                  {project.contracts.length > 0 ? (
                    project.contracts.map((contract) => {
                      const isPrimary = primaryAction === `contract:${contract.id}`;
                      return (
                        <article key={contract.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#10231D]">{contract.title}</p>
                            <p className="mt-1 text-xs text-[#617069]">
                              {contract.status === "signed" ? "Fully signed and certified" : "Signature required"}
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <span className={`inline-flex w-fit rounded-md border px-2 py-1 text-xs font-semibold capitalize ${statusTone(contract.status)}`}>
                              {statusLabel(contract.status)}
                            </span>
                            {contract.status === "signed" ? (
                              <button type="button" onClick={() => viewDocumentPdf("contract", contract)} className={secondaryActionClass}>
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>View signed document</span>
                              </button>
                            ) : contract.signingToken ? (
                              <Link to={`/contracts/sign/${contract.signingToken}`} className={isPrimary ? primaryActionClass : secondaryActionClass}>
                                <span>Review and sign</span>
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            ) : null}
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <p className="px-5 py-6 text-sm text-[#617069] sm:px-6">No contracts are linked to this project yet.</p>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-xl border border-[#D7D6CE] bg-[#FFFEF8]" aria-labelledby="invoices-title">
                <div className="flex items-center gap-3 px-5 py-5 sm:px-6">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                    <WalletCards className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="invoices-title" className="text-base font-semibold text-[#10231D]">Invoices and payment</h2>
                    <p className="text-xs text-[#617069]">Open an invoice for payment instructions and a downloadable copy.</p>
                  </div>
                </div>
                <div className="divide-y divide-[#D7D6CE] border-t border-[#D7D6CE]">
                  {project.invoices.length > 0 ? (
                    project.invoices.map((invoice) => {
                      const isPrimary = primaryAction === `invoice:${invoice.id}`;
                      return (
                        <article key={invoice.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-mono text-sm font-semibold tabular-nums text-[#10231D]">{invoice.invoiceNumber}</p>
                              <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold capitalize ${statusTone(invoice.status)}`}>
                                {statusLabel(invoice.status)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#617069]">
                              Due <span className="font-medium text-[#10231D]">{new Date(invoice.dueDate).toLocaleDateString()}</span>
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                            <span className="font-mono text-sm font-semibold tabular-nums text-[#10231D]">
                              {formatMoney(invoice.total, invoice.currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => viewDocumentPdf("invoice", invoice)}
                              className={isPrimary ? primaryActionClass : secondaryActionClass}
                            >
                              <span>{isPrimary ? "View and pay" : "Open invoice"}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <p className="px-5 py-6 text-sm text-[#617069] sm:px-6">No invoices have been generated for this project yet.</p>
                  )}
                </div>
              </section>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-6">
              {project.meetingBookingEnabled ? (
                <section className="rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-5 sm:p-6" aria-labelledby="meeting-title">
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="meeting-title" className="text-base font-semibold text-[#10231D]">Request a meeting</h2>
                      <p className="mt-1 text-xs leading-5 text-[#617069]">Choose a time window. The freelancer will confirm it by email.</p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#D7D6CE] pt-4">
                    <h3 className="text-xs font-semibold text-[#10231D]">Weekly availability</h3>
                    <div className="mt-2 space-y-2">
                      {project.meetingAvailability.map((window) => (
                        <div className="flex justify-between gap-4 rounded-lg bg-[#F4F2EA] px-3 py-2 text-xs text-[#10231D]" key={window.id}>
                          <span className="font-medium">{window.day}</span>
                          <span className="font-mono tabular-nums text-[#617069]">{window.startTime} - {window.endTime}</span>
                        </div>
                      ))}
                      {project.meetingAvailability.length === 0 ? (
                        <p className="text-xs leading-5 text-[#617069]">No fixed hours are listed. You can still request a time.</p>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs text-[#617069]">Time zone: {project.workspaceTimeZone}</p>
                  </div>

                  <form className="mt-5 space-y-4 border-t border-[#D7D6CE] pt-5" onSubmit={requestMeeting}>
                    <label className="block text-xs font-semibold text-[#10231D]" htmlFor="portal-client-name">
                      Your name
                    </label>
                    <input
                      id="portal-client-name"
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      placeholder="Enter your name"
                      onChange={(event) => setClientName(sanitizePersonNameInput(event.target.value))}
                      required
                      value={clientName}
                    />

                    <label className="block text-xs font-semibold text-[#10231D]" htmlFor="portal-client-email">
                      Email address
                    </label>
                    <input
                      id="portal-client-email"
                      className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-3 text-sm text-[#10231D] placeholder:text-[#617069] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                      placeholder="name@company.com"
                      onChange={(event) => setClientEmail(event.target.value)}
                      required
                      type="email"
                      value={clientEmail}
                    />

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      <label className="block text-xs font-semibold text-[#10231D]" htmlFor="portal-meeting-start">
                        Starts at
                        <input
                          id="portal-meeting-start"
                          className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-2.5 text-xs text-[#10231D] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                          onChange={(event) => setRequestedStart(event.target.value)}
                          required
                          type="datetime-local"
                          value={requestedStart}
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[#10231D]" htmlFor="portal-meeting-end">
                        Ends at
                        <input
                          id="portal-meeting-end"
                          className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D7D6CE] bg-[#FFFEF8] px-2.5 text-xs text-[#10231D] focus:border-[#0B3429] focus:outline-none focus:ring-2 focus:ring-[#D8F06F]"
                          onChange={(event) => setRequestedEnd(event.target.value)}
                          required
                          type="datetime-local"
                          value={requestedEnd}
                        />
                      </label>
                    </div>

                    <div aria-live="polite">
                      {error ? <p className="rounded-lg border border-[#E6B8B8] bg-[#FCEEEE] p-3 text-xs font-medium text-[#8B2B2B]">{error}</p> : null}
                      {status ? <p className="rounded-lg border border-[#A8D9BF] bg-[#E6F3EA] p-3 text-xs font-medium text-[#0B3429]">{status}</p> : null}
                    </div>

                    <button
                      className={`${primaryActionClass} w-full text-sm disabled:cursor-not-allowed disabled:opacity-60`}
                      type="submit"
                      disabled={isMeetingSubmitting}
                    >
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      <span>{isMeetingSubmitting ? "Sending request" : "Request meeting"}</span>
                    </button>
                  </form>
                </section>
              ) : (
                <section className="rounded-xl border border-[#D7D6CE] bg-[#FFFEF8] p-5 sm:p-6">
                  <h2 className="text-base font-semibold text-[#10231D]">Meeting requests are closed</h2>
                  <p className="mt-2 text-sm leading-6 text-[#617069]">Contact the freelancer directly if you need to arrange a call for this project.</p>
                </section>
              )}

              <div className="rounded-xl bg-[#0B3429] p-5 text-[#FFFEF8]">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-[#D8F06F]" aria-hidden="true" />
                  Verified client portal
                </div>
                <p className="mt-2 text-xs leading-5 text-[#D7E8DE]">
                  Documents and signing links are served through Centralee. Payment terms remain between you and the freelancer.
                </p>
              </div>
            </aside>
          </section>
        )}
      </div>

      {pdfModalData ? (
        <DocumentPdfModal
          open={pdfModalOpen}
          onOpenChange={setPdfModalOpen}
          type={pdfModalType}
          data={pdfModalData}
          settings={project?.settings}
        />
      ) : null}
    </main>
  );
}
