import { useMemo } from "react";
import { type Project, type ProjectTask } from "@centralee/shared";
import { Calendar, Clock, AlertCircle } from "lucide-react";

interface TaskGanttTimelineProps {
  project: Project;
  onTaskUpdate: (taskId: string, updates: Partial<Pick<ProjectTask, "status" | "dueDate">>) => Promise<void>;
}

const STATUS_COLORS: Record<ProjectTask["status"], { bar: string; bg: string }> = {
  todo: { bar: "hsl(var(--muted-foreground) / 0.4)", bg: "hsl(var(--muted) / 0.6)" },
  in_progress: { bar: "hsl(var(--primary))", bg: "hsl(var(--primary) / 0.08)" },
  done: { bar: "hsl(142 71% 45%)", bg: "hsl(142 71% 45% / 0.08)" }
};

function dateToMs(d: string) {
  return new Date(d).getTime();
}
function msToDateStr(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}
function daysBetween(a: number, b: number) {
  return Math.max(1, Math.round((b - a) / 86400000));
}

export function TaskGanttTimeline({ project, onTaskUpdate }: TaskGanttTimelineProps) {
  const projectStart = project.createdAt
    ? dateToMs(project.createdAt.slice(0, 10))
    : Date.now() - 7 * 86400000;

  const scheduledTasks = project.tasks.filter((t) => t.dueDate);
  const unscheduledTasks = project.tasks.filter((t) => !t.dueDate);

  // The range: project start → last due date (or today+14 if nothing has dates)
  const maxDue = scheduledTasks.length > 0
    ? Math.max(...scheduledTasks.map((t) => dateToMs(t.dueDate!)))
    : Date.now() + 14 * 86400000;

  const totalDays = daysBetween(projectStart, maxDue) + 4; // 4-day padding right

  // Group by phase
  const phases = useMemo(() => {
    const map = new Map<string, ProjectTask[]>();
    scheduledTasks.forEach((t) => {
      const key = t.phase ?? "Unphased";
      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [scheduledTasks]);

  // Build week markers
  const weekMarkers = useMemo(() => {
    const marks: { label: string; pct: number }[] = [];
    const WEEK = 7 * 86400000;
    let cur = Math.ceil(projectStart / WEEK) * WEEK;
    while (cur <= maxDue + 4 * 86400000) {
      marks.push({
        label: msToDateStr(cur).slice(5), // MM-DD
        pct: ((cur - projectStart) / (totalDays * 86400000)) * 100
      });
      cur += WEEK;
    }
    return marks;
  }, [projectStart, maxDue, totalDays]);

  const today = Date.now();
  const todayPct = ((today - projectStart) / (totalDays * 86400000)) * 100;

  function barStyle(task: ProjectTask) {
    if (!task.dueDate) return null;
    const start = projectStart;
    const end = dateToMs(task.dueDate);
    const totalMs = totalDays * 86400000;
    const left = Math.max(0, ((start - projectStart) / totalMs) * 100);
    const width = Math.max(1.5, ((end - start) / totalMs) * 100);
    const colors = STATUS_COLORS[task.status];
    return { left: `${left}%`, width: `${width}%`, background: colors.bar };
  }

  if (project.tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Calendar className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="text-sm font-medium text-muted-foreground">No tasks yet</p>
        <p className="mt-1 text-xs text-muted-foreground/70">Add tasks with due dates to see them on the timeline.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {scheduledTasks.length} task{scheduledTasks.length !== 1 ? "s" : ""} scheduled
          {unscheduledTasks.length > 0 && `, ${unscheduledTasks.length} unscheduled`}
        </p>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {Object.entries(STATUS_COLORS).map(([status, colors]) => (
            <span key={status} className="flex items-center gap-1">
              <span className="inline-block h-2 w-4 rounded-full" style={{ background: colors.bar }} />
              {status.replace("_", " ")}
            </span>
          ))}
        </div>
      </div>

      {/* Gantt area */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-[600px]">
          {/* Timeline header */}
          <div className="relative mb-2 h-5 border-b border-border/50">
            {weekMarkers.map((m) => (
              <span
                key={m.label}
                className="absolute -translate-x-1/2 text-[10px] text-muted-foreground"
                style={{ left: `${m.pct}%` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* Today line */}
          <div className="relative">
            {todayPct >= 0 && todayPct <= 100 && (
              <div
                className="pointer-events-none absolute bottom-0 top-0 z-10 w-px bg-rose-500/70"
                style={{ left: `${todayPct}%` }}
              />
            )}

            {/* Phase groups */}
            {phases.map(([phase, tasks]) => (
              <div key={phase} className="mb-4">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {phase}
                </div>
                <div className="space-y-2">
                  {tasks.map((task) => {
                    const style = barStyle(task);
                    const colors = STATUS_COLORS[task.status];
                    return (
                      <div
                        key={task.id}
                        className="flex items-center gap-3"
                        style={{ background: colors.bg, borderRadius: 8, padding: "4px 8px" }}
                      >
                        <span className="w-36 shrink-0 truncate text-[12px] font-medium text-foreground">
                          {task.title}
                        </span>
                        <div className="relative flex-1" style={{ height: 18 }}>
                          {style && (
                            <div
                              className="absolute inset-y-0 flex items-center overflow-hidden rounded-full px-2"
                              style={style}
                              title={`${task.status} · due ${task.dueDate}`}
                            >
                              <span className="truncate text-[10px] font-medium text-white/90 mix-blend-luminosity">
                                {task.dueDate}
                              </span>
                            </div>
                          )}
                        </div>
                        {task.estimatedHours > 0 && (
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            <Clock className="mr-0.5 inline h-3 w-3" />
                            {task.estimatedHours}h
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Unscheduled section */}
            {unscheduledTasks.length > 0 && (
              <div className="mt-4 border-t border-border/40 pt-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <AlertCircle className="h-3 w-3" />
                  Unscheduled
                </div>
                <div className="space-y-1.5">
                  {unscheduledTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 rounded-lg bg-muted/30 px-3 py-2">
                      <span className="flex-1 truncate text-[12px] text-muted-foreground">{task.title}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground/60">No due date</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
