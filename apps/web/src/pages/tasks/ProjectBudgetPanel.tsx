import { useMemo } from "react";
import { type Project } from "@centralee/shared";
import { motion } from "motion/react";
import { DollarSign, Clock, TrendingUp, GitBranch } from "lucide-react";

interface ProjectBudgetPanelProps {
  project: Project;
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function ProjectBudgetPanel({ project }: ProjectBudgetPanelProps) {
  const totalEstHours = useMemo(
    () => project.tasks.reduce((sum, t) => sum + t.estimatedHours + t.subtasks.reduce((s, st) => s + st.estimatedHours, 0), 0),
    [project.tasks]
  );

  const doneHours = useMemo(
    () =>
      project.tasks
        .filter((t) => t.status === "done")
        .reduce((sum, t) => sum + t.estimatedHours + t.subtasks.filter((s) => s.status === "done").reduce((ss, st) => ss + st.estimatedHours, 0), 0),
    [project.tasks]
  );

  const burnPct = totalEstHours > 0 ? Math.round((doneHours / totalEstHours) * 100) : 0;

  // Phase breakdown
  const phaseSummary = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    project.tasks.forEach((t) => {
      const key = t.phase ?? "Unphased";
      const cur = map.get(key) ?? { total: 0, done: 0 };
      cur.total += t.estimatedHours;
      if (t.status === "done") cur.done += t.estimatedHours;
      map.set(key, cur);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [project.tasks]);

  // Dependency pairs
  const deps = useMemo(() => {
    const pairs: { from: string; to: string }[] = [];
    const taskById = new Map(project.tasks.map((t) => [t.id, t]));
    project.tasks.forEach((t) => {
      (t.dependsOnTaskIds ?? []).forEach((depId) => {
        const depTask = taskById.get(depId);
        if (depTask) pairs.push({ from: depTask.title, to: t.title });
      });
    });
    return pairs;
  }, [project.tasks]);

  // Status distribution
  const dist = useMemo(() => {
    const todo = project.tasks.filter((t) => t.status === "todo").reduce((s, t) => s + t.estimatedHours, 0);
    const inp = project.tasks.filter((t) => t.status === "in_progress").reduce((s, t) => s + t.estimatedHours, 0);
    const done = doneHours;
    return { todo, inp, done };
  }, [project.tasks, doneHours]);

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: project.currency ?? "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="h-full overflow-y-auto space-y-6 pb-4">
      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Project Value"
          value={project.worth > 0 ? formatCurrency(project.worth) : "—"}
          sub="Total contracted worth"
        />
        <StatCard
          label="Estimated Hours"
          value={totalEstHours > 0 ? `${totalEstHours}h` : "—"}
          sub="Across all tasks"
        />
        <StatCard
          label="Hours Logged"
          value={doneHours > 0 ? `${doneHours}h` : "—"}
          sub="From completed tasks"
        />
        <StatCard
          label="Completion"
          value={`${burnPct}%`}
          sub={`${project.tasks.filter((t) => t.status === "done").length}/${project.tasks.length} tasks done`}
        />
      </div>

      {/* Burn bar */}
      {totalEstHours > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" />
              Hour Burn-down
            </span>
            <span>{doneHours}h / {totalEstHours}h</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${burnPct}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>

          {/* Stacked distribution */}
          <div className="mt-2 flex h-2 overflow-hidden rounded-full">
            {dist.todo + dist.inp + dist.done > 0 && (
              <>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(dist.done / totalEstHours) * 100}%` }}
                  transition={{ duration: 0.6 }}
                  className="bg-emerald-500"
                  title={`Done: ${dist.done}h`}
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(dist.inp / totalEstHours) * 100}%` }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="bg-primary"
                  title={`In Progress: ${dist.inp}h`}
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(dist.todo / totalEstHours) * 100}%` }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="bg-muted"
                  title={`To Do: ${dist.todo}h`}
                />
              </>
            )}
          </div>
          <div className="mt-1 flex gap-4 text-[10px] text-muted-foreground">
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Done ({dist.done}h)</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-primary" />In Progress ({dist.inp}h)</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-muted-foreground/40" />To Do ({dist.todo}h)</span>
          </div>
        </div>
      )}

      {/* Phase breakdown */}
      {phaseSummary.length > 0 && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Phase Breakdown
          </h3>
          <div className="space-y-2">
            {phaseSummary.map(([phase, data]) => {
              const pct = data.total > 0 ? Math.round((data.done / data.total) * 100) : 0;
              return (
                <div key={phase} className="rounded-lg border border-border/50 bg-card p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{phase}</span>
                    <span className="text-xs text-muted-foreground">{data.done}h / {data.total}h</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dependency map */}
      {deps.length > 0 && (
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <GitBranch className="h-3.5 w-3.5" />
            Dependencies ({deps.length})
          </h3>
          <div className="space-y-1.5">
            {deps.map((dep, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2 text-[12px]">
                <span className="truncate font-medium text-foreground">{dep.from}</span>
                <span className="shrink-0 text-muted-foreground">→ blocks →</span>
                <span className="truncate text-muted-foreground">{dep.to}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {project.tasks.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <DollarSign className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">No tasks to budget yet</p>
          <p className="mt-1 text-xs text-muted-foreground/70">Add tasks with estimated hours to track budget burn.</p>
        </div>
      )}
    </div>
  );
}
