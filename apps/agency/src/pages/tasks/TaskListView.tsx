import { useState, useMemo } from "react";
import { type Project, type ProjectTask } from "@centralee/shared";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
  Clock,
  Calendar,
  AlertCircle,
  ArrowUp,
  Minus,
  ListTodo
} from "lucide-react";

interface TaskListViewProps {
  project: Project;
  onTaskUpdate: (taskId: string, updates: Partial<Pick<ProjectTask, "status" | "priority" | "dueDate" | "phase">>) => Promise<void>;
  onSubtaskUpdate: (taskId: string, subtaskId: string, updates: { status: "todo" | "in_progress" | "done" }) => Promise<void>;
}

type FilterStatus = "all" | "todo" | "in_progress" | "done";
type FilterPriority = "all" | "low" | "medium" | "high";

const PRIORITY_ICON = {
  low: Minus,
  medium: ArrowUp,
  high: AlertCircle
};

const PRIORITY_COLOR = {
  low: "text-muted-foreground",
  medium: "text-amber-500",
  high: "text-rose-500"
};

const STATUS_LABEL: Record<ProjectTask["status"], string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done"
};

function TaskRow({
  task,
  onStatusToggle,
  onSubtaskToggle
}: {
  task: ProjectTask;
  onStatusToggle: (newStatus: ProjectTask["status"]) => void;
  onSubtaskToggle: (subtaskId: string, newStatus: "todo" | "done") => void;
}) {
  const [open, setOpen] = useState(false);
  const PIcon = PRIORITY_ICON[task.priority ?? "medium"];

  const nextStatus: Record<ProjectTask["status"], ProjectTask["status"]> = {
    todo: "in_progress",
    in_progress: "done",
    done: "todo"
  };

  return (
    <motion.div layout className="border-b border-border/40 last:border-0">
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
        {/* Status toggle */}
        <button
          type="button"
          onClick={() => onStatusToggle(nextStatus[task.status])}
          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          aria-label={`Task status: ${STATUS_LABEL[task.status]}`}
        >
          {task.status === "done" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <Circle className={`h-4 w-4 ${task.status === "in_progress" ? "text-primary" : ""}`} />
          )}
        </button>

        {/* Title */}
        <span className={`flex-1 text-sm font-medium ${task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {task.title}
        </span>

        {/* Meta row */}
        <div className="flex shrink-0 items-center gap-3">
          {task.phase && (
            <span className="rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {task.phase}
            </span>
          )}
          {task.dueDate && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {task.dueDate}
            </span>
          )}
          {task.estimatedHours > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              {task.estimatedHours}h
            </span>
          )}
          <PIcon className={`h-3.5 w-3.5 ${PRIORITY_COLOR[task.priority ?? "medium"]}`} strokeWidth={2.5} />
          {task.subtasks.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="text-muted-foreground hover:text-foreground"
              aria-expanded={open}
            >
              {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Subtasks */}
      <AnimatePresence>
        {open && task.subtasks.length > 0 && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-muted/10"
          >
            {task.subtasks.map((subtask) => (
              <li key={subtask.id} className="flex items-center gap-3 border-b border-border/20 pl-11 pr-4 py-2">
                <button
                  type="button"
                  onClick={() => onSubtaskToggle(subtask.id, subtask.status === "done" ? "todo" : "done")}
                  className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={`Subtask ${subtask.status}`}
                >
                  {subtask.status === "done" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Circle className="h-3.5 w-3.5" />
                  )}
                </button>
                <span className={`flex-1 text-[12px] ${subtask.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                  {subtask.title}
                </span>
                {subtask.estimatedHours > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    <Clock className="mr-0.5 inline h-3 w-3" />
                    {subtask.estimatedHours}h
                  </span>
                )}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function TaskListView({ project, onTaskUpdate, onSubtaskUpdate }: TaskListViewProps) {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterPriority, setFilterPriority] = useState<FilterPriority>("all");
  const [filterPhase, setFilterPhase] = useState<string>("all");

  const phases = useMemo(() => {
    const set = new Set<string>();
    project.tasks.forEach((t) => { if (t.phase) set.add(t.phase); });
    return Array.from(set);
  }, [project.tasks]);

  const filtered = project.tasks.filter((t) => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (filterPriority !== "all" && (t.priority ?? "medium") !== filterPriority) return false;
    if (filterPhase !== "all" && (t.phase ?? "") !== filterPhase) return false;
    return true;
  });

  const FilterPill = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
        active ? "bg-foreground text-background" : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  if (project.tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ListTodo className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm font-medium text-muted-foreground">No tasks yet</p>
        <p className="mt-1 text-xs text-muted-foreground/70">Add tasks in the Board tab to see them here.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        {/* Status */}
        <div className="flex items-center gap-1.5">
          {(["all", "todo", "in_progress", "done"] as FilterStatus[]).map((s) => (
            <FilterPill key={s} label={s === "all" ? "All" : STATUS_LABEL[s as ProjectTask["status"]]} active={filterStatus === s} onClick={() => setFilterStatus(s)} />
          ))}
        </div>
        {/* Priority */}
        <div className="flex items-center gap-1.5 border-l border-border/50 pl-2">
          {(["all", "high", "medium", "low"] as FilterPriority[]).map((p) => (
            <FilterPill key={p} label={p === "all" ? "Any priority" : p.charAt(0).toUpperCase() + p.slice(1)} active={filterPriority === p} onClick={() => setFilterPriority(p)} />
          ))}
        </div>
        {/* Phase */}
        {phases.length > 0 && (
          <div className="flex items-center gap-1.5 border-l border-border/50 pl-2">
            <FilterPill label="All phases" active={filterPhase === "all"} onClick={() => setFilterPhase("all")} />
            {phases.map((ph) => (
              <FilterPill key={ph} label={ph} active={filterPhase === ph} onClick={() => setFilterPhase(ph)} />
            ))}
          </div>
        )}
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-auto rounded-xl border border-border/50">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No tasks match your filters.</div>
        ) : (
          <div>
            {filtered.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onStatusToggle={(s) => onTaskUpdate(task.id, { status: s })}
                onSubtaskToggle={(subtaskId, s) => onSubtaskUpdate(task.id, subtaskId, { status: s })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer count */}
      <p className="mt-2 text-right text-[11px] text-muted-foreground">
        Showing {filtered.length} of {project.tasks.length} tasks
      </p>
    </div>
  );
}
