import {
  clientSummaryItemSchema,
  projectSchema,
  type ClientSummary,
  type CreateProjectTask,
  type CreateProjectSubtask,
  type Project
} from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../auth/AuthProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { apiDelete, apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

type ComposerMode = "create" | "edit";

export const PROJECTS_PAGE_SNAPSHOT_NAME = "projects-page-v1";

const projectsPageSnapshotSchema = z.object({
  clients: z.array(clientSummaryItemSchema),
  projects: z.array(projectSchema)
});

type ProjectsPageSnapshot = z.infer<typeof projectsPageSnapshotSchema>;

type ProjectDraft = {
  projectType: Project["kind"];
  clientId: string;
  projectName: string;
  projectWorth: string;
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
    projectName: "",
    projectWorth: "",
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

function badgeLabel(count: number, singular: string, plural: string) {
  return `${count} linked ${count === 1 ? singular : plural}`;
}

function taskDraftFromProject(project: Project): CreateProjectTask[] {
  return project.tasks.map((task) => ({
    title: task.title,
    estimatedHours: task.estimatedHours,
    subtasks: task.subtasks.map((subtask) => ({
      title: subtask.title,
      estimatedHours: subtask.estimatedHours
    }))
  }));
}

function draftFromProject(project: Project): ProjectDraft {
  return {
    projectType: project.kind,
    clientId: project.clientId ?? "",
    projectName: project.name,
    projectWorth: String(project.worth),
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

function LinkBadge({ count, label }: { count: number; label: string }) {
  return (
    <span
      aria-label={label}
      className="inline-flex items-center rounded-full border border-line bg-neutral-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-600"
    >
      {count}
    </span>
  );
}

function projectTypeSummary(kind: Project["kind"]) {
  return kind === "client_linked"
    ? "Tie delivery, value, and linked client records together from the start."
    : "Track internal or pre-sale work before it belongs to a client record.";
}

export function ProjectsPage() {
  const { token, session } = useAuth();
  const [clients, setClients] = useState<ClientSummary["items"]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [composerMode, setComposerMode] = useState<ComposerMode>("create");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);
  const clientsRef = useRef(clients);
  const projectsRef = useRef(projects);
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;

  async function fetchData(authToken: string): Promise<ProjectsPageSnapshot> {
    const [clientSummary, nextProjects] = await Promise.all([
      apiGet<ClientSummary>("/v1/clients", authToken),
      apiGet<Project[]>("/v1/projects", authToken)
    ]);

    return {
      clients: clientSummary.items,
      projects: nextProjects
    };
  }

  function applySnapshot(snapshot: ProjectsPageSnapshot) {
    clientsRef.current = snapshot.clients;
    projectsRef.current = snapshot.projects;
    setClients(snapshot.clients);
    setProjects(snapshot.projects);
  }

  function saveSnapshot(nextProjects: Project[], nextClients = clientsRef.current) {
    saveWorkspaceSnapshot(snapshotScope, PROJECTS_PAGE_SNAPSHOT_NAME, {
      clients: nextClients,
      projects: nextProjects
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

    return () => {
      isCurrent = false;
    };
  }, [snapshotScope, token]);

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
          subtasks: draft.draftSubtasks
        }
      ],
      taskTitle: "",
      taskHours: "",
      draftSubtasks: []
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
      worth: draft.projectWorth ? Number(draft.projectWorth) : 0,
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

  return (
    <section className="space-y-8">
      <div className="rounded-md border border-line bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
            <h2 className="mt-2 text-3xl font-semibold">Projects</h2>
            <p className="mt-3 text-neutral-600">
              Add project value once and let project revenue flow into pipeline reporting automatically. Linked contracts and invoices stay visible from the project list so delivery and money are not split across pages.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              onClick={openCreateComposer}
              type="button"
            >
              Add project
            </button>
            <Link
              className="inline-flex items-center justify-center rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-neutral-50"
              to="/pipeline"
            >
              Open pipeline
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Booked revenue</p>
          <p className="mt-3 text-2xl font-semibold">INR {totals.bookedRevenue}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Active projects</p>
          <p className="mt-3 text-2xl font-semibold">{totals.active}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Linked contracts</p>
          <p className="mt-3 text-2xl font-semibold">{totals.linkedContracts}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Linked invoices</p>
          <p className="mt-3 text-2xl font-semibold">{totals.linkedInvoices}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Project</th>
              <th className="p-3">Client</th>
              <th className="p-3">Worth</th>
              <th className="p-3">Deadline</th>
              <th className="p-3">Delivery</th>
              <th className="p-3">Links</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr className="border-b border-line last:border-0" key={project.id}>
                <td className="p-3">
                  <div className="font-medium">{project.name}</div>
                  <div className="text-neutral-500">{project.status.replace(/_/g, " ")}</div>
                </td>
                <td className="p-3">{project.clientName ?? "Standalone"}</td>
                <td className="p-3">{project.currency} {project.worth}</td>
                <td className="p-3">{project.dueDate ?? "No deadline"}</td>
                <td className="p-3">
                  <div>{project.estimatedHours}h planned</div>
                  <div className="text-neutral-500">
                    {project.tasks.length} task{project.tasks.length === 1 ? "" : "s"}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {project.linkedContractCount > 0 ? (
                      <LinkBadge
                        count={project.linkedContractCount}
                        label={badgeLabel(project.linkedContractCount, "contract", "contracts")}
                      />
                    ) : null}
                    {project.linkedInvoiceCount > 0 ? (
                      <LinkBadge
                        count={project.linkedInvoiceCount}
                        label={badgeLabel(project.linkedInvoiceCount, "invoice", "invoices")}
                      />
                    ) : null}
                    {project.linkedContractCount === 0 && project.linkedInvoiceCount === 0 ? (
                      <span className="text-neutral-500">No linked docs</span>
                    ) : null}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="rounded border border-line px-3 py-2 font-medium text-ink transition-colors hover:bg-neutral-50"
                      onClick={() => openEditComposer(project)}
                      type="button"
                    >
                      Edit {project.name}
                    </button>
                    <button
                      className="rounded border border-red-200 px-3 py-2 font-medium text-red-700 transition-colors hover:bg-red-50"
                      onClick={() => archiveProject(project)}
                      type="button"
                    >
                      Delete {project.name}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 ? (
              <tr>
                <td className="p-0" colSpan={7}>
                  <div className="flex flex-col gap-3 px-4 py-8 text-sm text-neutral-600">
                    <div>
                      <p className="font-medium text-ink">No projects yet.</p>
                      <p className="mt-1">Add a project to capture booked revenue, delivery scope, and linked contract or invoice activity in one place.</p>
                    </div>
                    <div>
                      <button
                        className="rounded border border-line px-3 py-2 font-medium text-ink transition-colors hover:bg-neutral-50"
                        onClick={openCreateComposer}
                        type="button"
                      >
                        Add first project
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Dialog onOpenChange={handleComposerOpenChange} open={isComposerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{composerMode === "create" ? "Add project" : "Edit project"}</DialogTitle>
            <DialogDescription>
              Capture the project once. Pipeline revenue updates from the saved project value, and linked records stay attached to the project automatically.
            </DialogDescription>
          </DialogHeader>

          <form className="grid gap-4" onSubmit={saveProject}>
            <div className="grid gap-3 rounded border border-line p-4 md:grid-cols-2">
              <button
                aria-pressed={draft.projectType === "client_linked"}
                className={`rounded border px-4 py-3 text-left text-sm font-semibold transition-colors ${draft.projectType === "client_linked" ? "border-accent bg-accent/5 text-accent" : "border-line text-ink hover:bg-neutral-50"}`}
                onClick={() => updateDraft({ projectType: "client_linked" })}
                type="button"
              >
                Client linked
                <div className="mt-1 text-xs font-normal text-neutral-500">
                  {projectTypeSummary("client_linked")}
                </div>
              </button>
              <button
                aria-pressed={draft.projectType === "standalone"}
                className={`rounded border px-4 py-3 text-left text-sm font-semibold transition-colors ${draft.projectType === "standalone" ? "border-accent bg-accent/5 text-accent" : "border-line text-ink hover:bg-neutral-50"}`}
                onClick={() => updateDraft({ projectType: "standalone", clientId: "" })}
                type="button"
              >
                Standalone
                <div className="mt-1 text-xs font-normal text-neutral-500">
                  {projectTypeSummary("standalone")}
                </div>
              </button>
            </div>

            <div className="grid gap-3 rounded border border-line p-4">
              <div>
                <h3 className="text-base font-semibold">Project setup</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Use this one surface for the client, money, timeline, and delivery notes.
                </p>
              </div>

              {draft.projectType === "client_linked" ? (
                <label className="grid gap-2 text-sm">
                  <span>Client</span>
                  <select
                    aria-label="Client"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateDraft({ clientId: event.target.value })}
                    required
                    value={draft.clientId}
                  >
                    <option value="">Choose client</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <div className="grid gap-3 md:grid-cols-3">
                <label className="grid gap-2 text-sm">
                  <span>Project name</span>
                  <input
                    aria-label="Project name"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateDraft({ projectName: event.target.value })}
                    required
                    value={draft.projectName}
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Project worth</span>
                  <input
                    aria-label="Project worth"
                    className="rounded border border-line px-3 py-2"
                    min="0"
                    onChange={(event) => updateDraft({ projectWorth: event.target.value })}
                    required
                    type="number"
                    value={draft.projectWorth}
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Project deadline</span>
                  <input
                    aria-label="Project deadline"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateDraft({ projectDeadline: event.target.value })}
                    type="date"
                    value={draft.projectDeadline}
                  />
                </label>
              </div>

              <label className="grid gap-2 text-sm">
                <span>Estimated hours</span>
                <input
                  aria-label="Estimated hours"
                  className="rounded border border-line px-3 py-2"
                  min="0"
                  onChange={(event) => updateDraft({ estimatedHours: event.target.value })}
                  required
                  type="number"
                  value={draft.estimatedHours}
                />
              </label>

              <label className="grid gap-2 text-sm">
                <span>Description</span>
                <textarea
                  aria-label="Description"
                  className="rounded border border-line px-3 py-2"
                  onChange={(event) => updateDraft({ description: event.target.value })}
                  value={draft.description}
                />
              </label>
            </div>

            <div className="grid gap-3 rounded border border-line p-3">
              <div>
                <h4 className="font-medium">Delivery plan</h4>
                <p className="mt-1 text-sm text-neutral-500">
                  Break the project down here so the scope lives beside the money, not in another tool.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-2 text-sm">
                  <span>Task title</span>
                  <input
                    aria-label="Task title"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateDraft({ taskTitle: event.target.value })}
                    value={draft.taskTitle}
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Task hours</span>
                  <input
                    aria-label="Task hours"
                    className="rounded border border-line px-3 py-2"
                    min="0"
                    onChange={(event) => updateDraft({ taskHours: event.target.value })}
                    type="number"
                    value={draft.taskHours}
                  />
                </label>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-2 text-sm">
                  <span>Subtask title</span>
                  <input
                    aria-label="Subtask title"
                    className="rounded border border-line px-3 py-2"
                    onChange={(event) => updateDraft({ subtaskTitle: event.target.value })}
                    value={draft.subtaskTitle}
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span>Subtask hours</span>
                  <input
                    aria-label="Subtask hours"
                    className="rounded border border-line px-3 py-2"
                    min="0"
                    onChange={(event) => updateDraft({ subtaskHours: event.target.value })}
                    type="number"
                    value={draft.subtaskHours}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="rounded border border-line px-3 py-2" onClick={addSubtask} type="button">
                  Add subtask
                </button>
                <button className="rounded border border-line px-3 py-2" onClick={addTask} type="button">
                  Add task
                </button>
              </div>
              {draft.draftSubtasks.length > 0 ? (
                <p className="text-sm text-neutral-500">
                  Pending subtasks: {draft.draftSubtasks.map((subtask) => subtask.title).join(", ")}
                </p>
              ) : null}
              {draft.draftTasks.length > 0 ? (
                <div className="space-y-2 text-sm">
                  {draft.draftTasks.map((task) => (
                    <div className="rounded border border-line px-3 py-2" key={`${task.title}-${task.estimatedHours}`}>
                      <div className="font-medium">{task.title}</div>
                      <div className="text-neutral-500">
                        {task.estimatedHours}h / {task.subtasks.length} subtask{task.subtasks.length === 1 ? "" : "s"}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {composerMode === "create" ? "Create project" : "Save project"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
