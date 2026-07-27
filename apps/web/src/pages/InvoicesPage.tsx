import type { CreateInvoice, Invoice, InvoiceSettings, Project, Contract, Proposal } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { UsageMeter } from "../components/billing/UsageMeter";
import { isEntitlementError, isQuotaError } from "../lib/apiClient";
import { apiGet, apiPatch, apiPost, apiDelete } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { blockNonNumericKeystrokes, isValidEmail, sanitizePersonNameInput } from "../lib/inputValidation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "../components/ui/sheet";
import { DocumentPdfModal } from "../components/pdf/DocumentPdfModal";
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  DollarSign,
  Send,
  Eye,
  Download,
  Trash2,
  Building2,
  CreditCard,
  Calendar,
  User,
  Mail,
  Receipt,
  Sparkles,
  Copy,
  FolderKanban,
  FileCode,
  ArrowUpRight,
  XCircle,
  Edit3
} from "lucide-react";

const emptySettings: InvoiceSettings = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  address: "",
  legalName: "",
  worksSolo: false,
  currency: "INR",
  invoicePrefix: "INV",
  defaultDueDays: 7,
  defaultNotes: "",
  paymentMethods: [],
  taxRates: [],
  meetingBookingEnabled: false,
  meetingAvailability: []
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(start: string, days: number) {
  const date = new Date(`${start}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatCurrency(amount: number, currency = "INR") {
  return `${currency} ${amount.toLocaleString("en-IN")}`;
}

const INVOICES_PAGE_SNAPSHOT_NAME = "invoices-page-v2";
const invoiceDraftKey = (scope: string | null) => scope ? `centralee:explore-draft:invoice:${scope}` : null;

interface LineItemDraft {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  sourceProposalLineItemId?: string;
}

export function InvoicesPage() {
  const { token, session } = useAuth();
  const { context: billing, openUpgrade } = useBilling();
  const signaturesEnabled = billing?.entitlements.digitalSignatures === true;
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  
  // Data State
  const [settings, setSettings] = useState<InvoiceSettings>(emptySettings);
  const [projects, setProjects] = useState<Project[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "sent" | "paid" | "overdue">("all");

  // Modal Creator State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [linkedMode, setLinkedMode] = useState<CreateInvoice["linkedMode"]>("standalone");
  const [projectId, setProjectId] = useState("");
  const [contractId, setContractId] = useState("");
  const [proposalId, setProposalId] = useState("");
  const [invoiceCurrency, setInvoiceCurrency] = useState("INR");
  const [recipientName, setRecipientName] = useState("");
  const [recipientCompany, setRecipientCompany] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState(addDays(today(), 7));
  const [recurrence, setRecurrence] = useState<"none" | "monthly" | "quarterly" | "annual">("none");
  const [nextIssueDate, setNextIssueDate] = useState(addDays(today(), 30));
  const [notes, setNotes] = useState("");
  const [selectedPaymentMethodIds, setSelectedPaymentMethodIds] = useState<string[]>([]);
  const [selectedTaxRateId, setSelectedTaxRateId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Split Payments state
  const [isSplitPaymentsEnabled, setIsSplitPaymentsEnabled] = useState(false);
  const [paymentPartsDraft, setPaymentPartsDraft] = useState<Array<{ id: string; title: string; amount: string; dueDate: string }>>([]);

  // Line Items inside Modal
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([
    { id: "1", description: "Design & Development Retainer", quantity: 1, unitPrice: 25000 }
  ]);

  // Inspector Sheet State
  const [inspectedInvoice, setInspectedInvoice] = useState<Invoice | null>(null);

  // PDF Viewer State
  const [pdfModalData, setPdfModalData] = useState<Invoice | null>(null);

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ settings: InvoiceSettings; invoices: Invoice[]; projects: Project[]; contracts?: Contract[]; proposals?: Proposal[] }>(
      snapshotScope,
      INVOICES_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "invoices" in input ? { success: true, data: input as any } : { success: false }) }
    );
    if (cached) {
      setSettings(cached.settings);
      setInvoices(cached.invoices);
      setProjects(cached.projects);
      if (cached.contracts) setContracts(cached.contracts);
      if (cached.proposals) setProposals(cached.proposals);
    }

    // 2. Silent background revalidation
    Promise.all([
      apiGet<InvoiceSettings>("/v1/settings", token),
      apiGet<Invoice[]>("/v1/invoices", token),
      apiGet<Project[]>("/v1/projects", token),
      signaturesEnabled ? apiGet<Contract[]>("/v1/contracts", token) : Promise.resolve([]),
      apiGet<Proposal[]>("/v1/proposals", token).catch(() => [])
    ])
      .then(([nextSettings, nextInvoices, nextProjects, nextContracts, nextProposals]) => {
        const normalizedSettings = {
          ...emptySettings,
          ...nextSettings,
          paymentMethods: nextSettings.paymentMethods ?? [],
          taxRates: nextSettings.taxRates ?? []
        };

        setSettings(normalizedSettings);
        setInvoices(nextInvoices);
        setProjects(nextProjects);
        setContracts(nextContracts);
        setProposals(nextProposals);
        setInvoiceCurrency(normalizedSettings.currency);
        setDueDate(addDays(today(), normalizedSettings.defaultDueDays));
        setNotes(normalizedSettings.defaultNotes ?? "");
        
        saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
          settings: normalizedSettings,
          invoices: nextInvoices,
          projects: nextProjects,
          contracts: nextContracts,
          proposals: nextProposals
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load invoices."));
  }, [signaturesEnabled, snapshotScope, token]);

  // KPI Calculations
  const metrics = useMemo(() => {
    const draftInvoices = invoices.filter((i) => i.status === "draft");
    const sentInvoices = invoices.filter((i) => i.status === "sent");
    const paidInvoices = invoices.filter((i) => i.status === "paid");
    const overdueInvoices = invoices.filter((i) => i.status === "overdue");

    const totalInvoiced = invoices.reduce((sum, i) => sum + (i.total || 0), 0);
    const totalPaid = paidInvoices.reduce((sum, i) => sum + (i.total || 0), 0);
    const totalOutstanding = [...sentInvoices, ...overdueInvoices].reduce((sum, i) => sum + (i.total || 0), 0);
    const totalDraft = draftInvoices.reduce((sum, i) => sum + (i.total || 0), 0);

    return {
      draftCount: draftInvoices.length,
      sentCount: sentInvoices.length,
      paidCount: paidInvoices.length,
      overdueCount: overdueInvoices.length,
      totalInvoiced,
      totalPaid,
      totalOutstanding,
      totalDraft
    };
  }, [invoices]);

  // Filtered List
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // Status filter
      if (statusFilter !== "all" && inv.status !== statusFilter) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const numMatch = inv.invoiceNumber.toLowerCase().includes(q);
        const nameMatch = inv.recipientSnapshot.name.toLowerCase().includes(q);
        const companyMatch = inv.recipientSnapshot.companyName?.toLowerCase().includes(q) ?? false;
        const emailMatch = inv.recipientSnapshot.email?.toLowerCase().includes(q) ?? false;
        return numMatch || nameMatch || companyMatch || emailMatch;
      }
      return true;
    });
  }, [invoices, statusFilter, searchQuery]);

  // Line Item Helper Functions
  function addLineItem() {
    setLineItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), description: "", quantity: 1, unitPrice: 0 }
    ]);
  }

  function removeLineItem(id: string) {
    if (lineItems.length <= 1) return;
    if (!window.confirm("Are you sure you want to delete this?")) return;
    setLineItems((prev) => prev.filter((item) => item.id !== id));
  }

  function updateLineItem(id: string, field: keyof LineItemDraft, value: any) {
    setLineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  // Calculated Totals inside Modal
  const subtotal = useMemo(() => {
    return lineItems.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
  }, [lineItems]);

  const selectedTaxRate = useMemo(() => {
    return settings.taxRates.find((t) => t.id === selectedTaxRateId);
  }, [settings.taxRates, selectedTaxRateId]);

  const taxTotal = useMemo(() => {
    if (!selectedTaxRate) return 0;
    return (subtotal * (selectedTaxRate.rate || 0)) / 100;
  }, [subtotal, selectedTaxRate]);

  const finalTotal = subtotal + taxTotal;
  const acceptedProposals = useMemo(() => proposals.filter((proposal) => proposal.status === "accepted"), [proposals]);

  function togglePaymentMethod(id: string) {
    setSelectedPaymentMethodIds((current) =>
      current.includes(id) ? current.filter((mId) => mId !== id) : [...current, id]
    );
  }

  function updateIssueDate(nextIssueDate: string) {
    setIssueDate(nextIssueDate);
    setDueDate(addDays(nextIssueDate, settings.defaultDueDays));
  }

  function openComposer(invoiceToEdit?: Invoice) {
    if (invoiceToEdit) {
      setEditingId(invoiceToEdit.id);
      setLinkedMode(invoiceToEdit.proposalId ? "proposal" : invoiceToEdit.contractId ? "project_and_contract" : invoiceToEdit.projectId ? "project" : "standalone");
      setProjectId(invoiceToEdit.projectId || "");
      setContractId(invoiceToEdit.contractId || "");
      setProposalId(invoiceToEdit.proposalId || "");
      setInvoiceCurrency(invoiceToEdit.currency);
      setRecipientName(invoiceToEdit.recipientSnapshot.name);
      setRecipientCompany(invoiceToEdit.recipientSnapshot.companyName || "");
      setRecipientEmail(invoiceToEdit.recipientSnapshot.email || "");
      setLineItems(invoiceToEdit.lineItems.map(li => ({ ...li, id: crypto.randomUUID() })));
      setIssueDate(invoiceToEdit.issueDate);
      setDueDate(invoiceToEdit.dueDate);
      setRecurrence(invoiceToEdit.recurrence);
      setNextIssueDate(invoiceToEdit.nextIssueDate || addDays(invoiceToEdit.issueDate, 30));
      setNotes(invoiceToEdit.notes || "");
      setSelectedPaymentMethodIds(invoiceToEdit.paymentMethodsSnapshot.map(pm => pm.id));
    } else {
      setEditingId(null);
      setLinkedMode("standalone");
      setRecipientName("");
      setRecipientCompany("");
      setRecipientEmail("");
      setLineItems([{ id: "1", description: "Design & Development Retainer", quantity: 1, unitPrice: 25000 }]);
      setProjectId("");
      setContractId("");
      setProposalId("");
      setInvoiceCurrency(settings.currency);
      setNotes(settings.defaultNotes ?? "");
      setSelectedPaymentMethodIds([]);
      setRecurrence("none");
      setNextIssueDate(addDays(today(), 30));
    }
    setIsCreateModalOpen(true);
  }

  function importProposal(nextProposalId: string) {
    setProposalId(nextProposalId);
    const proposal = proposals.find((item) => item.id === nextProposalId);
    if (!proposal) return;
    setRecipientName(proposal.contactName || "");
    setRecipientEmail(proposal.contactEmail || "");
    setInvoiceCurrency(proposal.currency);
    setProjectId(proposal.projectId || "");
    const relatedContract = contracts.find((contract) => contract.proposalId === proposal.id);
    setContractId(relatedContract?.id || "");
    const proposalLines = proposal.lineItems.length ? proposal.lineItems : [{
      id: `proposal_value_${proposal.id}`,
      description: proposal.title,
      quantity: 1,
      unitPrice: proposal.value
    }];
    setLineItems(proposalLines.map((item) => ({
      id: crypto.randomUUID(),
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      sourceProposalLineItemId: item.id
    })));
    setNotes([proposal.terms, proposal.timeline ? `Timeline: ${proposal.timeline}` : ""].filter(Boolean).join("\n\n"));
  }

  async function deleteInvoice(id: string) {
    if (!token) return;
    if (!window.confirm("Are you sure you want to delete this invoice?")) return;
    try {
      await apiDelete(`/v1/invoices/${id}`, token);
      const updatedInvoices = invoices.filter(i => i.id !== id);
      setInvoices(updatedInvoices);
      saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
        settings,
        invoices: updatedInvoices,
        projects,
        contracts,
        proposals
      });
      setStatusMessage("Invoice deleted successfully.");
      setTimeout(() => setStatusMessage(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete invoice.");
    }
  }

  async function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    if (!recipientName.trim()) {
      setError("Recipient name is required.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    const chosenMethods = settings.paymentMethods.filter((method) =>
      selectedPaymentMethodIds.includes(method.id)
    );

    const formattedLineItems = lineItems.map((item) => ({
      description: item.description || "Service Item",
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
      total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
      sourceProposalLineItemId: item.sourceProposalLineItemId
    }));

    let formattedParts: any[] = [];
    if (isSplitPaymentsEnabled) {
      const partsSum = paymentPartsDraft.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      if (Math.abs(partsSum - finalTotal) > 0.01) {
        setError(`The sum of payment parts (${partsSum.toLocaleString()}) must equal the total invoice amount (${finalTotal.toLocaleString()}).`);
        setIsSubmitting(false);
        return;
      }
      formattedParts = paymentPartsDraft.map((p) => ({
        id: p.id || crypto.randomUUID(),
        title: p.title || "Installment",
        amount: Number(p.amount),
        dueDate: p.dueDate || dueDate,
        status: "pending"
      }));
    }

    const payload: any = {
      status: editingId ? undefined : "draft",
      linkedMode,
      ...(proposalId ? { proposalId } : {}),
      ...(projectId ? { projectId } : {}),
      ...(contractId ? { contractId } : {}),
      issueDate,
      dueDate,
      recurrence,
      recurringActive: recurrence !== "none",
      ...(recurrence !== "none" ? { nextIssueDate } : {}),
      currency: invoiceCurrency,
      lineItems: formattedLineItems,
      subtotal,
      taxTotal,
      discountTotal: 0,
      total: finalTotal,
      notes: notes || settings.defaultNotes,
      selectedPaymentMethodIds,
      paymentParts: formattedParts,
      recipientSnapshot: {
        name: recipientName,
        companyName: recipientCompany || undefined,
        email: recipientEmail || undefined
      },
      senderSnapshot: {
        name: settings.contactName || settings.businessName || "Centralee workspace",
        companyName: settings.businessName || undefined,
        email: settings.email || undefined,
        phone: settings.phone || undefined,
        address: settings.address || undefined
      },
      paymentMethodsSnapshot: chosenMethods,
      defaultsSnapshot: {
        invoicePrefix: settings.invoicePrefix,
        defaultDueDays: settings.defaultDueDays,
        defaultNotes: settings.defaultNotes || undefined,
        taxRates: settings.taxRates
      }
    };

    if (billing?.status === "exploring") {
      const key = invoiceDraftKey(snapshotScope);
      if (key) localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), payload }));
    }

    try {
      let created;
      if (editingId) {
        created = await apiPatch<Invoice>(`/v1/invoices/${editingId}`, payload, token);
      } else {
        created = await apiPost<Invoice>("/v1/invoices", payload, token);
      }
      
      const updatedInvoices = editingId 
        ? invoices.map(i => i.id === editingId ? created : i)
        : [created, ...invoices];
        
      setInvoices(updatedInvoices);
      saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
        settings,
        invoices: updatedInvoices,
        projects,
        contracts,
        proposals
      });

      setIsCreateModalOpen(false);
      const draftKey = invoiceDraftKey(snapshotScope);
      if (draftKey) localStorage.removeItem(draftKey);
      setStatusMessage(editingId ? "Invoice updated successfully." : "Invoice created successfully as Draft.");
      setTimeout(() => setStatusMessage(""), 4000);
    } catch (err) {
      if (isEntitlementError(err)) {
        openUpgrade({ featureLabel: err.message });
        return;
      }
      if (isQuotaError(err)) {
        openUpgrade({ resource: String(err.details?.resource ?? "documents"), resourceLabel: "Monthly documents", used: Number(err.details?.used ?? 0), limit: Number(err.details?.limit ?? 0), resetsAt: typeof err.details?.resetsAt === "string" ? err.details.resetsAt : null });
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save invoice.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateInvoiceStatus(invoiceId: string, nextStatus: "sent" | "paid" | "draft") {
    if (!token) return;
    if (nextStatus === "sent" && billing?.limits.monthlyClientEmails === 0) {
      openUpgrade({ featureLabel: "Client email delivery" });
      return;
    }
    try {
      const updated = await apiPatch<Invoice>(`/v1/invoices/${invoiceId}`, { status: nextStatus }, token);
      const updatedList = invoices.map((inv) => (inv.id === invoiceId ? updated : inv));
      setInvoices(updatedList);
      if (inspectedInvoice?.id === invoiceId) {
        setInspectedInvoice(updated);
      }
      saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
        settings,
        invoices: updatedList,
        projects,
        contracts,
        proposals
      });
      setStatusMessage(
        nextStatus === "sent"
          ? `Invoice ${updated.invoiceNumber} marked as SENT (email dispatched).`
          : `Invoice ${updated.invoiceNumber} marked as ${nextStatus.toUpperCase()}.`
      );
      setTimeout(() => setStatusMessage(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    }
  }

  return (
    <section className="space-y-6">
      {/* EXECUTIVE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5" data-tour="invoices-header">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-bold tracking-wider text-blue-600 uppercase">
            <Receipt className="h-3.5 w-3.5" /> Get paid
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-foreground">Invoices</h2>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
            Send polished invoices, follow what is outstanding, and keep cash flow visible.
          </p>
        </div>

        <button
          data-tour="invoices-create"
          onClick={() => {
            if (billing?.remaining.monthlyDocuments === 0) {
              openUpgrade({ resource: "documents", resourceLabel: "Monthly documents", used: billing.usage.documents, limit: billing.limits.monthlyDocuments ?? 0 });
              return;
            }
            setError("");
            openComposer();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Issue New Invoice
        </button>
        {billing && <UsageMeter compact label="Documents" used={billing.usage.documents} limit={billing.limits.monthlyDocuments} />}
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {statusMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {/* KPI METRICS MATRIX */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Invoiced</span>
            <div className="h-8 w-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-foreground">{formatCurrency(metrics.totalInvoiced, settings.currency)}</p>
          <p className="text-[11px] text-muted-foreground">{invoices.length} total generated invoices</p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Collected Revenue</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-emerald-600">{formatCurrency(metrics.totalPaid, settings.currency)}</p>
          <p className="text-[11px] text-muted-foreground">{metrics.paidCount} paid invoices</p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Outstanding / Pending</span>
            <div className="h-8 w-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-amber-600">{formatCurrency(metrics.totalOutstanding, settings.currency)}</p>
          <p className="text-[11px] text-muted-foreground">
            {metrics.sentCount} sent, {metrics.overdueCount} overdue
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Unissued Drafts</span>
            <div className="h-8 w-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xl font-bold text-foreground">{formatCurrency(metrics.totalDraft, settings.currency)}</p>
          <p className="text-[11px] text-muted-foreground">{metrics.draftCount} draft invoices pending send</p>
        </div>
      </div>

      {/* SEARCH & STATUS FILTER TOOLBAR */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" data-tour="invoices-toolbar">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "All Invoices", count: invoices.length },
            { id: "draft", label: "Drafts", count: metrics.draftCount },
            { id: "sent", label: "Sent", count: metrics.sentCount },
            { id: "paid", label: "Paid", count: metrics.paidCount },
            { id: "overdue", label: "Overdue", count: metrics.overdueCount }
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id as any)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === pill.id
                  ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span>{pill.label}</span>
              <span className="rounded-full bg-background/20 px-1.5 py-0.2 text-[10px]">
                {pill.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice #, client, email..."
            className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* INVOICES DATA TABLE */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden" data-tour="invoices-table">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-border/60 bg-muted/30 font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Invoice Number</th>
                <th className="px-4 py-3">Origin / Linked To</th>
                <th className="px-4 py-3">Recipient Details</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredInvoices.map((invoice) => {
                const isOverdue = invoice.status === "overdue";
                const isPaid = invoice.status === "paid";
                const isSent = invoice.status === "sent";

                return (
                  <tr key={invoice.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span>{invoice.invoiceNumber}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-muted-foreground">
                      {invoice.projectId ? (
                        <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                          <FolderKanban className="h-3.5 w-3.5" /> Project Linked
                        </span>
                      ) : invoice.contractId ? (
                        <span className="inline-flex items-center gap-1 text-purple-600 font-medium">
                          <FileCode className="h-3.5 w-3.5" /> Contract Linked
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Standalone</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-foreground">
                        {invoice.recipientSnapshot.companyName || invoice.recipientSnapshot.name}
                      </div>
                      {invoice.recipientSnapshot.companyName && (
                        <div className="text-[11px] text-muted-foreground">
                          Attn: {invoice.recipientSnapshot.name}
                        </div>
                      )}
                      {invoice.recipientSnapshot.email && (
                        <div className="text-[11px] text-muted-foreground">
                          {invoice.recipientSnapshot.email}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{invoice.dueDate}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-mono font-bold text-foreground">
                      {formatCurrency(invoice.total, invoice.currency)}
                    </td>

                    <td className="px-4 py-3.5">
                      {isPaid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                          <CheckCircle2 className="h-3 w-3" /> Paid
                        </span>
                      ) : isSent ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-600">
                          <Clock className="h-3 w-3" /> Sent
                        </span>
                      ) : isOverdue ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
                          <AlertCircle className="h-3 w-3" /> Overdue
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                          <FileText className="h-3 w-3" /> Draft
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setInspectedInvoice(invoice)}
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                          title="Inspect Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => setPdfModalData(invoice)}
                          className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg"
                          title="View / Export PDF"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        
                        {invoice.status === "draft" && (
                          <button
                            onClick={() => openComposer(invoice)}
                            className="p-1.5 text-muted-foreground hover:text-primary transition-colors bg-muted/30 hover:bg-muted/80 rounded-lg"
                            title="Edit Invoice"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        
                        <button
                          onClick={() => deleteInvoice(invoice.id)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 transition-colors bg-muted/30 hover:bg-rose-500/10 rounded-lg"
                          title="Delete Invoice"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                        {invoice.status === "draft" && (
                          <button
                            onClick={() => updateInvoiceStatus(invoice.id, "sent")}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                            title="Send invoice via email"
                          >
                            <Send className="h-3 w-3" /> Send
                          </button>
                        )}

                        {(invoice.status === "draft" || invoice.status === "sent" || invoice.status === "overdue") && (
                          <button
                            onClick={() => updateInvoiceStatus(invoice.id, "paid")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            title="Mark invoice as Paid"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-xs text-muted-foreground">
                    No invoices found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE INVOICE MODAL STUDIO */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-3xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" /> Create an invoice
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Configure billing snapshots, specify line items, apply tax rates, and select collection methods.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={createInvoice} className="space-y-5 mt-2 text-xs">
            {/* LINKED MODE & ORIGIN SELECTOR */}
            <div className="space-y-2">
              <label className="font-semibold text-foreground block">Invoice Mode / Origin</label>
              <div className="grid gap-2 sm:grid-cols-5">
                {[
                  { id: "standalone", label: "Standalone" },
                  { id: "proposal", label: "From Proposal" },
                  { id: "project", label: "From Project" },
                  { id: "contract", label: "From Contract" },
                  { id: "project_and_contract", label: "Both" }
                ].map((mode) => (
                  <button
                    type="button"
                    key={mode.id}
                    onClick={() => setLinkedMode(mode.id as any)}
                    className={`rounded-xl border p-2.5 text-center font-semibold transition-colors ${
                      linkedMode === mode.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* CONDITIONAL PROJECT / CONTRACT SELECTORS */}
            <div className="grid gap-3 sm:grid-cols-2">
              {linkedMode === "proposal" && (
                <div className="sm:col-span-2">
                  <label className="font-semibold text-foreground mb-1 block">Accepted proposal *</label>
                  <select
                    required
                    value={proposalId}
                    onChange={(event) => importProposal(event.target.value)}
                    className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                  >
                    <option value="">Choose accepted proposal...</option>
                    {acceptedProposals.map((proposal) => {
                      const alreadyInvoiced = invoices.filter((invoice) => invoice.proposalId === proposal.id && invoice.status !== "void").reduce((sum, invoice) => sum + invoice.total, 0);
                      return <option key={proposal.id} value={proposal.id}>{proposal.title} · {formatCurrency(proposal.value, proposal.currency)}{alreadyInvoiced > 0 ? ` · ${formatCurrency(Math.max(proposal.value - alreadyInvoiced, 0), proposal.currency)} unbilled` : ""}</option>;
                    })}
                  </select>
                  <p className="mt-1 text-[11px] text-muted-foreground">Imports the client and every accepted pricing line while preserving proposal linkage.</p>
                </div>
              )}
              {(linkedMode === "project" || linkedMode === "project_and_contract") && (
                <div>
                  <label className="font-semibold text-foreground mb-1 block">Select Project *</label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  >
                    <option value="">Choose Project...</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.currency} {p.worth})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(linkedMode === "contract" || linkedMode === "project_and_contract") && (
                <div>
                  <label className="font-semibold text-foreground mb-1 block">Contract ID / Reference *</label>
                  <select
                    value={contractId}
                    onChange={(e) => setContractId(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  >
                    <option value="">Select Contract...</option>
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid gap-3 rounded-xl border border-border/60 bg-muted/20 p-4 sm:grid-cols-2">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Recurring invoice</label>
                <select value={recurrence} onChange={(event) => setRecurrence(event.target.value as typeof recurrence)} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground">
                  <option value="none">One-time invoice</option>
                  <option value="monthly">Every month</option>
                  <option value="quarterly">Every quarter</option>
                  <option value="annual">Every year</option>
                </select>
                <p className="mt-1 text-[10px] text-muted-foreground">Operational, Pro, and Founder plans create the next draft automatically.</p>
              </div>
              {recurrence !== "none" && (
                <div>
                  <label className="font-semibold text-foreground mb-1 block">Next invoice date</label>
                  <input type="date" required value={nextIssueDate} min={issueDate} onChange={(event) => setNextIssueDate(event.target.value)} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground" />
                </div>
              )}
            </div>

            {/* RECIPIENT DETAILS */}
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <User className="h-4 w-4 text-blue-600" /> Recipient Billing Information
              </h4>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-semibold text-muted-foreground mb-1 block">Recipient Name *</label>
                  <input
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(sanitizePersonNameInput(e.target.value))}
                    minLength={2}
                    placeholder="e.g. Sarah Connor"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                </div>

                <div>
                  <label className="font-semibold text-muted-foreground mb-1 block">Company Name</label>
                  <input
                    value={recipientCompany}
                    onChange={(e) => setRecipientCompany(e.target.value)}
                    placeholder="e.g. Cyberdyne Systems"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                </div>

                <div>
                  <label className="font-semibold text-muted-foreground mb-1 block">Billing Email</label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="sarah@cyberdyne.com"
                    className={`w-full rounded-xl border bg-background px-3 py-2 text-xs text-foreground ${
                      recipientEmail && !isValidEmail(recipientEmail)
                        ? "border-rose-300 focus:ring-rose-500/20"
                        : "border-input"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* DATES & DUE DAY PRESETS */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Issue Date</label>
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => updateIssueDate(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground mb-1 flex items-center justify-between">
                  <span>Due Date</span>
                  <span className="text-[10px] text-muted-foreground">Quick Presets:</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => setDueDate(addDays(issueDate, 7))}
                    className="rounded-xl border border-border px-2 py-1 text-[10px] font-semibold hover:bg-muted"
                  >
                    +7D
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueDate(addDays(issueDate, 15))}
                    className="rounded-xl border border-border px-2 py-1 text-[10px] font-semibold hover:bg-muted"
                  >
                    +15D
                  </button>
                </div>
              </div>
            </div>

            {/* MULTI-LINE ITEMS TABLE */}
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <Receipt className="h-4 w-4 text-emerald-600" /> Line Items ({lineItems.length})
                </h4>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="inline-flex items-center gap-1 rounded-lg bg-background border border-border px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Line Item
                </button>
              </div>

              <div className="space-y-2">
                {lineItems.map((item) => (
                  <div key={item.id} className="grid gap-2 sm:grid-cols-12 items-center p-2.5 rounded-xl border border-border/60 bg-card">
                    <div className="sm:col-span-6">
                      <input
                        value={item.description}
                        onChange={(e) => updateLineItem(item.id, "description", e.target.value)}
                        placeholder="Item / Service description"
                        className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min="1"
                        onKeyDown={blockNonNumericKeystrokes}
                        value={item.quantity}
                        onChange={(e) => updateLineItem(item.id, "quantity", Number(e.target.value) || 1)}
                        placeholder="Qty"
                        className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        onKeyDown={blockNonNumericKeystrokes}
                        value={item.unitPrice}
                        onChange={(e) => updateLineItem(item.id, "unitPrice", Number(e.target.value) || 0)}
                        placeholder="Price"
                        className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs text-foreground"
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      {lineItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLineItem(item.id)}
                          className="p-1 text-rose-600 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tax Rate Selection */}
              {settings.taxRates.length > 0 && (
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <span className="font-semibold text-muted-foreground">Apply Configured Tax Rate:</span>
                  <select
                    value={selectedTaxRateId}
                    onChange={(e) => setSelectedTaxRateId(e.target.value)}
                    className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
                  >
                    <option value="">No Tax (0%)</option>
                    {settings.taxRates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({t.rate}%)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* PAYMENT COLLECTION METHODS PREVIEW */}
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-2">
              <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-emerald-600" /> Select Visible Payment Channels
              </h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {settings.paymentMethods.map((method) => (
                  <label key={method.id} className="flex items-center gap-2.5 p-2 rounded-xl border border-border bg-card cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPaymentMethodIds.includes(method.id)}
                      onChange={() => togglePaymentMethod(method.id)}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                    />
                    <div>
                      <span className="font-semibold text-foreground block">{method.label}</span>
                      <span className="text-[10px] text-muted-foreground">{method.details}</span>
                    </div>
                  </label>
                ))}
                {settings.paymentMethods.length === 0 && (
                  <p className="text-[11px] text-muted-foreground py-1">
                    No payment methods configured in Settings. (Go to Settings to add UPI, Bank Account, or PayPal).
                  </p>
                )}
              </div>
            </div>

            {/* LIVE FINANCIAL CALCULATION SUMMARY */}
            <div className="rounded-xl border border-border/80 bg-primary/5 p-4 space-y-2">
              <div className="flex justify-between font-medium text-muted-foreground">
                <span>Subtotal ({lineItems.length} line items)</span>
                <span>{formatCurrency(subtotal, invoiceCurrency)}</span>
              </div>
              {selectedTaxRate && (
                <div className="flex justify-between font-medium text-muted-foreground">
                  <span>{selectedTaxRate.label} ({selectedTaxRate.rate}%)</span>
                  <span>+ {formatCurrency(taxTotal, invoiceCurrency)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-foreground border-t border-border/60 pt-2">
                <span>Total Invoice Amount</span>
                <span className="text-emerald-600 font-mono">{formatCurrency(finalTotal, invoiceCurrency)}</span>
              </div>
            </div>

            {/* SPLIT PAYMENTS / INSTALLMENTS CONFIGURATOR */}
            <div className="rounded-xl border border-border/60 bg-muted/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="enableSplitPayments"
                    checked={isSplitPaymentsEnabled}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      setIsSplitPaymentsEnabled(enabled);
                      if (enabled && paymentPartsDraft.length === 0) {
                        const half = Math.round(finalTotal / 2);
                        setPaymentPartsDraft([
                          { id: crypto.randomUUID(), title: "Installment 1", amount: String(half), dueDate: dueDate },
                          { id: crypto.randomUUID(), title: "Installment 2", amount: String(finalTotal - half), dueDate: dueDate }
                        ]);
                      }
                    }}
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                  <label htmlFor="enableSplitPayments" className="font-bold text-xs text-foreground cursor-pointer">
                    Enable Split Payments / Installments (Payment in Parts)
                  </label>
                </div>

                {isSplitPaymentsEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      if (paymentPartsDraft.length > 0) {
                        const count = paymentPartsDraft.length;
                        const share = Math.floor(finalTotal / count);
                        const updated = paymentPartsDraft.map((p, idx) => ({
                          ...p,
                          amount: String(idx === count - 1 ? finalTotal - (share * (count - 1)) : share)
                        }));
                        setPaymentPartsDraft(updated);
                      }
                    }}
                    className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded hover:bg-primary/20 transition-all"
                  >
                    Equally Split
                  </button>
                )}
              </div>

              {isSplitPaymentsEnabled && (
                <div className="space-y-2 pt-2 border-t border-border/60">
                  {paymentPartsDraft.map((part, index) => (
                    <div key={part.id} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-background p-2.5 rounded-xl border border-border/60">
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground block mb-0.5">Part Label</label>
                        <input
                          type="text"
                          value={part.title}
                          onChange={(e) => {
                            const updated = paymentPartsDraft.map((p) => p.id === part.id ? { ...p, title: e.target.value } : p);
                            setPaymentPartsDraft(updated);
                          }}
                          placeholder={`Installment ${index + 1}`}
                          className="w-full rounded-lg border border-input bg-background px-2.5 py-1 text-xs text-foreground font-medium"
                        />
                      </div>

                      <div className="w-28">
                        <label className="text-[10px] text-muted-foreground block mb-0.5">Amount ({invoiceCurrency})</label>
                        <input
                          type="number"
                          value={part.amount}
                          onChange={(e) => {
                            const updated = paymentPartsDraft.map((p) => p.id === part.id ? { ...p, amount: e.target.value } : p);
                            setPaymentPartsDraft(updated);
                          }}
                          className="w-full rounded-lg border border-input bg-background px-2.5 py-1 text-xs text-foreground font-mono font-bold text-emerald-600"
                        />
                      </div>

                      <div className="w-36">
                        <label className="text-[10px] text-muted-foreground block mb-0.5">Due Date</label>
                        <input
                          type="date"
                          value={part.dueDate}
                          onChange={(e) => {
                            const updated = paymentPartsDraft.map((p) => p.id === part.id ? { ...p, dueDate: e.target.value } : p);
                            setPaymentPartsDraft(updated);
                          }}
                          className="w-full rounded-lg border border-input bg-background px-2.5 py-1 text-xs text-foreground"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setPaymentPartsDraft((prev) => prev.filter((p) => p.id !== part.id));
                        }}
                        disabled={paymentPartsDraft.length <= 1}
                        className="self-end sm:self-center p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-30"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = finalTotal - paymentPartsDraft.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                        setPaymentPartsDraft((prev) => [
                          ...prev,
                          { id: crypto.randomUUID(), title: `Installment ${prev.length + 1}`, amount: String(remaining > 0 ? remaining : 0), dueDate: dueDate }
                        ]);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-border/80 bg-background hover:bg-muted px-3 py-1.5 text-[11px] font-semibold text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Payment Part
                    </button>

                    <div className="text-right">
                      <span className="text-[10px] font-medium text-muted-foreground">
                        Total Allocated:{" "}
                      </span>
                      <span className={`font-mono font-bold text-xs ${
                        Math.abs(paymentPartsDraft.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) - finalTotal) < 0.01
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}>
                        {formatCurrency(paymentPartsDraft.reduce((sum, p) => sum + (Number(p.amount) || 0), 0), invoiceCurrency)}
                      </span>
                      <span className="text-[10px] text-muted-foreground"> / {formatCurrency(finalTotal, invoiceCurrency)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* INVOICE NOTES */}
            <div>
              <label className="font-semibold text-foreground mb-1 block">Invoice Terms & Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Payment terms, bank details, or additional notes..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
              />
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <Button
                type="submit"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                {!isSubmitting && <Plus className="h-4 w-4" />} Generate Invoice Draft
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* INSPECTOR DETAILS SHEET */}
      <Sheet open={!!inspectedInvoice} onOpenChange={(open) => !open && setInspectedInvoice(null)}>
        <SheetContent className="sm:max-w-md border-border bg-card p-6 shadow-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> Invoice {inspectedInvoice?.invoiceNumber}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Detailed breakdown and payment snapshot.
            </SheetDescription>
          </SheetHeader>

          {inspectedInvoice && (
            <div className="space-y-5 mt-5 text-xs">
              {/* Status & Quick Actions */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Current Status</span>
                  <span className="font-bold uppercase tracking-wider text-foreground">
                    {inspectedInvoice.status}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setPdfModalData(inspectedInvoice)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3 w-3" /> Export PDF
                  </button>
                  {inspectedInvoice.status === "draft" && (
                    <button
                      onClick={() => updateInvoiceStatus(inspectedInvoice.id, "sent")}
                      className="rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                    >
                      Send Email
                    </button>
                  )}
                  {inspectedInvoice.status !== "paid" && (
                    <button
                      onClick={() => updateInvoiceStatus(inspectedInvoice.id, "paid")}
                      className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              </div>

              {/* Recipient Snapshot */}
              <div className="rounded-xl border border-border p-3 space-y-1.5">
                <span className="font-semibold text-muted-foreground block text-[10px] uppercase">
                  Billed Recipient
                </span>
                <p className="font-bold text-foreground">{inspectedInvoice.recipientSnapshot.name}</p>
                {inspectedInvoice.recipientSnapshot.companyName && (
                  <p className="text-muted-foreground">{inspectedInvoice.recipientSnapshot.companyName}</p>
                )}
                {inspectedInvoice.recipientSnapshot.email && (
                  <p className="text-muted-foreground font-mono">{inspectedInvoice.recipientSnapshot.email}</p>
                )}
              </div>

              {/* Line Items Table */}
              <div className="rounded-xl border border-border p-3 space-y-2">
                <span className="font-semibold text-muted-foreground block text-[10px] uppercase">
                  Line Items ({inspectedInvoice.lineItems.length})
                </span>
                <div className="space-y-1.5 border-t border-border/60 pt-2">
                  {inspectedInvoice.lineItems.map((item, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-medium text-foreground">{item.description}</span>
                        <span className="text-muted-foreground text-[10px] block">
                          {item.quantity} x {formatCurrency(item.unitPrice, inspectedInvoice.currency)}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-foreground">
                        {formatCurrency(item.total, inspectedInvoice.currency)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border/60 pt-2 flex justify-between font-bold text-sm text-emerald-600">
                  <span>Total Amount</span>
                  <span>{formatCurrency(inspectedInvoice.total, inspectedInvoice.currency)}</span>
                </div>
              </div>

              {/* Payment Schedule (Split Parts) */}
              {inspectedInvoice.paymentParts && inspectedInvoice.paymentParts.length > 0 && (
                <div className="rounded-xl border border-border p-3 space-y-2">
                  <span className="font-semibold text-muted-foreground block text-[10px] uppercase">
                    Payment Schedule (Split Parts)
                  </span>
                  <div className="space-y-2">
                    {inspectedInvoice.paymentParts.map((part) => (
                      <div key={part.id} className="flex justify-between items-center p-2.5 rounded-lg border border-border/60 bg-muted/20 text-xs">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={part.status === "paid"}
                            onChange={async () => {
                              const updatedParts = inspectedInvoice.paymentParts?.map((p) =>
                                p.id === part.id ? { ...p, status: p.status === "paid" ? "pending" as const : "paid" as const } : p
                              ) || [];
                              
                              try {
                                const updated = await apiPatch<Invoice>(`/v1/invoices/${inspectedInvoice.id}`, { paymentParts: updatedParts }, token!);
                                const updatedList = invoices.map((inv) => (inv.id === inspectedInvoice.id ? updated : inv));
                                setInvoices(updatedList);
                                setInspectedInvoice(updated);
                                saveWorkspaceSnapshot(snapshotScope, INVOICES_PAGE_SNAPSHOT_NAME, {
                                  settings,
                                  invoices: updatedList,
                                  projects,
                                  contracts,
                                  proposals
                                });
                              } catch (err) {
                                console.error("Failed to update payment part status:", err);
                              }
                            }}
                            className="h-3.5 w-3.5 rounded border-input text-primary focus:ring-primary cursor-pointer"
                          />
                          <div>
                            <span className="font-semibold text-foreground block">{part.title || "Installment"}</span>
                            <span className="text-[10px] text-muted-foreground block">Due: {part.dueDate}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-mono font-bold text-foreground block">
                            {formatCurrency(part.amount, inspectedInvoice.currency)}
                          </span>
                          <span className={`inline-block text-[9px] font-bold uppercase rounded px-1.5 py-0.5 mt-0.5 ${
                            part.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {part.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attached Payment Methods */}
              <div className="rounded-xl border border-border p-3 space-y-2">
                <span className="font-semibold text-muted-foreground block text-[10px] uppercase">
                  Attached Payment Channels
                </span>
                <div className="space-y-1.5">
                  {inspectedInvoice.paymentMethodsSnapshot?.map((m) => (
                    <div key={m.id} className="p-2 rounded-lg border border-border/60 bg-card">
                      <span className="font-bold text-foreground block">{m.label}</span>
                      <span className="text-[11px] text-muted-foreground font-mono">{m.details}</span>
                    </div>
                  ))}
                  {(!inspectedInvoice.paymentMethodsSnapshot ||
                    inspectedInvoice.paymentMethodsSnapshot.length === 0) && (
                    <p className="text-muted-foreground text-[11px]">No specific payment methods attached.</p>
                  )}
                </div>
              </div>

              {/* Notes */}
              {inspectedInvoice.notes && (
                <div className="rounded-xl border border-border p-3">
                  <span className="font-semibold text-muted-foreground block text-[10px] uppercase mb-1">
                    Notes & Terms
                  </span>
                  <p className="text-muted-foreground">{inspectedInvoice.notes}</p>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* DOCUMENT PDF MODAL */}
      <DocumentPdfModal
        open={!!pdfModalData}
        onOpenChange={(open) => !open && setPdfModalData(null)}
        type="invoice"
        data={pdfModalData}
        settings={settings}
      />
    </section>
  );
}
