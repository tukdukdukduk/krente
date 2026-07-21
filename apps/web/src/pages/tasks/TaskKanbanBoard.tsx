import { useState, useRef, type DragEvent } from "react";
import { type Project, type ProjectTask } from "@centralee/shared";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  ChevronDown,
  ChevronRight,
  Calendar,
  AlertCircle,
  Minus,
  ArrowUp,
  Plus,
  CheckCircle2,
  Circle
} from "lucide-react";

interface TaskKanbanBoardProps {
  project: Project;
  onTaskUpdate: (taskId: string, updates: Partial<Pick<ProjectTask, "status" | "phase" | "priority" | "dueDate">>) => Promise<void>;
  onAddTask: (title: string, column: ProjectTask["status"]) => Promise<void>;
  isUpdating?: boolean;
}

const COLUMNS: { id: ProjectTask["status"]; label: string; description: string }[] = [
  { id: "todo", label: "To Do", description: "Not yet started" },
  { id: "in_progress", label: "In Progress", description: "Actively being worked on" },
  { id: "done", label: "Done", description: "Completed" }
];

const PRIORITY_CONFIG = {
  low: { icon: Minus, color: "var(--muted-foreground)", label: "Low" },
  medium: { icon: ArrowUp, color: "hsl(38 92% 50%)", label: "Medium" },
  high: { icon: AlertCircle, color: "hsl(0 84% 60%)", label: "High" }
} as const;

function PriorityDot({ priority }: { priority: ProjectTask["priority"] }) {
  const config = PRIORITY_CONFIG[priority ?? "medium"];
  const Icon = config.icon;
  return (
    <span
      title={`Priority: ${config.label}`}
      style={{ color: config.color }}
      className="inline-flex items-center"
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
    </span>
  );
}

function TaskCard({
  task,
  onDragStart,
  onStatusCycle,
  isUpdating
}: {
  task: ProjectTask;
  onDragStart: (e: DragEvent<HTMLDivElement>, taskId: string) => void;
  onStatusCycle: (taskId: string, newStatus: ProjectTask["status"]) => void;
  isUpdating?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const doneSubtasks = task.subtasks.filter((s) => s.status === "done").length;
  const totalSubtasks = task.subtasks.length;

  const cycleStatus = () => {
    const cycle: Record<ProjectTask["status"], ProjectTask["status"]> = {
      todo: "in_progress",
      in_progress: "done",
      done: "todo"
    };
    onStatusCycle(task.id, cycle[task.status]);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      draggable
      onDragStart={(e) => onDragStart(e as unknown as DragEvent<HTMLDivElement>, task.id)}
      className="group cursor-grab rounded-lg border border-border/60 bg-card p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
      style={{ opacity: isUpdating ? 0.6 : 1 }}
    >
      {/* Top row */}
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={cycleStatus}
          className="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-foreground"
          aria-label={`Mark task as ${task.status === "done" ? "to-do" : task.status === "todo" ? "in-progress" : "done"}`}
        >
          {task.status === "done" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <Circle className="h-4 w-4" />
          )}
        </button>
        <p
          className={`flex-1 text-sm font-medium leading-snug text-foreground ${task.status === "done" ? "line-through text-muted-foreground" : ""}`}
        >
          {task.title}
        </p>
        <PriorityDot priority={task.priority ?? "medium"} />
      </div>

      {/* Phase + due date */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-6">
        {task.phase && (
          <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {task.phase}
          </span>
        )}
        {task.dueDate && (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {task.dueDate}
          </span>
        )}
        {task.estimatedHours > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            {task.estimatedHours}h
          </span>
        )}
      </div>

      {/* Subtasks */}
      {totalSubtasks > 0 && (
        <div className="mt-2 pl-6">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            {doneSubtasks}/{totalSubtasks} subtasks
          </button>
          <AnimatePresence>
            {expanded && (
              <motion.ul
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-1.5 space-y-1 overflow-hidden"
              >
                {task.subtasks.map((subtask) => (
                  <li key={subtask.id} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    {subtask.status === "done" ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-3 w-3 shrink-0" />
                    )}
                    <span className={subtask.status === "done" ? "line-through" : ""}>{subtask.title}</span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

function AddTaskRow({ onAdd }: { onAdd: (title: string) => void }) {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed) {
      onAdd(trimmed);
      setValue("");
      setActive(false);
    }
  };

  if (!active) {
    return (
      <button
        type="button"
        onClick={() => { setActive(true); setTimeout(() => inputRef.current?.focus(), 50); }}
        className="mt-2 flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
      >
        <Plus className="h-3.5 w-3.5" />
        Add task
      </button>
    );
  }

  return (
    <div className="mt-2">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") { setActive(false); setValue(""); }
        }}
        placeholder="Task title…"
        className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60 focus:ring-1 focus:ring-primary/30"
      />
      <div className="mt-1.5 flex gap-1.5">
        <button type="button" onClick={submit} className="rounded px-2 py-0.5 text-[11px] font-medium text-primary hover:underline">
          Add
        </button>
        <button type="button" onClick={() => { setActive(false); setValue(""); }} className="rounded px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">
          Cancel
        </button>
      </div>
    </div>
  );
}

export function TaskKanbanBoard({ project, onTaskUpdate, onAddTask, isUpdating }: TaskKanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ProjectTask["status"] | null>(null);

  const tasksByStatus = (status: ProjectTask["status"]) =>
    project.tasks.filter((t) => t.status === status);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, taskId: string) => {
    setDraggingId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetStatus: ProjectTask["status"]) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId && draggingId) {
      const task = project.tasks.find((t) => t.id === taskId);
      if (task && task.status !== targetStatus) {
        onTaskUpdate(taskId, { status: targetStatus });
      }
    }
    setDraggingId(null);
    setDragOverCol(null);
  };

  const handleStatusCycle = (taskId: string, newStatus: ProjectTask["status"]) => {
    onTaskUpdate(taskId, { status: newStatus });
  };

  const totalTasks = project.tasks.length;
  const doneTasks = project.tasks.filter((t) => t.status === "done").length;

  return (
    <div className="flex h-full flex-col">
      {/* Board progress bar */}
      {totalTasks > 0 && (
        <div className="mb-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.round((doneTasks / totalTasks) * 100)}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {doneTasks}/{totalTasks} done
          </span>
        </div>
      )}

      {/* Columns */}
      <div className="grid flex-1 grid-cols-3 gap-4 overflow-hidden">
        {COLUMNS.map((col) => {
          const tasks = tasksByStatus(col.id);
          const isOver = dragOverCol === col.id;

          return (
            <div
              key={col.id}
              role="region"
              aria-label={col.label}
              className="flex flex-col rounded-xl border border-border/50 bg-muted/20 p-3"
              onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id); }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e as unknown as DragEvent<HTMLDivElement>, col.id)}
              style={{
                borderColor: isOver ? "hsl(var(--primary) / 0.4)" : undefined,
                background: isOver ? "hsl(var(--primary) / 0.03)" : undefined,
                transition: "border-color 0.15s, background 0.15s"
              }}
            >
              {/* Column header */}
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {col.label}
                  </h3>
                </div>
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground">
                  {tasks.length}
                </span>
              </div>

              {/* Task cards */}
              <div className="flex-1 space-y-2 overflow-y-auto">
                <AnimatePresence>
                  {tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onDragStart={handleDragStart}
                      onStatusCycle={handleStatusCycle}
                      isUpdating={isUpdating && draggingId === task.id}
                    />
                  ))}
                </AnimatePresence>

                {tasks.length === 0 && (
                  <div className="flex items-center justify-center py-8 text-[12px] text-muted-foreground/50">
                    Drop tasks here
                  </div>
                )}
              </div>

              {/* Add task */}
              <AddTaskRow onAdd={(title) => onAddTask(title, col.id)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
