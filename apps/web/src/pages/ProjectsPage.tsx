import {
  clientSummaryItemSchema,
  projectSchema,
  proposalSchema,
  contractSchema,
  type ClientSummary,
  type Proposal,
  type Contract,
  type CreateProjectTask,
  type CreateProjectSubtask,
  type Project
} from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { z } from "zod";
import { useAuth } from "../auth/AuthProvider";
import { useBilling } from "../billing/BillingProvider";
import { UsageMeter } from "../components/billing/UsageMeter";
import { isEntitlementError, isQuotaError } from "../lib/apiClient";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import {
  createGoogleDriveFolder,
  getGoogleDriveFile,
  makeGoogleDriveFilePublic,
  type GoogleDriveFileRecord,
  uploadToGoogleDrive
} from "../lib/googleDrive";
import { authorizeGoogleDrive } from "../auth/authActions";
import {
  FolderKanban,
  DollarSign,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  XCircle,
  FileText,
  Receipt,
  Calendar,
  Edit3,
  Trash2,
  Users,
  Sparkles,
  Layers,
  ListTodo,
  UserCheck,
  Building2,
  Tag,
  ArrowRight,
  ShieldCheck,
  Zap,
  Check,
  Copy,
  Share2,
  ExternalLink,
  MessageSquare,
  Send,
  HardDrive,
  Upload,
  FolderOpen,
  LayoutDashboard
} from "lucide-react";
import { TaskBoardDrawer } from "./tasks/TaskBoardDrawer";

type ComposerMode = "create" | "edit";

export const PROJECTS_PAGE_SNAPSHOT_NAME = "projects-page-v2";

const projectsPageSnapshotSchema = z.object({
  clients: z.array(clientSummaryItemSchema),
  projects: z.array(projectSchema),
  proposals: z.array(proposalSchema).default([]),
  contracts: z.array(contractSchema).default([])
});

type ProjectsPageSnapshot = z.infer<typeof projectsPageSnapshotSchema>;

type ProjectDraft = {
  projectType: Project["kind"];
  clientId: string;
  proposalId: string;
  contractId: string;
  projectName: string;
  projectWorth: string;
  currency: string;
  projectDeadline: string;
  estimatedHours: string;
  description: string;
  taskTitle: string;
  taskHours: string;
  subtaskTitle: string;
  subtaskHours: string;
  draftSubtasks: CreateProjectSubtask[];
  draftTasks: CreateProjectTask[];
  status?: Project["status"];
};

function emptyDraft(): ProjectDraft {
  return {
    projectType: "standalone",
    clientId: "",
    proposalId: "",
    contractId: "",
    projectName: "",
    projectWorth: "",
    currency: "INR",
    projectDeadline: "",
    estimatedHours: "",
    description: "",
    taskTitle: "",
    taskHours: "",
    subtaskTitle: "",
    subtaskHours: "",
    draftSubtasks: [],
    draftTasks: []
  };
}

function taskDraftFromProject(project: Project): CreateProjectTask[] {
  return project.tasks.map((task) => ({
    title: task.title,
    estimatedHours: task.estimatedHours,
    subtasks: task.subtasks.map((subtask) => ({
      title: subtask.title,
      estimatedHours: subtask.estimatedHours,
      dueDate: subtask.dueDate
    })),
    dueDate: task.dueDate,
    phase: task.phase,
    priority: task.priority ?? "medium",
    dependsOnTaskIds: task.dependsOnTaskIds ?? [],
    assignedTo: task.assignedTo
  }));
}

function draftFromProject(project: Project): ProjectDraft {
  return {
    projectType: project.kind,
    clientId: project.clientId ?? "",
    proposalId: project.proposalId ?? "",
    contractId: project.contractId ?? "",
    projectName: project.name,
    projectWorth: String(project.worth),
    currency: project.currency,
    projectDeadline: project.dueDate ?? "",
    estimatedHours: String(project.estimatedHours),
    description: project.description ?? "",
    taskTitle: "",
    taskHours: "",
    subtaskTitle: "",
    subtaskHours: "",
    draftSubtasks: [],
    draftTasks: taskDraftFromProject(project),
    status: project.status
  };
}

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 65%, 45%)`;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function ProjectsPage() {
  const { token, session } = useAuth();
  const { context: billing } = useBilling();
  const clientManagementEnabled = billing?.entitlements.clientManagement === true;
  const signaturesEnabled = billing?.entitlements.digitalSignatures === true;
  const [clients, setClients] = useState<ClientSummary["items"]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [error, setError] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [composerMode, setComposerMode] = useState<ComposerMode>("create");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);

  // Search & Status Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [copiedProjectId, setCopiedProjectId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFileRecord[]>([]);
  const [deliverablesProject, setDeliverablesProject] = useState<Project | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState("");
  const [projectDriveFolderId, setProjectDriveFolderId] = useState("");
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [isUploadingDeliverable, setIsUploadingDeliverable] = useState(false);
  const [boardProject, setBoardProject] = useState<Project | null>(null);
  const deliverableInputRef = useRef<HTMLInputElement>(null);

  function getProjectClientPortalUrl(project: Project) {
    const username = session?.workspace?.slug || session?.workspace?.id || "workspace";
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const slug = project.name
      ? project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
      : project.id;
    return `${origin}/projects/${username}/${slug || project.id}`;
  }

  function copyProjectLink(project: Project) {
    const url = getProjectClientPortalUrl(project);
    navigator.clipboard.writeText(url);
    setCopiedProjectId(project.id);
    setTimeout(() => setCopiedProjectId(null), 2000);
  }

  function shareProjectWhatsApp(project: Project) {
    const url = getProjectClientPortalUrl(project);
    const text = encodeURIComponent(
      `Hello! Here is your live project portal link for "${project.name}":\n${url}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }

  async function sendProjectEmail(project: Project) {
    if (!token) return;
    setSendingEmailId(project.id);
    try {
      await apiPost(`/v1/projects/${project.id}/send`, {}, token);
      alert("Portal link sent to client!");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not send email.");
    } finally {
      setSendingEmailId(null);
    }
  }

  const clientsRef = useRef(clients);
  const projectsRef = useRef(projects);
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;

  async function fetchData(authToken: string): Promise<ProjectsPageSnapshot> {
    const [clientSummary, nextProjects, nextProposals, nextContracts] = await Promise.all([
      clientManagementEnabled ? apiGet<ClientSummary>("/v1/clients", authToken) : Promise.resolve({ items: [], totals: { totalClients: 0, totalExpectedRevenue: 0, totalPaid: 0, totalOutstanding: 0 }, revenueMix: [] }),
      apiGet<Project[]>("/v1/projects", authToken),
      apiGet<Proposal[]>("/v1/proposals", authToken),
      signaturesEnabled ? apiGet<Contract[]>("/v1/contracts", authToken) : Promise.resolve([])
    ]);

    return {
      clients: clientSummary.items,
      projects: nextProjects,
      proposals: nextProposals,
      contracts: nextContracts
    };
  }

  function applySnapshot(snapshot: ProjectsPageSnapshot) {
    clientsRef.current = snapshot.clients;
    projectsRef.current = snapshot.projects;
    setClients(snapshot.clients);
    setProjects(snapshot.projects);
    setProposals(snapshot.proposals);
    setContracts(snapshot.contracts);
  }

  function saveSnapshot(nextProjects: Project[], nextClients = clientsRef.current) {
    saveWorkspaceSnapshot(snapshotScope, PROJECTS_PAGE_SNAPSHOT_NAME, {
      clients: nextClients,
      projects: nextProjects,
      proposals,
      contracts
    });
  }

  function updateProjects(updater: (current: Project[]) => Project[]) {
    const nextProjects = updater(projectsRef.current);
    projectsRef.current = nextProjects;
    setProjects(nextProjects);
    saveSnapshot(nextProjects);
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    let isCurrent = true;

    const cached = loadWorkspaceSnapshot(snapshotScope, PROJECTS_PAGE_SNAPSHOT_NAME, projectsPageSnapshotSchema);
    if (cached) {
      applySnapshot(cached);
    }

    fetchData(token)
      .then((snapshot) => {
        if (!isCurrent) {
          return;
        }

        applySnapshot(snapshot);
        saveWorkspaceSnapshot(snapshotScope, PROJECTS_PAGE_SNAPSHOT_NAME, snapshot);
      })
      .catch((err) => {
        if (isCurrent) {
          setError(err instanceof Error ? err.message : "Could not load projects.");
        }
      });
    apiGet<GoogleDriveFileRecord[]>("/v1/integrations/google-drive/files", token)
      .then((files) => {
        if (isCurrent) setDriveFiles(files);
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [clientManagementEnabled, signaturesEnabled, snapshotScope, token]);

  function projectDeliverables(projectId: string) {
    return driveFiles.filter((file) => file.kind === "deliverable" && file.projectId === projectId);
  }

  function openDeliverables(project: Project) {
    const folder = driveFiles.find(
      (file) => file.kind === "project_folder" && file.projectId === project.id
    );
    setDeliverablesProject(project);
    setProjectDriveFolderId(folder?.id ?? "");
    setError("");
  }

  async function folderStillExists(accessToken: string, folder?: GoogleDriveFileRecord) {
    if (!folder) return false;
    try {
      const item = await getGoogleDriveFile(accessToken, folder.id);
      return !item.trashed;
    } catch {
      return false;
    }
  }

  async function saveDriveRecord(
    record: Omit<GoogleDriveFileRecord, "uploadedAt">,
    authToken: string
  ) {
    const saved = await apiPost<GoogleDriveFileRecord>(
      "/v1/integrations/google-drive/files",
      record,
      authToken
    );
    setDriveFiles((files) => [saved, ...files.filter((file) => file.id !== saved.id)]);
    return saved;
  }

  async function ensureProjectDriveFolder(accessToken: string, project: Project, authToken: string) {
    let root = await apiGet<{ id: string } | null>(
      "/v1/integrations/google-drive/folder",
      authToken
    );
    if (root) {
      try {
        const current = await getGoogleDriveFile(accessToken, root.id);
        if (current.trashed) root = null;
      } catch {
        root = null;
      }
    }
    if (!root) {
      root = await createGoogleDriveFolder(accessToken, "Centralee");
      await apiPost("/v1/integrations/google-drive/folder", { id: root.id }, authToken);
    }

    let projectsFolder = driveFiles.find((file) => file.kind === "projects_root");
    if (!projectsFolder || !(await folderStillExists(accessToken, projectsFolder))) {
      const created = await createGoogleDriveFolder(accessToken, "Projects", root.id);
      await makeGoogleDriveFilePublic(accessToken, created.id);
      projectsFolder = await saveDriveRecord(
        { ...created, kind: "projects_root" },
        authToken
      );
    }
    if (!projectsFolder) throw new Error("Could not prepare the Projects folder.");

    let projectFolder = driveFiles.find(
      (file) => file.kind === "project_folder" && file.projectId === project.id
    );
    if (!projectFolder || !(await folderStillExists(accessToken, projectFolder))) {
      const created = await createGoogleDriveFolder(accessToken, project.name, projectsFolder.id);
      await makeGoogleDriveFilePublic(accessToken, created.id);
      projectFolder = await saveDriveRecord(
        { ...created, projectId: project.id, kind: "project_folder" },
        authToken
      );
    }
    if (!projectFolder) throw new Error("Could not prepare this project's Drive folder.");

    setProjectDriveFolderId(projectFolder.id);
    return projectFolder;
  }

  async function connectProjectDrive() {
    if (!token || !deliverablesProject) return;
    setIsConnectingDrive(true);
    setError("");
    try {
      const accessToken = await authorizeGoogleDrive();
      setDriveAccessToken(accessToken);
      await ensureProjectDriveFolder(accessToken, deliverablesProject, token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not prepare Google Drive.");
    } finally {
      setIsConnectingDrive(false);
    }
  }

  async function uploadDeliverable(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length || !token || !driveAccessToken || !deliverablesProject) return;
    setIsUploadingDeliverable(true);
    setError("");
    try {
      const folder = projectDriveFolderId
        ? { id: projectDriveFolderId }
        : await ensureProjectDriveFolder(driveAccessToken, deliverablesProject, token);
      for (const file of files) {
        const uploaded = await uploadToGoogleDrive(driveAccessToken, folder.id, file);
        await makeGoogleDriveFilePublic(driveAccessToken, uploaded.id);
        await saveDriveRecord(
          {
            ...uploaded,
            projectId: deliverablesProject.id,
            kind: "deliverable"
          },
          token
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload this deliverable.");
    } finally {
      event.target.value = "";
      setIsUploadingDeliverable(false);
    }
  }

  const totals = useMemo(() => {
    return {
      bookedRevenue: projects.reduce((sum, project) => sum + project.worth, 0),
      active: projects.filter((project) => project.status === "active" || project.status === "on_hold").length,
      linkedContracts: projects.reduce((sum, project) => sum + project.linkedContractCount, 0),
      linkedInvoices: projects.reduce((sum, project) => sum + project.linkedInvoiceCount, 0)
    };
  }, [projects]);

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) ?? null,
    [activeProjectId, projects]
  );
  const selectedClient = useMemo(() => clients.find((client) => client.id === draft.clientId), [clients, draft.clientId]);
  const eligibleProposals = useMemo(
    () => proposals.filter((proposal) => proposal.status === "accepted" && (proposal.clientId === draft.clientId || (!proposal.clientId && selectedClient?.email && proposal.contactEmail === selectedClient.email))),
    [draft.clientId, proposals, selectedClient?.email]
  );
  const eligibleContracts = useMemo(
    () => contracts.filter((contract) =>
      (contract.clientId === draft.clientId || Boolean(draft.proposalId && contract.proposalId === draft.proposalId)) &&
      (!draft.proposalId || !contract.proposalId || contract.proposalId === draft.proposalId)
    ),
    [contracts, draft.clientId, draft.proposalId]
  );

  function selectProposal(proposalId: string) {
    const proposal = proposals.find((item) => item.id === proposalId);
    if (!proposal) {
      updateDraft({ proposalId: "", contractId: "" });
      return;
    }
    const matchingContract = contracts.find((contract) => contract.proposalId === proposal.id);
    updateDraft({
      proposalId: proposal.id,
      contractId: matchingContract?.id ?? "",
      projectName: proposal.title,
      projectWorth: String(proposal.value),
      currency: proposal.currency,
      description: [proposal.scope, proposal.timeline ? `Timeline: ${proposal.timeline}` : "", proposal.clientResponsibilities ? `Client responsibilities: ${proposal.clientResponsibilities}` : ""].filter(Boolean).join("\n\n"),
      draftTasks: (proposal.lineItems.length ? proposal.lineItems : [{ description: proposal.title }]).map((item) => ({ title: item.description, estimatedHours: 0, subtasks: [], priority: "medium" as const, dependsOnTaskIds: [] as string[] }))
    });
  }

  // Filtered Projects List
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        (p.clientName && p.clientName.toLowerCase().includes(term)) ||
        (p.description && p.description.toLowerCase().includes(term));

      if (!matchesSearch) return false;

      if (activeTab === "active") return p.status === "active";
      if (activeTab === "on_hold") return p.status === "on_hold";
      if (activeTab === "completed") return p.status === "completed";
      if (activeTab === "standalone") return p.kind === "standalone";
      return true;
    });
  }, [projects, searchTerm, activeTab]);

  function resetComposer() {
    setDraft(emptyDraft());
    setComposerMode("create");
    setActiveProjectId(null);
    setError("");
    setIsSaving(false);
  }

  function handleComposerOpenChange(nextOpen: boolean) {
    setIsComposerOpen(nextOpen);
    if (!nextOpen) {
      resetComposer();
    }
  }

  function openCreateComposer() {
    resetComposer();
    setComposerMode("create");
    setIsComposerOpen(true);
  }

  function openEditComposer(project: Project) {
    setComposerMode("edit");
    setActiveProjectId(project.id);
    setDraft(draftFromProject(project));
    setError("");
    setIsSaving(false);
    setIsComposerOpen(true);
  }

  function updateDraft(next: Partial<ProjectDraft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  function addSubtask() {
    if (!draft.subtaskTitle.trim()) {
      return;
    }

    updateDraft({
      draftSubtasks: [
        ...draft.draftSubtasks,
        {
          title: draft.subtaskTitle.trim(),
          estimatedHours: draft.subtaskHours ? Number(draft.subtaskHours) : 0
        }
      ],
      subtaskTitle: "",
      subtaskHours: ""
    });
  }

  function addTask() {
    if (!draft.taskTitle.trim()) {
      return;
    }

    updateDraft({
      draftTasks: [
        ...draft.draftTasks,
        {
          title: draft.taskTitle.trim(),
          estimatedHours: draft.taskHours ? Number(draft.taskHours) : 0,
          subtasks: draft.draftSubtasks,
          priority: "medium" as const,
          dependsOnTaskIds: []
        }
      ],
      taskTitle: "",
      taskHours: "",
      draftSubtasks: []
    });
  }

  function removeDraftTask(index: number) {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    updateDraft({
      draftTasks: draft.draftTasks.filter((_, idx) => idx !== index)
    });
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");
    setIsSaving(true);

    const payload = {
      name: draft.projectName,
      kind: draft.projectType,
      ...(draft.projectType === "client_linked" ? { clientId: draft.clientId } : {}),
      ...(draft.proposalId ? { proposalId: draft.proposalId } : {}),
      ...(draft.contractId ? { contractId: draft.contractId } : {}),
      worth: draft.projectWorth ? Number(draft.projectWorth) : 0,
      currency: draft.currency,
      dueDate: draft.projectDeadline || undefined,
      estimatedHours: draft.estimatedHours ? Number(draft.estimatedHours) : 0,
      description: draft.description || undefined,
      tasks: draft.draftTasks,
      ...(composerMode === "edit" && draft.status ? { status: draft.status } : {})
    };

    try {
      if (composerMode === "create") {
        const created = await apiPost<Project>("/v1/projects", payload, token);
        updateProjects((current) => [created, ...current]);
      } else if (activeProject) {
        const updated = await apiPatch<Project>(`/v1/projects/${activeProject.id}`, payload, token);
        updateProjects((current) => current.map((project) => (project.id === updated.id ? updated : project)));
      }

      handleComposerOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not ${composerMode} project.`);
      setIsSaving(false);
    }
  }

  async function archiveProject(project: Project) {
    if (!token) {
      return;
    }

    if (!window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
      return;
    }

    setError("");

    try {
      const archived = await apiDelete<Project>(`/v1/projects/${project.id}`, token);
      updateProjects((current) => current.filter((item) => item.id !== archived.id));

      if (activeProjectId === project.id) {
        handleComposerOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete project.");
    }
  }

  function formatMoney(amount: number, curr = "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: curr,
      maximumFractionDigits: 0
    }).format(amount);
  }

  return (
    <>
    <section className="space-y-8 pb-12">
      {/* Header & Primary Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="projects-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <FolderKanban className="h-3 w-3" /> Do the work
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Projects</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Keep the promise, the plan, and every client-facing milestone moving together.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            data-tour="projects-create"
            onClick={openCreateComposer}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </button>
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

      {/* Executive Bento Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" data-tour="projects-metrics">
        {/* Large Booked Revenue spanning 2 columns */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="group rounded-2xl border border-border/60 bg-card p-5 sm:p-6 sm:col-span-2 relative overflow-hidden transition-all duration-300 hover:border-primary/40">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block relative z-10">Booked Revenue</span>
          <div className="mt-2 flex flex-col relative z-10">
            <span className="text-4xl font-extrabold text-foreground tabular-nums tracking-tight">{formatMoney(totals.bookedRevenue)}</span>
            <span className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5 text-emerald-500" /> Total project worth</span>
          </div>
        </motion.div>

        {/* Regular Metric Cards */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Active Deliveries</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{totals.active}</span>
            <FolderKanban className="h-4 w-4 text-blue-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">In-progress</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Linked Contracts</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{totals.linkedContracts}</span>
            <FileText className="h-4 w-4 text-purple-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Legal documents attached</span>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Linked Invoices</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{totals.linkedInvoices}</span>
            <Receipt className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Billing records tied</span>
        </motion.div>
      </div>

      {/* Main Content Card: Data Table & Toolbar */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden" data-tour="projects-list">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-border/60 space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Live Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search projects by title, client name..."
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <XCircle className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="text-xs text-muted-foreground font-medium">
              Showing <span className="font-semibold text-foreground">{filteredProjects.length}</span> of {projects.length} projects
            </div>
          </div>

          {/* Filter Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", label: `All Projects (${projects.length})` },
              { id: "active", label: `Active (${projects.filter((p) => p.status === "active").length})` },
              { id: "on_hold", label: `On Hold (${projects.filter((p) => p.status === "on_hold").length})` },
              { id: "completed", label: `Completed (${projects.filter((p) => p.status === "completed").length})` },
              { id: "standalone", label: `Standalone (${projects.filter((p) => p.kind === "standalone").length})` }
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
                <th className="px-5 py-3.5">Project Name & Status</th>
                <th className="px-5 py-3.5">Client Account</th>
                <th className="px-5 py-3.5">Worth</th>
                <th className="px-5 py-3.5">Deadline</th>
                <th className="px-5 py-3.5">Delivery Scope</th>
                <th className="px-5 py-3.5">Linked Documents</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredProjects.map((project) => {
                const clientName = project.clientName ?? "Standalone Project";
                const avatarBg = project.clientName ? getAvatarColor(project.clientName) : "hsl(215, 20%, 50%)";
                const initials = project.clientName ? getInitials(project.clientName) : "SA";
                const deliverableCount = projectDeliverables(project.id).length;

                return (
                  <tr key={project.id} className="group hover:bg-muted/40 transition-colors duration-300">
                    {/* Project Name & Status */}
                    <td className="px-5 py-4">
                      <div className="font-bold text-foreground group-hover:text-primary transition-colors duration-300 flex items-center gap-2">
                        {project.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground capitalize">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              project.status === "completed"
                                ? "bg-emerald-500"
                                : project.status === "on_hold"
                                ? "bg-amber-500"
                                : "bg-blue-500"
                            }`}
                          />
                          {project.status.replace(/_/g, " ")}
                        </span>

                        <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border/40">
                          {project.kind === "client_linked" ? "Client Linked" : "Standalone"}
                        </span>
                      </div>
                    </td>

                    {/* Client Account */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-bold text-white text-[10px]"
                          style={{ backgroundColor: avatarBg }}
                        >
                          {initials}
                        </div>
                        <span className="text-xs font-semibold text-foreground">{clientName}</span>
                      </div>
                    </td>

                    {/* Worth */}
                    <td className="px-5 py-4 font-mono font-bold text-foreground tabular-nums">
                      {formatMoney(project.worth, project.currency)}
                    </td>

                    {/* Deadline */}
                    <td className="px-5 py-4">
                      {project.dueDate ? (
                        <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{new Date(project.dueDate).toLocaleDateString()}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">No deadline</span>
                      )}
                    </td>

                    {/* Delivery Scope */}
                    <td className="px-5 py-4">
                      <div className="space-y-0.5 text-xs">
                        <span className="font-semibold text-foreground tabular-nums">{project.estimatedHours}h planned</span>
                        <div className="text-[11px] text-muted-foreground">
                          {project.tasks.length} task{project.tasks.length === 1 ? "" : "s"} scheduled
                        </div>
                      </div>
                    </td>

                    {/* Linked Documents */}
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {project.linkedContractCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-md">
                            <FileText className="h-3 w-3" /> {project.linkedContractCount} Contract{project.linkedContractCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {project.linkedInvoiceCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                            <Receipt className="h-3 w-3" /> {project.linkedInvoiceCount} Invoice{project.linkedInvoiceCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {deliverableCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                            <HardDrive className="h-3 w-3" /> {deliverableCount} Deliverable{deliverableCount === 1 ? "" : "s"}
                          </span>
                        )}
                        {project.linkedContractCount === 0 && project.linkedInvoiceCount === 0 && deliverableCount === 0 && (
                          <span className="text-xs text-muted-foreground/60 italic">No docs linked</span>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100">
                        <button
                          onClick={() => openDeliverables(project)}
                          aria-label={`Manage deliverables for ${project.name}`}
                          className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors"
                          title="Upload & Share Deliverables"
                        >
                          <HardDrive className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => copyProjectLink(project)}
                          aria-label={`Copy client portal link for ${project.name}`}
                          className="inline-flex items-center gap-1 p-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                          title="Copy Client Portal Link"
                        >
                          {copiedProjectId === project.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        {project.kind === "client_linked" && (
                          <button
                            onClick={() => sendProjectEmail(project)}
                            disabled={sendingEmailId === project.id}
                            aria-label={`Send portal link to ${project.clientName}`}
                            className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors disabled:opacity-50"
                            title="Send Portal Link Email"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          onClick={() => shareProjectWhatsApp(project)}
                          aria-label={`Share ${project.name} via WhatsApp`}
                          className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                          title="Share Client Link via WhatsApp"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => openEditComposer(project)}
                          aria-label={`Edit ${project.name}`}
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                          title="Edit Project Details & Tasks"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        <button
                          onClick={() => setBoardProject(project)}
                          aria-label={`Open task board for ${project.name}`}
                          className="p-1.5 text-primary hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          title="Open Task Board"
                          id={`open-board-${project.id}`}
                        >
                          <LayoutDashboard className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => archiveProject(project)}
                          aria-label={`Delete ${project.name}`}
                          className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                          title="Delete Project"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProjects.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16">
                    <div className="mx-auto flex max-w-md flex-col items-center justify-center space-y-4 rounded-3xl border border-border/60 bg-card p-10 text-center relative overflow-hidden">
                      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-primary/5 blur-3xl"></div>
                      <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-500/5 blur-3xl"></div>
                      
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted border border-border/80 shadow-xs relative z-10">
                        <FolderKanban className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div className="relative z-10">
                        <p className="text-lg font-bold text-foreground">No projects found</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {searchTerm || activeTab !== "all"
                            ? "Try adjusting your search query or filter tabs."
                            : "Click 'Add Project' to create your first project delivery."}
                        </p>
                      </div>
                      <button
                        onClick={openCreateComposer}
                        className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95 relative z-10"
                      >
                        <Plus className="h-4 w-4" /> Create Project
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={Boolean(deliverablesProject)}
        onOpenChange={(open) => {
          if (!open) {
            setDeliverablesProject(null);
            setProjectDriveFolderId("");
            setError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-xl rounded-2xl border-border bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold text-foreground">
              <HardDrive className="h-5 w-5 text-primary" />
              Project deliverables
            </DialogTitle>
            <DialogDescription>
              Files for {deliverablesProject?.name} are stored in Google Drive and can be opened by anyone with the client portal link.
            </DialogDescription>
          </DialogHeader>

          <input
            ref={deliverableInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={uploadDeliverable}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={connectProjectDrive}
              disabled={isConnectingDrive}
              isLoading={isConnectingDrive}
            >
              {!isConnectingDrive && <HardDrive className="h-4 w-4" />}
              {driveAccessToken ? "Reconnect Drive" : "Connect Google Drive"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => deliverableInputRef.current?.click()}
              disabled={!driveAccessToken || !projectDriveFolderId || isUploadingDeliverable}
              isLoading={isUploadingDeliverable}
            >
              {!isUploadingDeliverable && <Upload className="h-4 w-4" />}
              Upload files
            </Button>
            {deliverablesProject
              ? driveFiles
                  .filter((file) => file.kind === "project_folder" && file.projectId === deliverablesProject.id)
                  .slice(0, 1)
                  .map((folder) => (
                    <a
                      key={folder.id}
                      href={folder.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Open Drive folder
                    </a>
                  ))
              : null}
          </div>

          {!driveAccessToken ? (
            <p className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
              Connect once here. Centralee will automatically create the Projects and project folders, then set client-safe view permissions.
            </p>
          ) : null}

          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
          ) : null}

          <div className="max-h-72 space-y-2 overflow-y-auto">
            {deliverablesProject && projectDeliverables(deliverablesProject.id).length ? (
              projectDeliverables(deliverablesProject.id).map((file) => (
                <a
                  key={file.id}
                  href={file.webViewLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-4 rounded-xl border border-border p-3 transition-colors hover:bg-muted/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{file.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      Anyone with the link can view
                    </span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                </a>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center">
                <p className="text-sm font-semibold text-foreground">No deliverables yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Connect Drive, then upload one or more files.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* CREATE / EDIT PROJECT STUDIO MODAL */}
      <Dialog onOpenChange={handleComposerOpenChange} open={isComposerOpen}>
        <DialogContent className="sm:max-w-2xl rounded-2xl border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                {composerMode === "create" ? "Create a project" : `Edit project: ${activeProject?.name}`}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Configure project setup, worth, deadline, and delivery scope tasks.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-6 mt-3" onSubmit={saveProject}>
            {/* Project Type Toggle */}
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={draft.projectType === "client_linked"}
                onClick={() => updateDraft({ projectType: "client_linked" })}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  draft.projectType === "client_linked"
                    ? "border-primary bg-primary/5 text-primary font-bold shadow-xs"
                    : "border-border/80 text-foreground hover:bg-muted/50"
                }`}
              >
                <div className="flex items-center gap-2 text-sm">
                  <UserCheck className="h-4 w-4" /> Client Linked Delivery
                </div>
                <div className="mt-1 text-[11px] font-normal text-muted-foreground">
                  Attach project directly to a client account for automated contract & invoice tracking.
                </div>
              </button>

              <button
                type="button"
                aria-pressed={draft.projectType === "standalone"}
                onClick={() => updateDraft({ projectType: "standalone", clientId: "", proposalId: "", contractId: "" })}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  draft.projectType === "standalone"
                    ? "border-primary bg-primary/5 text-primary font-bold shadow-xs"
                    : "border-border/80 text-foreground hover:bg-muted/50"
                }`}
              >
                <div className="flex items-center gap-2 text-sm">
                  <Layers className="h-4 w-4 text-indigo-500" /> Standalone Work
                </div>
                <div className="mt-1 text-[11px] font-normal text-muted-foreground">
                  Track internal or pre-sale project work before assigning a client account.
                </div>
              </button>
            </div>

            {/* Basic Project Setup */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <FolderKanban className="h-4 w-4 text-primary" /> Basic Project Information
              </h4>

              {draft.projectType === "client_linked" && (
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Target Client Account *</label>
                  <select
                    required
                    value={draft.clientId}
                    onChange={(e) => updateDraft({ clientId: e.target.value, proposalId: "", contractId: "" })}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Choose client...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.companyName ? `(${c.companyName})` : ""}
                      </option>
                    ))}
                  </select>
                  {draft.clientId && composerMode === "create" ? (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-foreground">Accepted proposal</label>
                        <select
                          value={draft.proposalId}
                          onChange={(event) => selectProposal(event.target.value)}
                          className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="">Create without a proposal</option>
                          {eligibleProposals.map((proposal) => (
                            <option key={proposal.id} value={proposal.id}>{proposal.title} · {formatMoney(proposal.value, proposal.currency)}</option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-muted-foreground">Imports the accepted value, scope, and deliverables.</p>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-foreground">Related contract</label>
                        <select
                          value={draft.contractId}
                          onChange={(event) => updateDraft({ contractId: event.target.value })}
                          className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="">No contract linked</option>
                          {eligibleContracts.map((contract) => (
                            <option key={contract.id} value={contract.id}>{contract.title} · {contract.status.replaceAll("_", " ")}</option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-muted-foreground">Keeps delivery connected to its legal agreement.</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="text-xs font-semibold text-foreground mb-1 block">Project Name *</label>
                  <input
                    required
                    value={draft.projectName}
                    onChange={(e) => updateDraft({ projectName: e.target.value })}
                    placeholder="e.g. Mobile App Redesign"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Project worth ({draft.currency}) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={draft.projectWorth}
                    onChange={(e) => updateDraft({ projectWorth: e.target.value })}
                    placeholder="e.g. 120000"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Target Deadline</label>
                  <input
                    type="date"
                    value={draft.projectDeadline}
                    onChange={(e) => updateDraft({ projectDeadline: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Total Estimated Hours *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={draft.estimatedHours}
                    onChange={(e) => updateDraft({ estimatedHours: e.target.value })}
                    placeholder="e.g. 80"
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {composerMode === "edit" && (
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Project Status</label>
                    <select
                      value={draft.status}
                      onChange={(e) => updateDraft({ status: e.target.value as any })}
                      className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="active">Active Delivery</option>
                      <option value="on_hold">On Hold</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Description & Delivery Notes</label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => updateDraft({ description: e.target.value })}
                  placeholder="Summarize project goals, scope, and key deliverables..."
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none text-xs"
                />
              </div>
            </div>

            {/* Delivery Scope & Task Breakdown Builder */}
            <div className="space-y-4 pt-3 border-t border-border/60">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <ListTodo className="h-4 w-4 text-emerald-600" /> Delivery Scope & Tasks Builder
              </h4>

              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Task Title (e.g. Database Architecture & Schema)"
                      value={draft.taskTitle}
                      onChange={(e) => updateDraft({ taskTitle: e.target.value })}
                      className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      min="0"
                      placeholder="Est. Hours"
                      value={draft.taskHours}
                      onChange={(e) => updateDraft({ taskHours: e.target.value })}
                      className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Subtask Title (e.g. User Auth Table)"
                      value={draft.subtaskTitle}
                      onChange={(e) => updateDraft({ subtaskTitle: e.target.value })}
                      className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="Hours"
                      value={draft.subtaskHours}
                      onChange={(e) => updateDraft({ subtaskHours: e.target.value })}
                      className="w-full rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={addSubtask}
                      className="text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-lg shrink-0"
                    >
                      + Subtask
                    </button>
                  </div>
                </div>

                {draft.draftSubtasks.length > 0 && (
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-1 items-center">
                    <span className="font-semibold text-foreground">Pending subtasks:</span>
                    {draft.draftSubtasks.map((st, i) => (
                      <span key={i} className="bg-muted px-2 py-0.5 rounded-md text-[11px]">
                        {st.title} ({st.estimatedHours}h)
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={addTask}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Task to Schedule
                  </button>
                </div>
              </div>

              {/* Tasks Preview */}
              {draft.draftTasks.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground block">
                    Scheduled Tasks ({draft.draftTasks.length}):
                  </span>
                  {draft.draftTasks.map((t, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-border bg-card flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-foreground">{t.title}</span>
                        <div className="text-[11px] text-muted-foreground">
                          {t.estimatedHours}h planned · {t.subtasks.length} subtasks
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDraftTask(idx)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <Button
                type="submit"
                disabled={isSaving}
                isLoading={isSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                {!isSaving && <CheckCircle2 className="h-4 w-4" />}
                {composerMode === "create" ? "Create Project Delivery" : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>

    {/* Task Board Drawer */}
    <AnimatePresence>
      {boardProject && (
        <TaskBoardDrawer
          project={boardProject}
          onClose={() => setBoardProject(null)}
          onProjectUpdate={(updated) => {
            setProjects((prev) => prev.map((p) => p.id === updated.id ? updated : p));
            setBoardProject(updated);
          }}
          token={token ?? undefined}
        />
      )}
    </AnimatePresence>
    </>
  );
}
