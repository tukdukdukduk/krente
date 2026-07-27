import type { Contract, ContractSendResponse, CreateContract, ClientSummary, Project, Invoice, Proposal } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { UsageMeter } from "../components/billing/UsageMeter";
import { isEntitlementError, isQuotaError } from "../lib/apiClient";
import { apiGet, apiPost, apiPatch, apiDelete } from "../lib/apiClient";
import fpPromise from "@fingerprintjs/fingerprintjs";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import {
  CONTRACT_TEMPLATE_PRESETS,
  generateContractContent,
  type ContractTemplatePreset
} from "../lib/contractTemplates";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { DocumentPdfModal } from "../components/pdf/DocumentPdfModal";
import { Button } from "../components/ui/button";
import {
  FileText,
  DollarSign,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  XCircle,
  Copy,
  Download,
  ExternalLink,
  Send,
  Sparkles,
  Layers,
  Edit3,
  Trash2,
  Users,
  FolderKanban,
  Receipt,
  FileCheck,
  ShieldCheck,
  Building2,
  Mail,
  HelpCircle,
  ArrowRight,
  ChevronRight,
  UserCheck,
  Loader2
} from "lucide-react";

const CONTRACTS_PAGE_SNAPSHOT_NAME = "contracts-page-v2";

type EcosystemSourceType = "none" | "client" | "project" | "invoice" | "proposal";

function titleCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function absoluteSigningUrl(path: string) {
  if (typeof window === "undefined") {
    return path;
  }
  return new URL(path, window.location.origin).toString();
}

function acceptedProposalAgreement(proposal: Proposal) {
  const commercialLines = proposal.lineItems.length
    ? proposal.lineItems.map((item) => `- ${item.description}: ${item.quantity} × ${proposal.currency} ${item.unitPrice.toLocaleString()} = ${proposal.currency} ${item.total.toLocaleString()}`).join("\n")
    : "- Services and fees as described in the accepted proposal.";

  return `SERVICE AGREEMENT · ${proposal.title}

This agreement carries forward the commercial terms accepted in the linked proposal.

1. ENGAGEMENT
${proposal.engagementType === "monthly_retainer" ? "Monthly retainer" : "One-time project"}${proposal.serviceCommitment ? ` · ${proposal.serviceCommitment}` : ""}

2. SCOPE AND DELIVERABLES
${proposal.scope || "As described in the accepted proposal."}

3. COMMERCIAL TERMS
Agreed value: ${proposal.currency} ${proposal.value.toLocaleString()}
${commercialLines}

4. TIMELINE
${proposal.timeline || "The parties will confirm the delivery schedule at kickoff."}

5. PAYMENT TERMS
${proposal.terms || "Payment will follow the schedule in the accepted proposal."}

6. CLIENT RESPONSIBILITIES
${proposal.clientResponsibilities || "The client will provide timely access, materials, feedback, and approvals needed for delivery."}

7. REVISIONS AND CHANGE REQUESTS
${proposal.revisionPolicy || "Changes outside the accepted scope require written approval and may affect fees or timing."}

8. COMMUNICATION
${proposal.communicationCadence || "The parties will use the agreed project channel for approvals and delivery communication."}

9. CANCELLATION
${proposal.cancellationTerms || "Work completed and approved costs incurred before cancellation remain payable."}`;
}

export function ContractsPage() {
  const { token, session } = useAuth();
  const { context: billing, openUpgrade } = useBilling();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;

  // Primary Data Collections
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [clients, setClients] = useState<ClientSummary["items"]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);

  const [signingPaths, setSigningPaths] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [isSendingId, setIsSendingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pdfModalData, setPdfModalData] = useState<Contract | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");

  // Wizard Composer State
  const [selectedPresetId, setSelectedPresetId] = useState<string>("msa");
  const [ecosystemSource, setEcosystemSource] = useState<EcosystemSourceType>("none");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [selectedProposalId, setSelectedProposalId] = useState("");

  const [title, setTitle] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [wizardAnswers, setWizardAnswers] = useState<Record<string, string>>({});
  const [editableContent, setEditableContent] = useState("");
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [senderSignature, setSenderSignature] = useState("");
  const [senderConsent, setSenderConsent] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  async function loadData(authToken: string) {
    const [fetchedContracts, clientSummary, fetchedProjects, fetchedInvoices, fetchedProposals] = await Promise.all([
      apiGet<Contract[]>("/v1/contracts", authToken).catch(() => []),
      apiGet<ClientSummary>("/v1/clients", authToken).catch(() => ({ items: [], totals: { totalClients: 0, totalExpectedRevenue: 0, totalPaid: 0, totalOutstanding: 0 }, revenueMix: [] })),
      apiGet<Project[]>("/v1/projects", authToken).catch(() => []),
      apiGet<Invoice[]>("/v1/invoices", authToken).catch(() => []),
      apiGet<Proposal[]>("/v1/proposals", authToken).catch(() => [])
    ]);

    setContracts(fetchedContracts);
    setClients(clientSummary.items);
    setProjects(fetchedProjects);
    setInvoices(fetchedInvoices);
    setProposals(fetchedProposals);

    saveWorkspaceSnapshot(snapshotScope, CONTRACTS_PAGE_SNAPSHOT_NAME, {
      contracts: fetchedContracts,
      clients: clientSummary.items,
      projects: fetchedProjects,
      invoices: fetchedInvoices,
      proposals: fetchedProposals
    });
  }

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{
      contracts: Contract[];
      clients: ClientSummary["items"];
      projects: Project[];
      invoices: Invoice[];
      proposals: Proposal[];
    }>(snapshotScope, CONTRACTS_PAGE_SNAPSHOT_NAME, {
      safeParse: (input: unknown) =>
        input && typeof input === "object" && "contracts" in input
          ? { success: true, data: input as any }
          : { success: false }
    });

    if (cached) {
      setContracts(cached.contracts || []);
      setClients(cached.clients || []);
      setProjects(cached.projects || []);
      setInvoices(cached.invoices || []);
      setProposals(cached.proposals || []);
    }

    // 2. Silent background revalidation
    loadData(token).catch((err) => setError(err instanceof Error ? err.message : "Could not load contracts."));
  }, [snapshotScope, token]);

  const selectedPreset = useMemo(
    () => CONTRACT_TEMPLATE_PRESETS.find((p) => p.id === selectedPresetId) ?? CONTRACT_TEMPLATE_PRESETS[0],
    [selectedPresetId]
  );

  // Auto-pull Ecosystem Data into Answers & Recipient fields
  function handleEcosystemSourceChange(source: EcosystemSourceType) {
    setEcosystemSource(source);
    setSelectedClientId("");
    setSelectedProjectId("");
    setSelectedInvoiceId("");
    setSelectedProposalId("");
  }

  function handleSelectClient(clientId: string) {
    setSelectedClientId(clientId);
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      setRecipientName(client.name);
      if (client.email) setRecipientEmail(client.email);
      setWizardAnswers((prev) => ({
        ...prev,
        clientName: client.companyName ? `${client.name} (${client.companyName})` : client.name
      }));
    }
  }

  function handleSelectProject(projectId: string) {
    setSelectedProjectId(projectId);
    const proj = projects.find((p) => p.id === projectId);
    if (proj) {
      if (proj.clientName) {
        setRecipientName(proj.clientName);
        setWizardAnswers((prev) => ({
          ...prev,
          clientName: proj.clientName ?? prev.clientName,
          projectName: proj.name,
          projectWorth: String(proj.worth),
          deliveryDeadline: proj.dueDate ?? prev.deliveryDeadline
        }));
      } else {
        setWizardAnswers((prev) => ({
          ...prev,
          projectName: proj.name,
          projectWorth: String(proj.worth),
          deliveryDeadline: proj.dueDate ?? prev.deliveryDeadline
        }));
      }
    }
  }

  function handleSelectInvoice(invoiceId: string) {
    setSelectedInvoiceId(invoiceId);
    const inv = invoices.find((i) => i.id === invoiceId);
    if (inv) {
      const name = inv.recipientSnapshot?.name || inv.recipientSnapshot?.companyName || "Client";
      const email = inv.recipientSnapshot?.email || "";
      setRecipientName(name);
      if (email) setRecipientEmail(email);
      setWizardAnswers((prev) => ({
        ...prev,
        clientName: name,
        projectWorth: String(inv.total)
      }));
    }
  }

  function handleSelectProposal(proposalId: string) {
    setSelectedProposalId(proposalId);
    const prop = proposals.find((p) => p.id === proposalId);
    if (prop) {
      const name = prop.contactName || "Client";
      const email = prop.contactEmail || "";
      setRecipientName(name);
      if (email) setRecipientEmail(email);
      setTitle(`Agreement: ${prop.title}`);
      setWizardAnswers((prev) => ({
        ...prev,
        clientName: name,
        projectName: prop.title,
        projectWorth: String(prop.value)
      }));
    }
  }

  // Live auto-generate content when preset or answers change
  useEffect(() => {
    const selectedProposal = proposals.find((proposal) => proposal.id === selectedProposalId);
    const generated = ecosystemSource === "proposal" && selectedProposal
      ? acceptedProposalAgreement(selectedProposal)
      : generateContractContent(selectedPresetId, wizardAnswers);
    setEditableContent(generated);
  }, [ecosystemSource, proposals, selectedProposalId, selectedPresetId, wizardAnswers]);

  const totals = useMemo(
    () => ({
      total: contracts.length,
      draft: contracts.filter((c) => c.status === "draft" || c.status === "ready_to_send").length,
      sent: contracts.filter((c) => c.status === "sent" || c.status === "viewed").length,
      signed: contracts.filter((c) => c.status === "signed").length
    }),
    [contracts]
  );

  // Filtered contracts list
  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        c.title.toLowerCase().includes(term) ||
        (c.recipientName && c.recipientName.toLowerCase().includes(term)) ||
        (c.recipientEmail && c.recipientEmail.toLowerCase().includes(term));

      if (!matchesSearch) return false;

      if (activeTab === "draft") return c.status === "draft" || c.status === "ready_to_send";
      if (activeTab === "sent") return c.status === "sent" || c.status === "viewed";
      if (activeTab === "signed") return c.status === "signed";
      return true;
    });
  }, [contracts, searchTerm, activeTab]);

  function resetComposer() {
    setSelectedPresetId("msa");
    setEcosystemSource("none");
    setSelectedClientId("");
    setSelectedProjectId("");
    setSelectedInvoiceId("");
    setSelectedProposalId("");
    setTitle("Master Services Agreement");
    setRecipientName("");
    setRecipientEmail("");
    setWizardAnswers({});
    setWizardStep(1);
    setSenderSignature("");
    setSenderConsent(false);
    setEditingContractId(null);
    setError("");
  }

  function openComposer(contractToEdit?: Contract) {
    resetComposer();
    if (contractToEdit) {
      setEditingContractId(contractToEdit.id);
      setSelectedPresetId(contractToEdit.templateId);
      setTitle(contractToEdit.title);
      setRecipientName(contractToEdit.recipientName || "");
      setRecipientEmail(contractToEdit.recipientEmail || "");
      if (contractToEdit.projectId) {
        setEcosystemSource("project");
        setSelectedProjectId(contractToEdit.projectId);
      } else if (contractToEdit.invoiceId) {
        setEcosystemSource("invoice");
        setSelectedInvoiceId(contractToEdit.invoiceId);
      } else {
        setEcosystemSource("none");
      }
      setEditableContent(contractToEdit.content);
      // Wait to populate the wizard step
      setWizardStep(3); // skip straight to content
    }
    setIsComposerOpen(true);
  }

  async function deleteContract(id: string) {
    if (!token) return;
    if (!window.confirm("Are you sure you want to delete this contract?")) return;
    try {
      await apiDelete(`/v1/contracts/${id}`, token);
      await loadData(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete contract.");
    }
  }

  function handleComposerOpenChange(nextOpen: boolean) {
    setIsComposerOpen(nextOpen);
    if (!nextOpen) {
      resetComposer();
    }
  }

  async function createContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || isCreating) return;

    setError("");
    setIsCreating(true);

    try {
      const selectedProposal = proposals.find((proposal) => proposal.id === selectedProposalId);
      const linkedMode: CreateContract["linkedMode"] =
        ecosystemSource === "client" || ecosystemSource === "project"
          ? "project"
          : ecosystemSource === "proposal"
          ? "proposal"
          : ecosystemSource === "invoice"
          ? "invoice"
          : "standalone";

      const payload = {
          title: title || selectedPreset.defaultTitle,
          templateId: selectedPreset.templateId,
          linkedMode,
          clientId: selectedClientId || selectedProposal?.clientId || undefined,
          proposalId: selectedProposalId || undefined,
          projectId: selectedProjectId || selectedProposal?.projectId || undefined,
          invoiceId: selectedInvoiceId || undefined,
          content: editableContent,
          recipientName: recipientName || undefined,
          recipientEmail: recipientEmail || undefined,
          linkedSnapshot: selectedProposal ? {
            clientName: selectedProposal.contactName,
            projectName: selectedProposal.title,
            invoiceTotal: selectedProposal.value,
            currency: selectedProposal.currency
          } : undefined,
          status: "draft"
        };

        let contractForSigning: Contract | undefined;

        if (editingContractId) {
          const updated = await apiPatch<Contract>(`/v1/contracts/${editingContractId}`, payload, token);
          setContracts((curr) => curr.map((c) => c.id === editingContractId ? updated : c));
          contractForSigning = updated;
        } else {
          const created = await apiPost<Contract>("/v1/contracts", payload, token);
          setContracts((curr) => [created, ...curr]);
          contractForSigning = created;
        }

        setIsComposerOpen(false);

      // Automatically sign it as the sender immediately after creation
      try {
        if (!editingContractId && contractForSigning) {
          const fpTask = (async () => {
            const fp = await fpPromise.load();
            return await fp.get();
          })();
          
          // Timeout after 2.5 seconds to prevent adblockers from hanging the UI forever
          const fpResult = await Promise.race([
            fpTask,
            new Promise<any>((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500))
          ]).catch(() => ({ visitorId: "blocked-or-timeout" }));
          
          const deviceFingerprint = fpResult.visitorId;

          const signed = await apiPost<Contract>(`/v1/contracts/${contractForSigning.id}/sign-sender`, {
            signerName: session?.profile?.name || session?.user?.name || "Provider",
            signerEmail: session?.user?.email || "provider@example.com",
            typedSignature: senderSignature,
            deviceFingerprint,
            consentAccepted: senderConsent
          }, token);
          setContracts((current) => current.map((item) => (item.id === signed.id ? signed : item)));
        }
      } catch (signErr) {
        console.error("Failed to sign as sender:", signErr);
      }

      handleComposerOpenChange(false);
    } catch (err) {
      if (isEntitlementError(err)) {
        openUpgrade({ featureLabel: err.message });
        return;
      }
      if (isQuotaError(err)) {
        openUpgrade({ resource: String(err.details?.resource ?? "documents"), resourceLabel: "Monthly documents", used: Number(err.details?.used ?? 0), limit: Number(err.details?.limit ?? 0), resetsAt: typeof err.details?.resetsAt === "string" ? err.details.resetsAt : null });
        return;
      }
      setError(err instanceof Error ? err.message : "Could not create contract.");
    } finally {
      setIsCreating(false);
    }
  }

  async function sendContract(contract: Contract) {
    if (!token) return;

    setError("");
    setIsSendingId(contract.id);

    try {
      const sent = await apiPost<ContractSendResponse>(`/v1/contracts/${contract.id}/send`, {}, token);
      setContracts((current) => current.map((item) => (item.id === contract.id ? sent.contract : item)));
      setSigningPaths((current) => ({ ...current, [contract.id]: sent.signingPath }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send contract.");
    } finally {
      setIsSendingId(null);
    }
  }

  function copySigningLink(contractId: string, path: string) {
    const fullUrl = absoluteSigningUrl(path);
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(contractId);
    setTimeout(() => setCopiedId(null), 2500);
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="contracts-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <FileCheck className="h-3 w-3" /> Win the work
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Contracts</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Turn agreed scope into clear terms and collect signatures without losing the client context.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="contracts-create"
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
            Create Contract
          </button>
          {billing && <UsageMeter compact label="Documents" used={billing.usage.documents} limit={billing.limits.monthlyDocuments} />}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* 4 Executive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="contracts-metrics">
        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Agreements</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{totals.total}</span>
            <span className="text-xs text-muted-foreground">contracts</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total contract documents</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Draft & Ready</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-500/10 text-slate-600 group-hover:scale-110 transition-transform">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{totals.draft}</span>
            <span className="text-xs text-muted-foreground">pending send</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Unsent draft agreements</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sent for E-Sign</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 group-hover:scale-110 transition-transform">
              <Send className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{totals.sent}</span>
            <span className="text-xs font-muted-foreground">out for signature</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Delivered to signers</p>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Legally Executed</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">{totals.signed}</span>
            <span className="text-xs font-semibold text-emerald-600">signed</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Binding audit certificates</p>
        </div>
      </div>

      {/* Main Contracts Table & Search Toolbar */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden" data-tour="contracts-table">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-border/60 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Live Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search contracts by title, recipient, email..."
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <XCircle className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-muted-foreground font-medium">
              Showing <span className="font-semibold text-foreground">{filteredContracts.length}</span> of {contracts.length} contracts
            </div>
          </div>

          {/* Filter Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", label: `All Contracts (${contracts.length})` },
              { id: "draft", label: `Drafts (${totals.draft})` },
              { id: "sent", label: `Sent / Out for Sign (${totals.sent})` },
              { id: "signed", label: `Signed & Certificate (${totals.signed})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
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
                <th className="px-5 py-3.5">Contract Title</th>
                <th className="px-5 py-3.5">Recipient Details</th>
                <th className="px-5 py-3.5">Status & Stage</th>
                <th className="px-5 py-3.5">Digital Audit Trail</th>
                <th className="px-5 py-3.5 text-right">E-Sign & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredContracts.map((contract) => {
                const isSigned = contract.status === "signed";
                const activePath = signingPaths[contract.id] || (contract.signingTokenHash ? `/sign/${contract.id}` : null);

                return (
                  <tr key={contract.id} className="group hover:bg-muted/30 transition-colors">
                    {/* Title */}
                    <td className="px-5 py-4">
                      <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary shrink-0" />
                        {contract.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Mode: {titleCase(contract.linkedMode)}
                      </div>
                    </td>

                    {/* Recipient */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-foreground">{contract.recipientName ?? "No recipient assigned"}</div>
                      {contract.recipientEmail && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Mail className="h-3 w-3" /> {contract.recipientEmail}
                        </div>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isSigned
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40"
                            : contract.status === "sent" || contract.status === "viewed"
                            ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40"
                            : "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800"
                        }`}
                      >
                        {isSigned && <ShieldCheck className="h-3 w-3 text-emerald-600" />}
                        {!isSigned && <Clock className="h-3 w-3" />}
                        {titleCase(contract.status)}
                      </span>
                    </td>

                    {/* Digital Audit Trail */}
                    <td className="px-5 py-4">
                      {contract.signatureCertificate ? (
                        <div className="space-y-0.5 text-xs">
                          <div className="font-semibold text-emerald-700 flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5" /> Signed by {contract.signatureCertificate.signerName}
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            IP: {contract.signatureCertificate.ipAddress}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          {contract.auditTrail.length} audit event{contract.auditTrail.length === 1 ? "" : "s"}
                        </div>
                      )}
                    </td>

                    {/* Actions & Links */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setPdfModalData(contract)}
                          className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-all"
                          title="View / Export Official PDF"
                        >
                          <Download className="h-3.5 w-3.5 text-blue-600" />
                          <span>PDF</span>
                        </button>

                          <Button
                            disabled={isSendingId === contract.id}
                            isLoading={isSendingId === contract.id}
                            onClick={() => sendContract(contract)}
                            className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50"
                          >
                            {isSendingId !== contract.id && <Send className="h-3.5 w-3.5" />}
                            {contract.status === "sent" ? "Resend Link" : "Send Contract"}
                          </Button>

                        {activePath && (
                          <>
                            <button
                              onClick={() => copySigningLink(contract.id, activePath)}
                              className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-all"
                              title="Copy Public E-Signature Link"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              {copiedId === contract.id ? "Copied!" : "Copy Link"}
                            </button>
                            <a
                              href={activePath}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                              title="Open Public Signing View"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </>
                        )}
                        {contract.status !== "signed" && contract.status !== "voided" && (
                          <button
                            onClick={() => openComposer(contract)}
                            aria-label={`Edit contract ${contract.title}`}
                            className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted/50 rounded-lg transition-colors"
                            title="Edit Contract"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          onClick={() => deleteContract(contract.id)}
                          aria-label={`Delete contract ${contract.title}`}
                          className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete Contract"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredContracts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <FileCheck className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-semibold">No contracts found</p>
                      <p className="text-xs max-w-xs text-muted-foreground">
                        {searchTerm || activeTab !== "all"
                          ? "Try adjusting your search query or filter tabs."
                          : "Click 'Create Contract' to generate a legal contract from templates."}
                      </p>
                      <button
                        onClick={() => openComposer()}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" /> Create First Contract
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CONTRACT STUDIO WIZARD DIALOG */}
      <Dialog onOpenChange={handleComposerOpenChange} open={isComposerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Create a contract
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Select a legal preset, auto-pull data from linked clients/projects/invoices, and review generated terms.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-6 mt-3" onSubmit={createContract}>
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
                  <span className="sm:hidden">1. Context</span>
                  <span className="hidden sm:inline">Step 1: Start with context</span>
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
                  <span className="sm:hidden">2. Terms</span>
                  <span className="hidden sm:inline">Step 2: Terms &amp; Financials</span>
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
                  <span className="sm:hidden">3. Review</span>
                  <span className="hidden sm:inline">Step 3: Review &amp; Generate</span>
                </button>
              </div>
            </div>

            {wizardStep === 1 ? (
              <div className="space-y-6">
                {/* 1. Select Template Preset */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-foreground mb-2 block">
                    1. Select Contract Template Preset
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {CONTRACT_TEMPLATE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedPresetId(preset.id);
                          setTitle(preset.defaultTitle);
                        }}
                        className={`rounded-xl border p-3.5 text-left transition-all ${
                          selectedPresetId === preset.id
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/20"
                            : "border-border/80 hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-bold text-sm text-foreground">{preset.name}</span>
                          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                            {preset.category}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">{preset.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Ecosystem Data Auto-Pull */}
                <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground block">
                      2. Link existing work
                    </label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Optionally pick a Client, Project, Proposal, or Invoice to automatically pre-fill legal variables.
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-5 text-xs">
                    {[
                      { id: "none", label: "Standalone", icon: Layers },
                      { id: "client", label: "From Client", icon: Users },
                      { id: "project", label: "From Project", icon: FolderKanban },
                      { id: "proposal", label: "From Proposal", icon: FileText },
                      { id: "invoice", label: "From Invoice", icon: Receipt }
                    ].map((mode) => {
                      const Icon = mode.icon;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => handleEcosystemSourceChange(mode.id as EcosystemSourceType)}
                          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border font-semibold transition-all ${
                            ecosystemSource === mode.id
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border/60 bg-background text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Ecosystem Dropdown Pickers */}
                  {ecosystemSource === "client" && (
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">Pick Client Account</label>
                      <select
                        value={selectedClientId}
                        onChange={(e) => handleSelectClient(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="">Select client...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.companyName ? `(${c.companyName})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {ecosystemSource === "project" && (
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">Pick Active Project</label>
                      <select
                        value={selectedProjectId}
                        onChange={(e) => handleSelectProject(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="">Select project...</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} · Worth: ₹{p.worth} {p.clientName ? `(${p.clientName})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {ecosystemSource === "proposal" && (
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">Pick Proposal</label>
                      <select
                        value={selectedProposalId}
                        onChange={(e) => handleSelectProposal(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="">Select proposal...</option>
                        {proposals.filter((proposal) => proposal.status === "accepted").map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.title} · Value: ₹{pr.value} {pr.contactName ? `(${pr.contactName})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {ecosystemSource === "invoice" && (
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">Pick Billing Invoice</label>
                      <select
                        value={selectedInvoiceId}
                        onChange={(e) => handleSelectInvoice(e.target.value)}
                        className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="">Select invoice...</option>
                        {invoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNumber} · Total: ₹{inv.total} {inv.recipientSnapshot?.name ? `(${inv.recipientSnapshot.name})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Recipient Setup */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Contract Document Title *</label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Master Services Agreement"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Recipient Name</label>
                    <input
                      value={recipientName}
                      onChange={(e) => setRecipientName(sanitizePersonNameInput(e.target.value))}
                      placeholder="e.g. Sarah Connor"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Recipient Email</label>
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="e.g. sarah@acme.com"
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-sm"
                  >
                    Next: Terms & Financials <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : wizardStep === 2 ? (
              <div className="space-y-6">
                {/* Guided Questions */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground mb-3 flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4 text-primary" /> Guided Contract Questions ({selectedPreset.name})
                  </h4>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {selectedPreset.questions.map((q) => (
                      <div key={q.key}>
                        <label className="text-xs font-semibold text-foreground mb-1 block">{q.label}</label>
                        {q.type === "select" ? (
                          <select
                            value={wizardAnswers[q.key] ?? q.defaultValue ?? ""}
                            onChange={(e) => setWizardAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))}
                            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            {(q.options ?? []).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={q.type}
                            value={wizardAnswers[q.key] ?? q.defaultValue ?? ""}
                            onChange={(e) => setWizardAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))}
                            placeholder={q.placeholder}
                            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-sm"
                  >
                    Next: Review Contract <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Live Contract Content Editor */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Generated Legal Document Content
                    </label>
                    <span className="text-[11px] text-muted-foreground italic">You can edit the text below directly</span>
                  </div>
                  <textarea
                    rows={12}
                    value={editableContent}
                    onChange={(e) => setEditableContent(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background p-4 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed resize-y"
                  />
                </div>

                {/* Freelancer Signature Block */}
                <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-1">
                      Provider Signature (You)
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Type your name to legally sign this document before sending it to the client.
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      value={senderSignature}
                      onChange={(e) => setSenderSignature(sanitizePersonNameInput(e.target.value))}
                      placeholder="Type your full name..."
                      className="w-full rounded-xl border border-input bg-background px-4 py-3 text-2xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-signature"
                    />
                    
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <div className="flex items-center h-4 mt-0.5">
                        <input
                          type="checkbox"
                          required
                          checked={senderConsent}
                          onChange={(e) => setSenderConsent(e.target.checked)}
                          className="w-4 h-4 rounded-md border-input bg-background text-primary focus:ring-primary/20"
                        />
                      </div>
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        I agree that this typed signature and my device footprint constitute a legally binding representation of my signature.
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Back to Terms
                  </button>
                  <button
                    type="submit"
                    disabled={!senderSignature || !senderConsent || isCreating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Save & Create Contract
                  </button>
                </div>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* DOCUMENT PDF MODAL */}
      <DocumentPdfModal
        open={!!pdfModalData}
        onOpenChange={(open) => !open && setPdfModalData(null)}
        type="contract"
        data={pdfModalData}
      />
    </section>
  );
}
