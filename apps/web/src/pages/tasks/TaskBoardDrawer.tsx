import { useState, useCallback, useEffect, useRef } from "react";
import { type Project, type ProjectTask, type UpdateProjectTask, type UpdateProjectSubtask } from "@centralee/shared";
import { motion, AnimatePresence } from "motion/react";
import { X, LayoutDashboard, GanttChart, List, DollarSign, LockKeyhole, ArrowRight } from "lucide-react";
import { useAuth } from "../../auth/AuthProvider";
import { useBilling } from "../../billing/BillingProvider";
import { apiPatch, apiPatchLocalFirst, isEntitlementError } from "../../lib/apiClient";
import { TaskKanbanBoard } from "./TaskKanbanBoard";
import { TaskGanttTimeline } from "./TaskGanttTimeline";
import { TaskListView } from "./TaskListView";
import { ProjectBudgetPanel } from "./ProjectBudgetPanel";

type Tab = "board" | "timeline" | "list" | "budget";

const TABS: { id: Tab; label: string; Icon: React.ElementType; gated?: boolean }[] = [
  { id: "board", label: "Board", Icon: LayoutDashboard, gated: true },
  { id: "timeline", label: "Timeline", Icon: GanttChart, gated: true },
  { id: "list", label: "List", Icon: List },
  { id: "budget", label: "Budget", Icon: DollarSign }
];

function LockedOverlay({ featureLabel }: { featureLabel: string }) {
  const { openUpgrade } = useBilling();
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm">
      <div className="max-w-xs text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#0b3429] text-[#d8f06f]">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
          {featureLabel} is ready when you are.
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Upgrade to Operational or higher to unlock Kanban boards, Gantt timelines, task dependencies, and workload views.
        </p>
        <button
          type="button"
          onClick={() => openUpgrade({ feature: "taskManagement", featureLabel })}
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0b3429] px-5 text-sm font-bold text-white hover:bg-[#15513f] transition-colors"
        >
          View plans
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface TaskBoardDrawerProps {
  project: Project | null;
  onClose: () => void;
  onProjectUpdate: (updatedProject: Project) => void;
  token?: string;
}

export function TaskBoardDrawer({ project, onClose, onProjectUpdate, token }: TaskBoardDrawerProps) {
  const { token: authToken } = useAuth();
  const { can } = useBilling();
  const activeToken = token ?? authToken ?? undefined;

  const [tab, setTab] = useState<Tab>("board");
  const [localProject, setLocalProject] = useState<Project | null>(project);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUseTasks = can("taskManagement");

  // Keep local copy in sync when parent changes the project
  useEffect(() => {
    setLocalProject(project);
  }, [project]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Close on outside click via backdrop
  const backdropRef = useRef<HTMLDivElement>(null);

  const handleTaskUpdate = useCallback(
    async (taskId: string, updates: UpdateProjectTask) => {
      if (!localProject) return;
      setError(null);

      // Optimistic update — strip null values (null means "clear" on the server)
      const prevProject = localProject;
      const sanitizedUpdates = Object.fromEntries(
        Object.entries(updates).map(([k, v]) => [k, v === null ? undefined : v])
      ) as Partial<ProjectTask>;
      const optimistic: Project = {
        ...localProject,
        tasks: localProject.tasks.map((t) =>
          t.id === taskId ? { ...t, ...sanitizedUpdates } : t
        )
      };
      setLocalProject(optimistic);
      setIsUpdating(true);

      try {
        const updated = await apiPatch<Project>(
          `/v1/projects/${localProject.id}/tasks/${taskId}`,
          updates,
          activeToken
        );
        setLocalProject(updated);
        onProjectUpdate(updated);
      } catch (err) {
        setLocalProject(prevProject);
        if (isEntitlementError(err)) {
          setError("Upgrade to Operational or higher to use the task board.");
        } else {
          setError(err instanceof Error ? err.message : "Could not update task.");
        }
      } finally {
        setIsUpdating(false);
      }
    },
    [localProject, activeToken, onProjectUpdate]
  );

  const handleSubtaskUpdate = useCallback(
    async (taskId: string, subtaskId: string, updates: UpdateProjectSubtask) => {
      if (!localProject) return;
      setError(null);

      const prevProject = localProject;
      const sanitizedSubtaskUpdates = Object.fromEntries(
        Object.entries(updates).map(([k, v]) => [k, v === null ? undefined : v])
      );
      const optimistic: Project = {
        ...localProject,
        tasks: localProject.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((s) => s.id === subtaskId ? { ...s, ...sanitizedSubtaskUpdates } : s)
          };
        })
      };
      setLocalProject(optimistic);
      setIsUpdating(true);

      try {
        const updated = await apiPatch<Project>(
          `/v1/projects/${localProject.id}/tasks/${taskId}/subtasks/${subtaskId}`,
          updates,
          activeToken
        );
        setLocalProject(updated);
        onProjectUpdate(updated);
      } catch (err) {
        setLocalProject(prevProject);
        setError(err instanceof Error ? err.message : "Could not update subtask.");
      } finally {
        setIsUpdating(false);
      }
    },
    [localProject, activeToken, onProjectUpdate]
  );

  const handleAddTask = useCallback(
    async (title: string, initialStatus: ProjectTask["status"]) => {
      if (!localProject) return;
      setError(null);

      // Adding a task requires a full project update
      const newTask: Omit<ProjectTask, "id"> = {
        title,
        status: initialStatus,
        estimatedHours: 0,
        subtasks: [],
        priority: "medium",
        dependsOnTaskIds: [],
      };

      const updatedTasks = [...localProject.tasks, { ...newTask, id: crypto.randomUUID() }];
      const optimistic: Project = { ...localProject, tasks: updatedTasks };
      setLocalProject(optimistic);
      setIsUpdating(true);

      try {
        const updated = await apiPatch<Project>(
          `/v1/projects/${localProject.id}`,
          { tasks: updatedTasks.map(({ id: _id, ...rest }) => rest) },
          activeToken
        );
        setLocalProject(updated);
        onProjectUpdate(updated);
      } catch (err) {
        setLocalProject(localProject);
        setError(err instanceof Error ? err.message : "Could not add task.");
      } finally {
        setIsUpdating(false);
      }
    },
    [localProject, activeToken, onProjectUpdate]
  );

  if (!localProject) return null;

  const totalTasks = localProject.tasks.length;
  const doneTasks = localProject.tasks.filter((t) => t.status === "done").length;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        ref={backdropRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-40 bg-background/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer panel */}
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 340, damping: 36, mass: 0.9 }}
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[min(100vw_-_2rem,_76rem)] flex-col border-l border-border bg-background shadow-2xl"
        role="dialog"
        aria-label={`Task board for ${localProject.name}`}
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-border/60 px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
              {localProject.name}
            </h2>
            <div className="mt-1 flex items-center gap-3">
              {localProject.clientName && (
                <span className="text-sm text-muted-foreground">{localProject.clientName}</span>
              )}
              {totalTasks > 0 && (
                <span className="text-xs text-muted-foreground">
                  {doneTasks}/{totalTasks} tasks done
                </span>
              )}
              {localProject.dueDate && (
                <span className="text-xs text-muted-foreground">Due {localProject.dueDate}</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-4 shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Close task board"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex shrink-0 items-center gap-1 border-b border-border/40 px-6">
          {TABS.map(({ id, label, Icon, gated }) => {
            const isLocked = gated && !canUseTasks;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                  tab === id
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {isLocked && <LockKeyhole className="h-3 w-3 opacity-50" />}
              </button>
            );
          })}

          {/* Saving indicator */}
          <div className="ml-auto flex items-center gap-2 py-3 pr-1">
            {isUpdating && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                Saving…
              </span>
            )}
          </div>
        </div>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="border-b border-rose-500/20 bg-rose-500/10 px-6 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
                <button type="button" onClick={() => setError(null)} className="ml-3 underline">
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab content */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {/* Locked overlay for gated tabs */}
          {TABS.find((t) => t.id === tab)?.gated && !canUseTasks && (
            <LockedOverlay featureLabel="Task Board & Project Views" />
          )}

          <div className="h-full overflow-auto px-6 py-5">
            {tab === "board" && (
              <TaskKanbanBoard
                project={localProject}
                onTaskUpdate={(taskId, updates) => handleTaskUpdate(taskId, updates)}
                onAddTask={handleAddTask}
                isUpdating={isUpdating}
              />
            )}
            {tab === "timeline" && (
              <TaskGanttTimeline
                project={localProject}
                onTaskUpdate={(taskId, updates) => handleTaskUpdate(taskId, updates)}
              />
            )}
            {tab === "list" && (
              <TaskListView
                project={localProject}
                onTaskUpdate={(taskId, updates) => handleTaskUpdate(taskId, updates)}
                onSubtaskUpdate={(taskId, subtaskId, updates) => handleSubtaskUpdate(taskId, subtaskId, updates)}
              />
            )}
            {tab === "budget" && (
              <ProjectBudgetPanel project={localProject} />
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}
