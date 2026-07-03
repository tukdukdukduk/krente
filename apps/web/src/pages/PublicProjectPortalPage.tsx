import { FormEvent, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiGet, apiPost } from "../lib/apiClient";
import { DocumentPdfModal } from "../components/pdf/DocumentPdfModal";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  ArrowUpRight,
  ShieldCheck,
  Download,
  ExternalLink,
  ChevronRight,
  DollarSign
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
  settings: any;
};

function formatMoney(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency
  }).format(amount);
}

export function PublicProjectPortalPage() {
  const { username = "", projectSlug = "" } = useParams();
  const [project, setProject] = useState<PublicProjectPortalData | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [requestedStart, setRequestedStart] = useState("");
  const [requestedEnd, setRequestedEnd] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  // Modal State for Viewing Invoices / Proposals / Contracts PDFs
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfModalType, setPdfModalType] = useState<"invoice" | "contract" | "proposal">("invoice");
  const [pdfModalData, setPdfModalData] = useState<any>(null);

  useEffect(() => {
    if (!username || !projectSlug) {
      return;
    }

    apiGet<PublicProjectPortalData>(`/v1/public/projects/${username}/${projectSlug}`)
      .then(setProject)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this project portal."));
  }, [projectSlug, username]);

  async function requestMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username || !projectSlug) {
      return;
    }

    setError("");
    setStatus("");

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
    }
  }

  function viewDocumentPdf(type: "invoice" | "contract" | "proposal", data: any) {
    setPdfModalType(type);
    setPdfModalData(data);
    setPdfModalOpen(true);
  }

  // Calculate project completion summary
  const hasAcceptedProposal = project?.proposals.some(p => p.status === "accepted");
  const hasSignedContract = project?.contracts.some(c => c.status === "signed");
  const hasPaidInvoice = project?.invoices.some(i => i.status === "paid");

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16">
      {/* Header Banner */}
      <header className="bg-slate-900 text-white py-12 px-6 shadow-md border-b border-slate-800">
        <div className="mx-auto max-w-6xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Centralee Secure Client Portal</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              {project?.projectName ?? "Loading Project Portal..."}
            </h1>
            <p className="mt-2 text-slate-400 text-sm">
              Client: <span className="text-white font-medium">{project?.clientName || "Valued Client"}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-slate-400">Secure Live Connection</span>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 columns: Project details, Invoices, Contracts, Proposals */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Timeline Progress */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-800 tracking-tight mb-4">Project Milestones</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col items-center text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className={`h-6 w-6 ${hasAcceptedProposal ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span className="mt-2 text-xs font-semibold text-slate-700">Proposal Approved</span>
              </div>
              <div className="flex flex-col items-center text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className={`h-6 w-6 ${hasSignedContract ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span className="mt-2 text-xs font-semibold text-slate-700">Contract Signed</span>
              </div>
              <div className="flex flex-col items-center text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className={`h-6 w-6 ${hasPaidInvoice ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span className="mt-2 text-xs font-semibold text-slate-700">First Payment Settled</span>
              </div>
            </div>
          </div>

          {/* Proposals & Scope Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-indigo-500" />
              Proposals & Project Scope
            </h2>
            <div className="space-y-4">
              {project?.proposals && project.proposals.length > 0 ? (
                project.proposals.map((proposal) => (
                  <div key={proposal.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/50 transition-colors gap-4">
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-slate-800">{proposal.title}</p>
                      <p className="text-xs text-slate-500">
                        Value: <span className="font-semibold text-slate-700">{formatMoney(proposal.value, proposal.currency)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        proposal.status === "accepted" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                        proposal.status === "declined" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                        "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {proposal.status}
                      </span>
                      {proposal.publicToken && (
                        <Link
                          to={`/proposals/${username}/${proposal.id}/${proposal.publicToken}`}
                          className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all"
                        >
                          <span>Open proposal</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No proposals linked to this project yet.</p>
              )}
            </div>
          </div>

          {/* Contracts Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              Service Contracts
            </h2>
            <div className="space-y-4">
              {project?.contracts && project.contracts.length > 0 ? (
                project.contracts.map((contract) => (
                  <div key={contract.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/50 transition-colors gap-4">
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-slate-800">{contract.title}</p>
                      <p className="text-xs text-slate-500">
                        Status: <span className="font-semibold text-slate-700">{contract.status === "signed" ? "Fully Signed & Certified" : "Pending Signature"}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        contract.status === "signed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                        "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}>
                        {contract.status}
                      </span>
                      {contract.status === "signed" ? (
                        <button
                          onClick={() => viewDocumentPdf("contract", contract)}
                          className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>View Signed Document</span>
                        </button>
                      ) : contract.signingToken ? (
                        <Link
                          to={`/contracts/sign/${contract.signingToken}`}
                          className="flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg shadow-sm transition-all"
                        >
                          <span>Review & Sign</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No contracts linked to this project yet.</p>
              )}
            </div>
          </div>

          {/* Invoices Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              Invoices & Billing
            </h2>
            <div className="space-y-4">
              {project?.invoices && project.invoices.length > 0 ? (
                project.invoices.map((invoice) => (
                  <div key={invoice.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100/50 transition-colors gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-800">{invoice.invoiceNumber}</span>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          invoice.status === "paid" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          invoice.status === "overdue" ? "bg-rose-50 text-rose-700 border border-rose-200 animate-pulse" :
                          "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {invoice.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Due Date: <span className="font-semibold text-slate-700">{new Date(invoice.dueDate).toLocaleDateString()}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {formatMoney(invoice.total, invoice.currency)}
                      </span>
                      <button
                        onClick={() => viewDocumentPdf("invoice", invoice)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-all"
                      >
                        <span>View & Pay Invoice</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No invoices generated for this project yet.</p>
              )}
            </div>
          </div>

        </div>

        {/* Right column: Meeting booking scheduler */}
        <div className="space-y-8">
          
          {project?.meetingBookingEnabled ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-500" />
                  Schedule a Consultation
                </h2>
                <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                  Request a meeting directly with the freelancer. The request will stay pending until confirmed by email.
                </p>
              </div>

              {/* Freelancer Availability windows */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Weekly Availability</p>
                <div className="space-y-2">
                  {project.meetingAvailability.map((window) => (
                    <div className="flex justify-between text-xs rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-slate-700 font-medium" key={window.id}>
                      <span>{window.day}</span>
                      <span>{window.startTime} - {window.endTime}</span>
                    </div>
                  ))}
                  {project.meetingAvailability.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No specific hours set. Feel free to request anyway.</p>
                  ) : null}
                </div>
                <p className="text-[10px] text-slate-400">Availability time zone: {project.workspaceTimeZone}</p>
              </div>

              <form className="space-y-4 pt-4 border-t border-slate-100" onSubmit={requestMeeting}>
                <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                  <span>Your Name</span>
                  <input
                    aria-label="Client name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="Enter your name"
                    onChange={(event) => setClientName(event.target.value)}
                    required
                    value={clientName}
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                  <span>Your Email Address</span>
                  <input
                    aria-label="Client email"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="name@company.com"
                    onChange={(event) => setClientEmail(event.target.value)}
                    required
                    type="email"
                    value={clientEmail}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                    <span>Starts At</span>
                    <input
                      aria-label="Requested start"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      onChange={(event) => setRequestedStart(event.target.value)}
                      required
                      type="datetime-local"
                      value={requestedStart}
                    />
                  </label>
                  <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                    <span>Ends At</span>
                    <input
                      aria-label="Requested end"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      onChange={(event) => setRequestedEnd(event.target.value)}
                      required
                      type="datetime-local"
                      value={requestedEnd}
                    />
                  </label>
                </div>

                {error ? <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg">{error}</p> : null}
                {status ? <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 p-2.5 rounded-lg">{status}</p> : null}

                <button
                  className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-sm font-semibold shadow-sm transition-all flex items-center justify-center gap-1.5"
                  type="submit"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Request Booking</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-slate-800">Booking Unopened</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Consultation scheduling is currently offline for this project. Please contact the freelancer directly if you need to schedule a call.
              </p>
            </div>
          )}

          {/* Secure verification card */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <span className="font-bold text-sm tracking-tight">Verified Client Portal</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              All documents, payment channels, and contract options are verified under digital certifications managed securely by Centralee.
            </p>
          </div>

        </div>
      </section>

      {/* DOCUMENT PDF MODAL */}
      {pdfModalData && (
        <DocumentPdfModal
          open={pdfModalOpen}
          onOpenChange={setPdfModalOpen}
          type={pdfModalType}
          data={pdfModalData}
          settings={project?.settings}
        />
      )}
    </main>
  );
}
