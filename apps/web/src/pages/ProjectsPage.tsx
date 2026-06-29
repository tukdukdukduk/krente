import type { ClientSummary, CreateProjectTask, CreateProjectSubtask, Project } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";

export function ProjectsPage() {
  const { token } = useAuth();
  const [clients, setClients] = useState<ClientSummary["items"]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [projectType, setProjectType] = useState<Project["kind"]>("standalone");
  const [clientId, setClientId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectWorth, setProjectWorth] = useState("");
  const [projectDeadline, setProjectDeadline] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [description, setDescription] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskHours, setTaskHours] = useState("");
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [subtaskHours, setSubtaskHours] = useState("");
  const [draftSubtasks, setDraftSubtasks] = useState<CreateProjectSubtask[]>([]);
  const [draftTasks, setDraftTasks] = useState<CreateProjectTask[]>([]);

  useEffect(() => {
    if (!token) {
      return;
    }

    Promise.all([apiGet<ClientSummary>("/v1/clients", token), apiGet<Project[]>("/v1/projects", token)])
      .then(([clientSummary, nextProjects]) => {
        setClients(clientSummary.items);
        setProjects(nextProjects);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load projects."));
  }, [token]);

  const totals = useMemo(() => {
    return {
      new: projects.filter((project) => project.status === "new").length,
      active: projects.filter((project) => project.status === "active" || project.status === "on_hold").length,
      archived: projects.filter((project) => project.status === "archived").length
    };
  }, [projects]);

  function addSubtask() {
    if (!subtaskTitle.trim()) {
      return;
    }

    setDraftSubtasks((current) => [
      ...current,
      {
        title: subtaskTitle.trim(),
        estimatedHours: subtaskHours ? Number(subtaskHours) : 0
      }
    ]);
    setSubtaskTitle("");
    setSubtaskHours("");
  }

  function addTask() {
    if (!taskTitle.trim()) {
      return;
    }

    setDraftTasks((current) => [
      ...current,
      {
        title: taskTitle.trim(),
        estimatedHours: taskHours ? Number(taskHours) : 0,
        subtasks: draftSubtasks
      }
    ]);
    setTaskTitle("");
    setTaskHours("");
    setDraftSubtasks([]);
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    setError("");

    try {
      const created = await apiPost<Project>(
        "/v1/projects",
        {
          name: projectName,
          kind: projectType,
          ...(projectType === "client_linked" ? { clientId } : {}),
          worth: projectWorth ? Number(projectWorth) : 0,
          dueDate: projectDeadline || undefined,
          estimatedHours: estimatedHours ? Number(estimatedHours) : 0,
          description: description || undefined,
          tasks: draftTasks
        },
        token
      );

      setProjects((current) => [created, ...current]);
      setProjectName("");
      setProjectWorth("");
      setProjectDeadline("");
      setEstimatedHours("");
      setDescription("");
      setClientId("");
      setDraftTasks([]);
      setDraftSubtasks([]);
      setTaskTitle("");
      setTaskHours("");
      setSubtaskTitle("");
      setSubtaskHours("");
      setProjectType("standalone");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Projects</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          Create client-linked or standalone projects with delivery value, estimated time, and structured tasks.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">New projects</p>
          <p className="mt-3 text-2xl font-semibold">{totals.new}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Active projects</p>
          <p className="mt-3 text-2xl font-semibold">{totals.active}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Archived projects</p>
          <p className="mt-3 text-2xl font-semibold">{totals.archived}</p>
        </div>
      </div>

      <form className="grid gap-3 rounded-md border border-line bg-white p-4" onSubmit={createProject}>
        <div>
          <h3 className="text-lg font-semibold">New project</h3>
          <p className="mt-1 text-sm text-neutral-500">
            Link the project to an existing client or create it as a standalone delivery track.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span>Project type</span>
            <select aria-label="Project type" className="rounded border border-line px-3 py-2" onChange={(event) => setProjectType(event.target.value as Project["kind"])} value={projectType}>
              <option value="standalone">Standalone</option>
              <option value="client_linked">Client linked</option>
            </select>
          </label>

          {projectType === "client_linked" ? (
            <label className="grid gap-2 text-sm">
              <span>Client</span>
              <select aria-label="Client" className="rounded border border-line px-3 py-2" onChange={(event) => setClientId(event.target.value)} required value={clientId}>
                <option value="">Choose client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm">
            <span>Project name</span>
            <input aria-label="Project name" className="rounded border border-line px-3 py-2" onChange={(event) => setProjectName(event.target.value)} required value={projectName} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Project worth</span>
            <input aria-label="Project worth" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setProjectWorth(event.target.value)} required type="number" value={projectWorth} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Project deadline</span>
            <input aria-label="Project deadline" className="rounded border border-line px-3 py-2" onChange={(event) => setProjectDeadline(event.target.value)} type="date" value={projectDeadline} />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-1">
          <label className="grid gap-2 text-sm">
            <span>Estimated hours</span>
            <input aria-label="Estimated hours" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setEstimatedHours(event.target.value)} required type="number" value={estimatedHours} />
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span>Description</span>
          <textarea className="rounded border border-line px-3 py-2" onChange={(event) => setDescription(event.target.value)} value={description} />
        </label>

        <div className="grid gap-3 rounded border border-line p-3">
          <h4 className="font-medium">Tasks</h4>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span>Task title</span>
              <input aria-label="Task title" className="rounded border border-line px-3 py-2" onChange={(event) => setTaskTitle(event.target.value)} value={taskTitle} />
            </label>
            <label className="grid gap-2 text-sm">
              <span>Task hours</span>
              <input aria-label="Task hours" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setTaskHours(event.target.value)} type="number" value={taskHours} />
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span>Subtask title</span>
              <input aria-label="Subtask title" className="rounded border border-line px-3 py-2" onChange={(event) => setSubtaskTitle(event.target.value)} value={subtaskTitle} />
            </label>
            <label className="grid gap-2 text-sm">
              <span>Subtask hours</span>
              <input aria-label="Subtask hours" className="rounded border border-line px-3 py-2" min="0" onChange={(event) => setSubtaskHours(event.target.value)} type="number" value={subtaskHours} />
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
          {draftSubtasks.length > 0 ? (
            <p className="text-sm text-neutral-500">
              Pending subtasks: {draftSubtasks.map((subtask) => subtask.title).join(", ")}
            </p>
          ) : null}
          {draftTasks.length > 0 ? (
            <div className="space-y-2 text-sm">
              {draftTasks.map((task) => (
                <div className="rounded border border-line px-3 py-2" key={task.title}>
                  <div className="font-medium">{task.title}</div>
                  <div className="text-neutral-500">
                    {task.estimatedHours}h / {task.subtasks.length} subtask{task.subtasks.length === 1 ? "" : "s"}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <button className="rounded bg-neutral-900 px-4 py-2 text-white" type="submit">
          Create project
        </button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </form>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-neutral-500">
            <tr>
              <th className="p-3">Project</th>
              <th className="p-3">Client</th>
              <th className="p-3">Worth</th>
              <th className="p-3">Deadline</th>
              <th className="p-3">Time</th>
              <th className="p-3">Tasks</th>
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
                <td className="p-3">{project.estimatedHours}h</td>
                <td className="p-3">
                  {project.tasks.length} task{project.tasks.length === 1 ? "" : "s"}
                </td>
              </tr>
            ))}
            {projects.length === 0 ? (
              <tr>
                <td className="p-4 text-neutral-500" colSpan={5}>
                  No projects yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
