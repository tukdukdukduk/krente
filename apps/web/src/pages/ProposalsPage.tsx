import type { CreateProposal, Lead, Proposal, ProposalConversion } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { UsageMeter } from "../components/billing/UsageMeter";
import { ProposalFollowUpControl } from "../components/billing/ProposalFollowUpControl";
import { isEntitlementError, isQuotaError } from "../lib/apiClient";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { sanitizePersonNameInput, sanitizePhoneInput } from "../lib/inputValidation";
import { PROPOSAL_TEMPLATES, ProposalTemplatePreset } from "../lib/proposalTemplates";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { DocumentPdfModal } from "../components/pdf/DocumentPdfModal";
import {
  Plus,
  Search,
  FileText,
  DollarSign,
  TrendingUp,
  Send,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  ExternalLink,
  Check,
  Sparkles,
  ArrowRight,
  Code2,
  Palette,
  Smartphone,
  ShieldCheck,
  Edit3,
  Trash2,
  Filter,
  Layers,
  FileCheck,
  UserCheck,
  ChevronRight
} from "lucide-react";

const PROPOSALS_PAGE_SNAPSHOT_NAME = "proposals-page-v1";

const defaultConversion: ProposalConversion = {
  project: true,
  contract: true,
  invoice: true
};

export function ProposalsPage() {
  const { token, session } = useAuth();
  const { context: billing, openUpgrade } = useBilling();
  const clientManagementEnabled = billing?.entitlements.clientManagement === true;
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [leads, setLeads] = useState<Lead[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [error, setError] = useState("");

  // Dialog & Filtering states
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState("");
  const [isSavingProposal, setIsSavingProposal] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [pdfModalData, setPdfModalData] = useState<Proposal | null>(null);

  // Proposal Form States
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [sourceLeadId, setSourceLeadId] = useState("");
  const [title, setTitle] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [value, setValue] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [scope, setScope] = useState("");
  const [timeline, setTimeline] = useState("");
  const [terms, setTerms] = useState("");
  const [engagementType, setEngagementType] = useState<"one_time" | "monthly_retainer">("one_time");
  const [serviceCommitment, setServiceCommitment] = useState("");
  const [startDate, setStartDate] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [clientResponsibilities, setClientResponsibilities] = useState("");
  const [revisionPolicy, setRevisionPolicy] = useState("");
  const [cancellationTerms, setCancellationTerms] = useState("");
  const [communicationCadence, setCommunicationCadence] = useState("");
  const [questions, setQuestions] = useState<Array<{ question: string; answer: string }>>([]);
  const [lineItems, setLineItems] = useState<Array<{ description: string; quantity: number; unitPrice: number }>>([
    { description: "Core Service Deliverable", quantity: 1, unitPrice: 50000 }
  ]);

  // Conversion Task Modal States
  const [conversionProposal, setConversionProposal] = useState<Proposal | null>(null);
  const [conversion, setConversion] = useState<ProposalConversion>(defaultConversion);
  const [conversionStatus, setConversionStatus] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ leads: Lead[]; proposals: Proposal[] }>(
      snapshotScope,
      PROPOSALS_PAGE_SNAPSHOT_NAME,
      {
        safeParse: (input: unknown) =>
          input && typeof input === "object" && "proposals" in input
            ? { success: true, data: input as { leads: Lead[]; proposals: Proposal[] } }
            : { success: false }
      }
    );
    if (cached) {
      setLeads(cached.leads);
      setProposals(cached.proposals);
    }

    // 2. Silent background revalidation
    Promise.all([clientManagementEnabled ? apiGet<Lead[]>("/v1/leads", token) : Promise.resolve([]), apiGet<Proposal[]>("/v1/proposals", token)])
      .then(([nextLeads, nextProposals]) => {
        setLeads(nextLeads);
        setProposals(nextProposals);
        saveWorkspaceSnapshot(snapshotScope, PROPOSALS_PAGE_SNAPSHOT_NAME, {
          leads: nextLeads,
          proposals: nextProposals
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load proposals."));
  }, [clientManagementEnabled, snapshotScope, token]);

  useEffect(() => {
    const intentId = new URLSearchParams(window.location.search).get("billingIntent");
    if (!token || !intentId) return;
    let cancelled = false;
    const delays = [1000, 2000, 3000, 5000, 8000, 13000];
    (async () => { for (const delay of delays) { if (cancelled) return; const state = await apiGet<any>(`/v1/billing/action-intents/${encodeURIComponent(intentId)}`, token).catch(() => null); if (state?.intent?.status === "fulfilled") { setEmailStatus("Follow-ups enabled. Centralee will use the remaining eligible windows for this proposal."); const nextUrl = new URL(window.location.href); nextUrl.searchParams.delete("billingIntent"); window.history.replaceState({}, "", `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`); return; } await new Promise((resolve) => setTimeout(resolve, delay)); } })();
    return () => { cancelled = true; };
  }, [token]);

  // Analytics Aggregations
  const analytics = useMemo(() => {
    const totalCount = proposals.length;
    const totalValue = proposals.reduce((acc, p) => acc + (p.value || 0), 0);
    const acceptedList = proposals.filter((p) => p.status === "accepted");
    const acceptedValue = acceptedList.reduce((acc, p) => acc + (p.value || 0), 0);
    const sentCount = proposals.filter((p) => p.status === "sent").length;
    const draftCount = proposals.filter((p) => p.status === "draft").length;
    const winRate = totalCount > 0 ? ((acceptedList.length / totalCount) * 100).toFixed(1) : "0.0";

    return {
      totalCount,
      totalValue,
      acceptedCount: acceptedList.length,
      acceptedValue,
      sentCount,
      draftCount,
      winRate
    };
  }, [proposals]);

  const acceptedTasks = useMemo(
    () => proposals.filter((p) => p.status === "accepted" && p.conversionTaskStatus === "open"),
    [proposals]
  );

  // Filtered Proposals List
  const filteredProposals = useMemo(() => {
    return proposals.filter((p) => {
      const matchesStatus = activeTab === "all" || p.status === activeTab;
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        p.title.toLowerCase().includes(term) ||
        (p.contactName && p.contactName.toLowerCase().includes(term)) ||
        (p.contactEmail && p.contactEmail.toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [proposals, activeTab, searchTerm]);

  function publicProposalLink(proposal: Proposal) {
    const workspaceSlug = session?.workspace?.slug ?? session?.workspace?.id;
    if (!proposal.publicToken || !workspaceSlug) {
      return "";
    }
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return `${origin}/proposals/${workspaceSlug}/${proposal.id}/${proposal.publicToken}`;
  }

  function copyLink(proposal: Proposal) {
    const link = publicProposalLink(proposal);
    if (link) {
      navigator.clipboard.writeText(link);
      setCopiedId(proposal.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  }

  function applyTemplate(tmpl: ProposalTemplatePreset) {
    setSelectedTemplateId(tmpl.id);
    setTitle(tmpl.title);
    setScope(tmpl.defaultScope.replace(/^### /gm, "").replace(/\*\*/g, "").replace(/^\s*- /gm, "• "));
    setTimeline(tmpl.defaultTimeline);
    setTerms(tmpl.defaultTerms);
    setEngagementType(tmpl.engagementType || "one_time");
    setServiceCommitment(tmpl.serviceCommitment || tmpl.defaultTimeline);
    setQuestions((tmpl.discoveryQuestions || []).map((question) => ({ question, answer: "" })));
    setClientResponsibilities("Client will provide required access, source material, consolidated feedback, and approvals without avoidable delay.");
    setRevisionPolicy("Two reasonable revision rounds are included. New requirements or changes outside the agreed scope will be estimated and approved separately.");
    setCommunicationCadence(tmpl.engagementType === "monthly_retainer" ? "Weekly progress update and one monthly planning review." : "Weekly progress update with milestone reviews as listed in the timeline.");
    setCancellationTerms(tmpl.engagementType === "monthly_retainer" ? "Either party may cancel with 30 days' written notice. Fees already due remain payable." : "Completed work, approved milestones, and non-refundable committed costs remain payable if the project is cancelled or paused.");
    setLineItems(tmpl.defaultLineItems);
    const computedVal = tmpl.defaultLineItems.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
    setValue(String(computedVal || tmpl.estimatedValue));
    setEditingProposalId(null);
    setIsWizardOpen(true);
    setWizardStep(1);
  }

  function openComposer(proposalToEdit?: Proposal) {
    resetForm();
    if (proposalToEdit) {
      setEditingProposalId(proposalToEdit.id);
      setTitle(proposalToEdit.title);
      setContactName(proposalToEdit.contactName || "");
      setContactEmail(proposalToEdit.contactEmail || "");
      setContactPhone(proposalToEdit.contactPhone || "");
      setValue(String(proposalToEdit.value));
      setCurrency(proposalToEdit.currency || "INR");
      setScope(proposalToEdit.scope || "");
      setTimeline(proposalToEdit.timeline || "");
      setTerms(proposalToEdit.terms || "");
      setEngagementType(proposalToEdit.engagementType || "one_time");
      setServiceCommitment(proposalToEdit.serviceCommitment || "");
      setStartDate(proposalToEdit.startDate || "");
      setValidUntil(proposalToEdit.validUntil || "");
      setClientResponsibilities(proposalToEdit.clientResponsibilities || "");
      setRevisionPolicy(proposalToEdit.revisionPolicy || "");
      setCancellationTerms(proposalToEdit.cancellationTerms || "");
      setCommunicationCadence(proposalToEdit.communicationCadence || "");
      setQuestions(proposalToEdit.questions || []);
      setSourceLeadId(proposalToEdit.leadId || "");
      setLineItems(proposalToEdit.lineItems && proposalToEdit.lineItems.length > 0 ? proposalToEdit.lineItems : [{ description: "Core Service Deliverable", quantity: 1, unitPrice: proposalToEdit.value || 0 }]);
    }
    setIsWizardOpen(true);
  }

  function prefillFromLead(leadId: string) {
    setSourceLeadId(leadId);
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) {
      return;
    }
    setTitle(lead.title);
    setContactName(lead.contactName ?? "");
    setContactEmail(lead.email ?? "");
    setContactPhone(lead.phone ?? "");
    setValue(String(lead.value));
    setCurrency(lead.currency || "INR");
    if (!scope) {
      setScope(lead.notes ?? "");
    }
    if (lineItems.length === 1 && lineItems[0].description === "Core Service Deliverable") {
      setLineItems([{ description: lead.title, quantity: 1, unitPrice: lead.value || 50000 }]);
    }
  }

  function handleAddLineItem() {
    setLineItems((curr) => [...curr, { description: "", quantity: 1, unitPrice: 10000 }]);
  }

  function handleRemoveLineItem(index: number) {
    setLineItems((curr) => curr.filter((_, i) => i !== index));
  }

  function handleLineItemChange(index: number, field: "description" | "quantity" | "unitPrice", val: string | number) {
    setLineItems((curr) => {
      const next = [...curr];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  }

  // Auto update proposal total value when line items change
  const computedTotalValue = useMemo(() => {
    return lineItems.reduce((acc, item) => acc + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  }, [lineItems]);

  useEffect(() => {
    if (computedTotalValue > 0) {
      setValue(String(computedTotalValue));
    }
  }, [computedTotalValue]);

  async function createProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || isSavingProposal) {
      return;
    }

    const finalVal = Number(value) || computedTotalValue;
    const templatePreset = PROPOSAL_TEMPLATES.find((t) => t.id === selectedTemplateId);

    const payload: CreateProposal = {
      ...(sourceLeadId ? { leadId: sourceLeadId } : {}),
      title: title || "Untitled Proposal",
      status: "draft",
      conversionTaskStatus: "none",
      contactName: contactName || undefined,
      contactEmail: contactEmail || undefined,
      contactPhone: contactPhone || undefined,
      value: finalVal,
      currency,
      scope: scope || undefined,
      timeline: timeline || undefined,
      terms: terms || undefined,
      engagementType,
      serviceCommitment: serviceCommitment || undefined,
      startDate: startDate || undefined,
      validUntil: validUntil || undefined,
      clientResponsibilities: clientResponsibilities || undefined,
      revisionPolicy: revisionPolicy || undefined,
      cancellationTerms: cancellationTerms || undefined,
      communicationCadence: communicationCadence || undefined,
      questions: questions.filter((item) => item.question.trim() && item.answer.trim()),
      ...(!editingProposalId ? {
        creatorName: session?.profile?.name || session?.user.name || undefined,
        creatorCentraleeId: session?.profile?.username || session?.workspace?.slug || undefined
      } : {}),
      templateCategory: templatePreset?.category,
      lineItems: lineItems
        .filter((item) => item.description.trim())
        .map((item) => ({
          description: item.description,
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0)
        }))
    };

    setError("");
    setEmailStatus("");
    setIsSavingProposal(true);

    try {
      if (editingProposalId) {
        const updated = await apiPatch<Proposal>(`/v1/proposals/${editingProposalId}`, payload, token);
        setProposals((current) => current.map((p) => p.id === editingProposalId ? updated : p));
      } else {
        const created = await apiPost<Proposal>("/v1/proposals", payload, token);
        setProposals((current) => [created, ...current]);
      }
      setIsWizardOpen(false);
      resetForm();
    } catch (err) {
      if (isEntitlementError(err)) {
        openUpgrade({ featureLabel: err.message });
        return;
      }
      if (isQuotaError(err)) {
        openUpgrade({ resource: String(err.details?.resource ?? "documents"), resourceLabel: "Monthly documents", used: Number(err.details?.used ?? 0), limit: Number(err.details?.limit ?? 0), resetsAt: typeof err.details?.resetsAt === "string" ? err.details.resetsAt : null });
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save proposal.");
    } finally {
      setIsSavingProposal(false);
    }
  }

  function resetForm() {
    setTitle("");
    setContactName("");
    setContactEmail("");
    setContactPhone("");
    setValue("");
    setScope("");
    setTimeline("");
    setTerms("");
    setEngagementType("one_time");
    setServiceCommitment("");
    setStartDate("");
    setValidUntil("");
    setClientResponsibilities("");
    setRevisionPolicy("");
    setCancellationTerms("");
    setCommunicationCadence("");
    setQuestions([]);
    setSourceLeadId("");
    setSelectedTemplateId("");
    setEditingProposalId(null);
    setWizardStep(1);
    setLineItems([{ description: "Core Service Deliverable", quantity: 1, unitPrice: 50000 }]);
  }

  async function sendProposalEmail(proposal: Proposal) {
    if (!token || !proposal.contactEmail) return;
    if (billing?.limits.monthlyClientEmails === 0) {
      openUpgrade({ featureLabel: "Client email delivery" });
      return;
    }
    setError("");
    setEmailStatus("");
    setSendingEmailId(proposal.id);
    try {
      const updated = await apiPost<Proposal>(`/v1/proposals/${proposal.id}/send`, {}, token);
      setProposals((current) => current.map((item) => item.id === proposal.id ? updated : item));
      setEmailStatus(`Proposal emailed to ${proposal.contactEmail}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send proposal email.");
    } finally {
      setSendingEmailId(null);
    }
  }

  async function openPdf(proposal: Proposal) {
    let latest = proposal;
    if (token) {
      try {
        const refreshed = await apiGet<Proposal[]>("/v1/proposals", token);
        setProposals(refreshed);
        latest = refreshed.find((item) => item.id === proposal.id) ?? proposal;
      } catch {
        // Keep the locally available document usable when refresh fails.
      }
    }
    setPdfModalData({
      ...latest,
      creatorName: latest.creatorName || session?.profile?.name || session?.user.name,
      creatorCentraleeId: latest.creatorCentraleeId || session?.profile?.username || session?.workspace?.slug
    });
  }

  async function markAccepted(proposal: Proposal) {
    if (!token) {
      return;
    }
    setError("");
    setConversionStatus("");
    try {
      const updated = await apiPatch<Proposal>(
        `/v1/proposals/${proposal.id}`,
        {
          status: "accepted",
          acceptedAt: new Date().toISOString(),
          conversionTaskStatus: "open"
        },
        token
      );
      setProposals((current) => current.map((item) => (item.id === proposal.id ? updated : item)));
      setConversion(defaultConversion);
      setConversionProposal(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark proposal accepted.");
    }
  }

  async function deleteProposal(proposalId: string) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    if (!token) {
      return;
    }
    setError("");
    try {
      await apiDelete(`/v1/proposals/${proposalId}`, token);
      setProposals((current) => current.filter((p) => p.id !== proposalId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete proposal.");
    }
  }

  async function saveConversion() {
    if (!token || !conversionProposal) {
      return;
    }
    setError("");
    setConversionStatus("");
    try {
      const updated = await apiPost<Proposal>(`/v1/proposals/${conversionProposal.id}/conversion`, conversion, token);
      setProposals((current) => current.map((item) => (item.id === conversionProposal.id ? updated : item)));
      setConversionProposal(updated);
      setConversionStatus("Next steps saved successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save next steps.");
    }
  }

  function formatMoney(amount: number, curr = "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: curr,
      maximumFractionDigits: 0
    }).format(amount);
  }

  function getTemplateIcon(iconName: string) {
    switch (iconName) {
      case "Code2": return <Code2 className="h-5 w-5 text-blue-500" />;
      case "Palette": return <Palette className="h-5 w-5 text-purple-500" />;
      case "Sparkles": return <Sparkles className="h-5 w-5 text-amber-500" />;
      case "Smartphone": return <Smartphone className="h-5 w-5 text-emerald-500" />;
      case "TrendingUp": return <TrendingUp className="h-5 w-5 text-indigo-500" />;
      case "ShieldCheck": return <ShieldCheck className="h-5 w-5 text-rose-500" />;
      default: return <FileText className="h-5 w-5 text-primary" />;
    }
  }

  return (
    <section className="flex flex-col gap-8 pb-12">
      {/* Header & Primary Action Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="proposals-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Win the work
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Proposals</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Shape the offer, make the next step obvious, and carry accepted work straight into delivery.
          </p>
        </div>

        <button
          data-tour="proposals-create"
          onClick={() => {
            if (billing?.remaining.monthlyDocuments === 0) {
              openUpgrade({ resource: "documents", resourceLabel: "Monthly documents", used: billing.usage.documents, limit: billing.limits.monthlyDocuments ?? 0 });
              return;
            }
            openComposer();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95 shrink-0"
          type="button"
        >
          <Plus className="h-4 w-4" />
          Create Proposal
        </button>
        {billing && <UsageMeter compact label="Documents" used={billing.usage.documents} limit={billing.limits.monthlyDocuments} />}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      {emailStatus ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800" role="status">
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {emailStatus}</span>
          <button type="button" onClick={() => setEmailStatus("")} className="rounded-lg p-1 hover:bg-emerald-100" aria-label="Dismiss email confirmation"><XCircle className="h-4 w-4" /></button>
        </div>
      ) : null}

      {/* KPI Metric Cards */}
      <div className="order-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Proposed Volume</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{analytics.totalCount}</span>
            <span className="text-xs text-muted-foreground">proposals</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total value: {formatMoney(analytics.totalValue)}</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Accepted Revenue</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{formatMoney(analytics.acceptedValue)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="font-semibold text-emerald-600">{analytics.acceptedCount} accepted</span> proposals
          </p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Conversion Rate</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{analytics.winRate}%</span>
            <span className="text-xs font-medium text-emerald-600">close rate</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{analytics.sentCount} sent · {analytics.draftCount} drafts</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending Next Steps</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 group-hover:scale-110 transition-transform">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{acceptedTasks.length}</span>
            <span className="text-xs text-muted-foreground">open tasks</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Proposals ready for project conversion</p>
        </div>
      </div>

      {/* Template Carousel Quick Start */}
      <div className="order-5 space-y-3" data-tour="proposals-templates">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" /> Proposal starting points
            </h3>
            <p className="text-xs text-muted-foreground">Choose a service structure, then tailor scope, responsibilities, and commercial terms.</p>
          </div>
          <button type="button" onClick={() => setShowTemplates((value) => !value)} className="min-h-10 shrink-0 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted">
            {showTemplates ? "Hide templates" : "Browse templates"}
          </button>
        </div>

        {showTemplates ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROPOSAL_TEMPLATES.map((tmpl) => (
            <div
              key={tmpl.id}
              onClick={() => applyTemplate(tmpl)}
              className="group cursor-pointer rounded-2xl border border-border/80 bg-card p-4 hover:border-primary/50 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-xl bg-muted group-hover:bg-primary/10 transition-colors">
                    {getTemplateIcon(tmpl.icon)}
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md">
                    {tmpl.engagementType === "monthly_retainer" ? "Monthly retainer" : tmpl.category}
                  </span>
                </div>
                <h4 className="mt-3 font-bold text-foreground text-sm group-hover:text-primary transition-colors">
                  {tmpl.title}
                </h4>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{tmpl.tagline}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                <span className="text-[11px] font-medium text-muted-foreground">Editable starting point</span>
                <span className="font-semibold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Customize <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div> : null}
      </div>

      {/* Accepted Proposal Conversion Banner Tasks */}
      {acceptedTasks.length > 0 ? (
        <div className="order-1 overflow-hidden rounded-xl bg-[#0B3429] text-[#FFFEF8] shadow-sm">
          <div className="flex flex-col gap-2 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 text-[#D8F06F]" /><span>Won work needs setup</span><span className="rounded-md bg-white/10 px-2 py-0.5 text-xs">{acceptedTasks.length}</span></div><p className="mt-1 text-xs text-[#A8D9BF]">Turn accepted terms into delivery, agreement, and billing records.</p></div>
          </div>
          <div className="divide-y divide-white/10">
            {acceptedTasks.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setConversion(p.conversionSelection ?? defaultConversion);
                  setConversionProposal(p);
                }}
                className="flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D8F06F]"
              >
                <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{p.title}</strong><span className="mt-1 block text-xs text-[#A8D9BF]">{p.contactName || "Client"} · {formatMoney(p.value, p.currency)} · {[!p.conversionSelection?.project && "project", !p.conversionSelection?.contract && "contract", !p.conversionSelection?.invoice && "invoice"].filter(Boolean).join(", ")} remaining</span></span>
                <span className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#D8F06F] px-3 text-xs font-semibold text-[#031713]">Complete setup <ArrowRight className="h-3.5 w-3.5" /></span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Main Content Table Card */}
      <div className="order-2 rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden" data-tour="proposals-table">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-border/60 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search proposals by title or contact email..."
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <XCircle className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-muted-foreground font-medium">
              Showing <span className="font-semibold text-foreground">{filteredProposals.length}</span> of {proposals.length} proposals
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", label: `All (${proposals.length})` },
              { id: "draft", label: `Drafts (${analytics.draftCount})` },
              { id: "sent", label: `Sent (${analytics.sentCount})` },
              { id: "accepted", label: `Accepted (${analytics.acceptedCount})` },
              { id: "declined", label: `Declined (${proposals.filter((p) => p.status === "declined").length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
              <tr>
                <th className="px-5 py-3.5">Proposal Title</th>
                <th className="px-5 py-3.5">Client / Contact</th>
                <th className="px-5 py-3.5">Value</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">E-Signature Certificate</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredProposals.map((proposal) => {
                const link = publicProposalLink(proposal);
                const isCopied = copiedId === proposal.id;

                return (
                  <tr key={proposal.id} className="group hover:bg-muted/30 transition-colors">
                    {/* Proposal Title */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                        {proposal.title}
                      </div>
                      {proposal.templateCategory && (
                        <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full mt-1 inline-block">
                          {proposal.templateCategory}
                        </span>
                      )}
                    </td>

                    {/* Client / Contact */}
                    <td className="px-5 py-4">
                      <div className="font-medium text-foreground text-xs">{proposal.contactName || "Unassigned Client"}</div>
                      {proposal.contactEmail && (
                        <a href={`mailto:${proposal.contactEmail}`} className="text-[11px] text-muted-foreground hover:text-primary">
                          {proposal.contactEmail}
                        </a>
                      )}
                    </td>

                    {/* Value */}
                    <td className="px-5 py-4 font-mono font-bold text-foreground">
                      {formatMoney(proposal.value || 0, proposal.currency || "INR")}
                    </td>

                    {/* Status Badge */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                          proposal.status === "accepted"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800"
                            : proposal.status === "sent"
                            ? "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:border-blue-800"
                            : proposal.status === "declined"
                            ? "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-800"
                            : "bg-neutral-100 text-neutral-700 border border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300"
                        }`}
                      >
                        {proposal.status === "accepted" && <CheckCircle2 className="h-3 w-3" />}
                        {proposal.status === "sent" && <Send className="h-3 w-3" />}
                        {proposal.status === "declined" && <XCircle className="h-3 w-3" />}
                        {proposal.status.replace("_", " ").toUpperCase()}
                      </span>
                    </td>

                    {/* E-Signature Certificate */}
                    <td className="px-5 py-4">
                      {proposal.typedSignature ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200">
                            <FileCheck className="h-3.5 w-3.5" /> E-Signed ({proposal.typedSignature})
                          </span>
                          {proposal.signedAt && (
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(proposal.signedAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      ) : proposal.status === "accepted" ? (
                        <span className="text-xs text-muted-foreground italic">Accepted manually</span>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">Awaiting client signature</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex min-w-[330px] flex-wrap items-center justify-end gap-2">
                        {/* Public Link Share */}
                        {link && (
                          <>
                            <button
                              onClick={() => copyLink(proposal)}
                              aria-label={`Copy public link for ${proposal.title}`}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                              title="Copy Public Client Link"
                            >
                              {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                              {isCopied ? "Copied" : "Copy link"}
                            </button>
                            <a
                              href={link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              title="Open Public Client View"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Open
                            </a>
                          </>
                        )}

                        <button
                          onClick={() => openPdf(proposal)}
                          aria-label={`View / Export PDF for ${proposal.title}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                          title="View / Export Official PDF"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>

                        {proposal.contactEmail && proposal.status !== "accepted" && proposal.status !== "declined" && (
                          <button
                            onClick={() => sendProposalEmail(proposal)}
                            disabled={sendingEmailId === proposal.id}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Send className="h-3.5 w-3.5" /> {sendingEmailId === proposal.id ? "Sending…" : proposal.status === "sent" ? "Send again" : "Send email"}
                          </button>
                        )}
                        <ProposalFollowUpControl proposal={proposal} onChanged={() => { if (token) apiGet<Proposal[]>("/v1/proposals", token).then(setProposals).catch(() => undefined); }} />

                        {proposal.status !== "accepted" && (
                          <button
                            onClick={() => markAccepted(proposal)}
                            className="min-h-10 rounded-lg px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                          >
                            Mark Accepted
                          </button>
                        )}

                        {proposal.status !== "accepted" && proposal.status !== "declined" && (
                          <button
                            onClick={() => openComposer(proposal)}
                            aria-label={`Edit proposal ${proposal.title}`}
                            className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted/50 rounded-lg transition-colors"
                            title="Edit Proposal"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          onClick={() => deleteProposal(proposal.id)}
                          aria-label={`Delete proposal ${proposal.title}`}
                          className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete Proposal"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProposals.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <FileText className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-semibold">No proposals found</p>
                      <p className="text-xs max-w-xs text-muted-foreground">
                        {searchTerm || activeTab !== "all"
                          ? "Try adjusting your search terms or filter tabs."
                          : "Select a template above or click 'Create Proposal' to generate your first proposal."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE PROPOSAL WIZARD MODAL */}
      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center justify-between gap-2 text-xl font-bold text-foreground">
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" /> Create a proposal
              </span>
              <span className="text-xs font-normal text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                Step {wizardStep} of 3
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {wizardStep === 1 && "Select client prospect and customize proposal title."}
              {wizardStep === 2 && "Configure project scope, deliverables, and commercial line items."}
              {wizardStep === 3 && "Set project timeline milestones and payment terms."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={createProposal} className="space-y-6 mt-4">
            {/* Step Indicators */}
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex w-full min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className={`flex items-center gap-1.5 text-xs font-bold rounded-lg px-3 py-1 transition-all ${
                    wizardStep === 1
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="sm:hidden">1. Client</span>
                  <span className="hidden sm:inline">Step 1: Setup &amp; Client</span>
                </button>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className={`flex items-center gap-1.5 text-xs font-bold rounded-lg px-3 py-1 transition-all ${
                    wizardStep === 2
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="sm:hidden">2. Scope</span>
                  <span className="hidden sm:inline">Step 2: Scope &amp; Commercials</span>
                </button>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className={`flex items-center gap-1.5 text-xs font-bold rounded-lg px-3 py-1 transition-all ${
                    wizardStep === 3
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="sm:hidden">3. Terms</span>
                  <span className="hidden sm:inline">Step 3: Timeline &amp; Terms</span>
                </button>
              </div>
            </div>
            {/* STEP 1: Basic Information */}
            {wizardStep === 1 && (
              <div className="space-y-4">
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold text-foreground">What kind of work is this?</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {([
                      ["one_time", "One-time project", "A defined outcome, scope, timeline, and final handoff."],
                      ["monthly_retainer", "Monthly retainer", "Ongoing capacity, recurring fee, service cadence, and cancellation terms."]
                    ] as const).map(([value, label, description]) => (
                      <label key={value} className={`cursor-pointer rounded-xl border p-4 transition-colors ${engagementType === value ? "border-primary bg-primary/5" : "border-border bg-background hover:bg-muted/40"}`}>
                        <span className="flex items-start gap-3">
                          <input type="radio" name="engagementType" value={value} checked={engagementType === value} onChange={() => setEngagementType(value)} className="mt-1" />
                          <span><strong className="block text-sm text-foreground">{label}</strong><span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span></span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">{engagementType === "monthly_retainer" ? "Included capacity / availability" : "Expected time commitment"}</label>
                  <input type="text" value={serviceCommitment} onChange={(e) => setServiceCommitment(e.target.value)} placeholder={engagementType === "monthly_retainer" ? "e.g. Up to 40 hours per month, weekday coverage" : "e.g. 4 weeks from kickoff"} className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>

                {/* Lead Prefill Selector */}
                {leads.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5">
                    <label className="text-xs font-bold text-primary mb-1 block">Import Details from Qualified Lead</label>
                    <select
                      aria-label="Import Details from Qualified Lead"
                      value={sourceLeadId}
                      onChange={(e) => prefillFromLead(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">Select a lead to auto-fill...</option>
                      {leads.map((lead) => (
                        <option key={lead.id} value={lead.id}>
                          {lead.title} — {lead.contactName || lead.sourceName} ({formatMoney(lead.value)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Proposal Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Website Redesign & Branding Proposal"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Client / Contact Name</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(sanitizePersonNameInput(e.target.value))}
                      placeholder="e.g. John Smith"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Client Email Address</label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="e.g. john@client.com"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Client Phone Number</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{7,15}"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(sanitizePhoneInput(e.target.value))}
                      placeholder="e.g. 919876543210"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                  >
                    Next: Scope & Commercials <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Scope & Commercial Line Items */}
            {wizardStep === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Detailed Scope of Work & Deliverables</label>
                  <textarea
                    rows={6}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    placeholder="Describe project objectives, key phases, and deliverables..."
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none font-mono text-xs"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Client responsibilities and dependencies</label>
                    <textarea rows={4} value={clientResponsibilities} onChange={(e) => setClientResponsibilities(e.target.value)} placeholder="Access, content, approvals, feedback turnaround, and named decision-maker." className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-xs" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Revisions and change requests</label>
                    <textarea rows={4} value={revisionPolicy} onChange={(e) => setRevisionPolicy(e.target.value)} placeholder="e.g. Two revision rounds included; work outside scope is quoted separately." className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-xs" />
                  </div>
                </div>

                {/* Commercial Line Items Builder */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">Commercial Deliverables & Pricing</label>
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="text-xs font-semibold text-primary hover:text-primary/80 flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Line Item
                    </button>
                  </div>

                  <div className="space-y-2">
                    {lineItems.map((item, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Deliverable description"
                          value={item.description}
                          onChange={(e) => handleLineItemChange(idx, "description", e.target.value)}
                          className="flex-1 rounded-xl border border-input bg-background px-3 py-1.5 text-sm"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => handleLineItemChange(idx, "quantity", Number(e.target.value))}
                          className="w-16 rounded-xl border border-input bg-background px-3 py-1.5 text-sm text-center"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Price"
                          value={item.unitPrice}
                          onChange={(e) => handleLineItemChange(idx, "unitPrice", Number(e.target.value))}
                          className="w-28 rounded-xl border border-input bg-background px-3 py-1.5 text-sm font-mono"
                        />
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-muted/50 flex items-center justify-between text-xs font-bold">
                    <span>Total Calculated Investment:</span>
                    <span className="font-mono text-sm text-foreground">{formatMoney(computedTotalValue, currency)}</span>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
                  >
                    Next: Timeline & Terms <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Timeline & Payment Terms */}
            {wizardStep === 3 && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="text-xs font-semibold text-foreground mb-1 block">Proposed start date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm" /></div>
                  <div><label className="text-xs font-semibold text-foreground mb-1 block">Proposal valid until</label><input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm" /></div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Project Timeline & Milestones</label>
                  <input
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g. 4 Weeks (Milestone 1: Week 2, Milestone 2: Week 4)"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="text-xs font-semibold text-foreground mb-1 block">Communication and reporting</label><textarea rows={3} value={communicationCadence} onChange={(e) => setCommunicationCadence(e.target.value)} placeholder="e.g. Weekly email update and fortnightly review call." className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-xs" /></div>
                  <div><label className="text-xs font-semibold text-foreground mb-1 block">Cancellation / pause terms</label><textarea rows={3} value={cancellationTerms} onChange={(e) => setCancellationTerms(e.target.value)} placeholder={engagementType === "monthly_retainer" ? "e.g. 30 days' written notice; current month remains payable." : "e.g. Completed work and committed costs remain payable."} className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-xs" /></div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Payment Terms & Deposit Structure</label>
                  <textarea
                    rows={3}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    placeholder="e.g. 50% upfront deposit upon signing. 50% final balance upon launch."
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none text-xs"
                  />
                </div>

                <div className="space-y-3 border-t border-border/60 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold text-foreground">Discovery questions and answers</h4>
                      <p className="mt-0.5 text-xs text-muted-foreground">Record client inputs and decisions that form part of this proposal.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuestions((current) => [...current, { question: "", answer: "" }])}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add answer
                    </button>
                  </div>
                  {questions.map((item, index) => (
                    <div key={index} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-[1fr_1.5fr_auto]">
                      <input
                        aria-label={`Question ${index + 1}`}
                        value={item.question}
                        onChange={(e) => setQuestions((current) => current.map((entry, i) => i === index ? { ...entry, question: e.target.value } : entry))}
                        placeholder="Question asked"
                        className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
                      />
                      <input
                        aria-label={`Answer ${index + 1}`}
                        value={item.answer}
                        onChange={(e) => setQuestions((current) => current.map((entry, i) => i === index ? { ...entry, answer: e.target.value } : entry))}
                        placeholder="Client's answer"
                        className="rounded-lg border border-input bg-background px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        aria-label={`Remove question ${index + 1}`}
                        onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-background hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-2">
                  <h4 className="text-xs font-bold text-foreground">Proposal summary</h4>
                  <div className="text-xs space-y-1 text-muted-foreground">
                    <p><strong className="text-foreground">Title:</strong> {title || "Untitled"}</p>
                    <p><strong className="text-foreground">Client:</strong> {contactName || "Not set"} ({contactEmail || "No email"})</p>
                    <p><strong className="text-foreground">Total Value:</strong> {formatMoney(computedTotalValue, currency)}</p>
                    <p><strong className="text-foreground">Engagement:</strong> {engagementType === "monthly_retainer" ? "Monthly retainer" : "One-time project"}{serviceCommitment ? ` · ${serviceCommitment}` : ""}</p>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProposal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-md"
                  >
                    <CheckCircle2 className="h-4 w-4" /> {isSavingProposal ? "Saving…" : "Save & Generate Proposal"}
                  </button>
                </div>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* CONVERSION SELECTION MODAL */}
      <Dialog open={Boolean(conversionProposal)} onOpenChange={(open) => !open && setConversionProposal(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Layers className="h-5 w-5 text-emerald-600" /> Convert Accepted Proposal
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Choose which next steps to automatically generate for <strong className="text-foreground">{conversionProposal?.title}</strong>:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-border/80 bg-muted/30 cursor-pointer hover:bg-muted/60 transition-colors">
                <input
                  type="checkbox"
                  checked={conversion.project}
                  onChange={() => setConversion((c) => ({ ...c, project: !c.project }))}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-xs font-bold text-foreground">Create Active Project</p>
                  <p className="text-[11px] text-muted-foreground">Pre-fills project tasks and timeline</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-border/80 bg-muted/30 cursor-pointer hover:bg-muted/60 transition-colors">
                <input
                  type="checkbox"
                  checked={conversion.contract}
                  onChange={() => setConversion((c) => ({ ...c, contract: !c.contract }))}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-xs font-bold text-foreground">Prepare Legal Contract</p>
                  <p className="text-[11px] text-muted-foreground">Generates contract draft with scope and terms</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-border/80 bg-muted/30 cursor-pointer hover:bg-muted/60 transition-colors">
                <input
                  type="checkbox"
                  checked={conversion.invoice}
                  onChange={() => setConversion((c) => ({ ...c, invoice: !c.invoice }))}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                />
                <div>
                  <p className="text-xs font-bold text-foreground">Generate Deposit Invoice</p>
                  <p className="text-[11px] text-muted-foreground">Creates invoice draft matching proposal line items</p>
                </div>
              </label>
            </div>

            {conversionStatus ? <p className="text-xs font-semibold text-emerald-600 text-center">{conversionStatus}</p> : null}

            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setConversionProposal(null)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Close
              </button>
              <button
                type="button"
                onClick={saveConversion}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 shadow-sm"
              >
                Execute Conversion
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* DOCUMENT PDF MODAL */}
      <DocumentPdfModal
        open={!!pdfModalData}
        onOpenChange={(open) => !open && setPdfModalData(null)}
        type="proposal"
        data={pdfModalData}
      />
    </section>
  );
}
