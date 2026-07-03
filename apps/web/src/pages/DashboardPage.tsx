import type { DashboardEvent, DashboardReminder, DashboardSummary, MeetingNotification } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost, apiDelete } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import {
  Users,
  Receipt,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  ExternalLink,
  FolderKanban,
  ShieldCheck,
  FileText,
  ChevronRight,
  Bell,
  ArrowUpRight,
  Zap,
  CalendarDays,
  Check,
  X,
  HelpCircle,
  UserCheck,
  DollarSign,
  Activity,
  CheckSquare,
  Square,
  ListTodo,
  Filter,
  Eye,
  Pencil,
  Trash2
} from "lucide-react";

const DASHBOARD_PAGE_SNAPSHOT_NAME = "dashboard-page-v3";

export interface DashboardTask {
  id: string;
  title: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  completed: boolean;
  category?: string;
}

const defaultTasks: DashboardTask[] = [];

const emptyDashboard: DashboardSummary = {
  metrics: {
    activeClients: 0,
    openInvoices: 0,
    overdueInvoices: 0,
    pipelineValue: 0,
    upcomingMeetings: 0,
    dueThisWeek: 0
  },
  urgentItems: [],
  calendarEvents: [],
  upcomingEvents: [],
  manualReminders: []
};

const quickActions = [
  {
    title: "Project Delivery Hub",
    description: "Jump into delivery work, deadlines, and task schedules.",
    href: "/projects",
    icon: FolderKanban,
    color: "bg-purple-500/10 text-purple-500 border-purple-500/20"
  },
  {
    title: "Draft & Issue Invoice",
    description: "Convert completed milestones into billable client invoices.",
    href: "/invoices",
    icon: Receipt,
    color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
  },
  {
    title: "Review Deal Pipeline",
    description: "Track sales stages, revenue at risk, and lead follow-ups.",
    href: "/pipeline",
    icon: TrendingUp,
    color: "bg-blue-500/10 text-blue-500 border-blue-500/20"
  },
  {
    title: "Contracts & E-Sign",
    description: "Send legal agreements & track digital audit certificates.",
    href: "/contracts",
    icon: ShieldCheck,
    color: "bg-amber-500/10 text-amber-500 border-amber-500/20"
  }
] as const;

function formatINR(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function formatLongDate(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function monthAnchor(events: DashboardEvent[]) {
  return events[0]?.date ?? new Date().toISOString().slice(0, 10);
}

function buildMonthDays(anchorDate: string) {
  const anchor = new Date(`${anchorDate}T00:00:00.000Z`);
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return Array.from({ length: daysInMonth }, (_, index) => {
    const date = new Date(Date.UTC(year, month, index + 1));
    return {
      key: date.toISOString().slice(0, 10),
      day: index + 1,
      label: new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
      }).format(date)
    };
  });
}

function reminderEventStatus(date: string, done = false): DashboardEvent["status"] {
  if (done) return "done";
  const today = new Date().toISOString().slice(0, 10);
  if (date < today) return "overdue";
  if (date === today) return "due_today";
  return "upcoming";
}

function reminderEvent(reminder: DashboardReminder): DashboardEvent {
  return {
    id: `reminder_${reminder.id}`,
    type: "manual_reminder",
    title: reminder.title,
    date: reminder.date,
    status: reminderEventStatus(reminder.date, reminder.status === "done"),
    priority: reminder.priority,
    sourceLabel: "Reminder",
    sourcePath: "/dashboard",
    sourceId: reminder.id,
    description: reminder.notes
  };
}

function sortEvents(events: DashboardEvent[]) {
  const priorityRank = { high: 0, medium: 1, low: 2 };
  return [...events].sort((left, right) => {
    const byDate = left.date.localeCompare(right.date);
    if (byDate !== 0) return byDate;
    return priorityRank[left.priority] - priorityRank[right.priority];
  });
}

function withDerivedSlices(summary: DashboardSummary): DashboardSummary {
  const calendarEvents = sortEvents(summary.calendarEvents);
  return {
    ...summary,
    calendarEvents,
    upcomingEvents: calendarEvents.filter((event) => event.status === "upcoming" || event.status === "due_today").slice(0, 12),
    urgentItems: calendarEvents
      .filter(
        (event) =>
          event.status === "overdue" ||
          event.status === "due_today" ||
          (event.priority === "high" && event.type !== "manual_reminder")
      )
      .slice(0, 6)
  };
}

export function DashboardPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  type DashboardPriority = DashboardEvent["priority"];

  const [dashboard, setDashboard] = useState<DashboardSummary>(emptyDashboard);
  const [meetingRequests, setMeetingRequests] = useState<MeetingNotification[]>([]);
  const [tasks, setTasks] = useState<DashboardTask[]>(defaultTasks);
  const [taskFilter, setTaskFilter] = useState<"all" | "pending" | "completed">("all");
  const [error, setError] = useState("");
  const [hoveredDate, setHoveredDate] = useState("");
  // Modals
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);

  // New Reminder Form State
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminderNotes, setReminderNotes] = useState("");
  const [reminderPriority, setReminderPriority] = useState<DashboardPriority>("medium");
  const [isCreatingReminder, setIsCreatingReminder] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);

  // New Task Form State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState<"high" | "medium" | "low">("medium");
  const [taskCategory, setTaskCategory] = useState("Project");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Deletion State
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: "task" | "reminder", title: string } | null>(null);

  useEffect(() => {
    if (!token) return;

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ dashboard: DashboardSummary; notifications: MeetingNotification[]; tasks?: DashboardTask[] }>(
      snapshotScope,
      DASHBOARD_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "dashboard" in input ? { success: true, data: input as any } : { success: false }) }
    );

    if (cached) {
      setDashboard(cached.dashboard);
      setMeetingRequests(cached.notifications ?? []);
      if (cached.tasks) setTasks(cached.tasks);
    }

    // 2. Silent background revalidation
    Promise.all([
      apiGet<DashboardSummary>("/v1/dashboard", token),
      apiGet<MeetingNotification[]>("/v1/meetings", token)
    ])
      .then(([data, meetings]) => {
        const nextDashboard = withDerivedSlices(data);
        const pendingMeetings = meetings.filter(m => m.status === "pending").sort((a, b) => a.requestedStartAt.localeCompare(b.requestedStartAt));
        setDashboard(nextDashboard);
        setMeetingRequests(pendingMeetings);
        saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
          dashboard: nextDashboard,
          notifications: pendingMeetings,
          tasks
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load dashboard."));
  }, [snapshotScope, token]);

  const eventsByDate = useMemo(() => {
    return dashboard.calendarEvents.reduce<Record<string, DashboardEvent[]>>((accumulator, event) => {
      accumulator[event.date] = [...(accumulator[event.date] ?? []), event];
      return accumulator;
    }, {});
  }, [dashboard.calendarEvents]);

  const calendarDays = useMemo(() => buildMonthDays(monthAnchor(dashboard.calendarEvents)), [dashboard.calendarEvents]);
  const hoveredEvents = hoveredDate ? eventsByDate[hoveredDate] ?? [] : [];

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    if (taskFilter === "pending") return tasks.filter((t) => !t.completed);
    if (taskFilter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, taskFilter]);

  async function createReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !reminderTitle || !reminderDate) return;

    setError("");
    setIsCreatingReminder(true);

    try {
      const payload = {
        title: reminderTitle,
        date: reminderDate,
        notes: reminderNotes || undefined,
        priority: reminderPriority
      };

      if (editingReminderId) {
        const updated = await apiPatch<DashboardReminder>(
          `/v1/dashboard/reminders/${editingReminderId}`,
          payload,
          token
        );
        const nextEvent = reminderEvent(updated);
        setDashboard((current) =>
          withDerivedSlices({
            ...current,
            manualReminders: current.manualReminders.map((r) => (r.id === editingReminderId ? updated : r)),
            calendarEvents: current.calendarEvents.map((e) =>
              e.sourceId === editingReminderId && e.type === "manual_reminder" ? nextEvent : e
            )
          })
        );
      } else {
        const created = await apiPost<DashboardReminder>(
          "/v1/dashboard/reminders",
          payload,
          token
        );
        const nextEvent = reminderEvent(created);
        setDashboard((current) =>
          withDerivedSlices({
            ...current,
            manualReminders: [...current.manualReminders, created],
            calendarEvents: [...current.calendarEvents, nextEvent]
          })
        );
      }
      
      setReminderTitle("");
      setReminderDate("");
      setReminderNotes("");
      setReminderPriority("medium");
      setEditingReminderId(null);
      setIsReminderModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save reminder.");
    } finally {
      setIsCreatingReminder(false);
    }
  }

  function openReminderEditor(reminder: DashboardReminder) {
    setEditingReminderId(reminder.id);
    setReminderTitle(reminder.title);
    setReminderDate(reminder.date);
    setReminderNotes(reminder.notes || "");
    setReminderPriority(reminder.priority);
    setIsReminderModalOpen(true);
  }

  async function deleteReminder(reminderId: string, event?: React.MouseEvent) {
    event?.stopPropagation();
    if (!token) return;
    try {
      await apiDelete(`/v1/dashboard/reminders/${reminderId}`, token);
      setDashboard((current) =>
        withDerivedSlices({
          ...current,
          manualReminders: current.manualReminders.filter((r) => r.id !== reminderId),
          calendarEvents: current.calendarEvents.filter(
            (e) => !(e.sourceId === reminderId && e.type === "manual_reminder")
          )
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete reminder.");
    }
  }

  function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle) return;

    let nextTasks = [...tasks];
    
    if (editingTaskId) {
      nextTasks = nextTasks.map(t => t.id === editingTaskId ? {
        ...t,
        title: taskTitle,
        dueDate: taskDueDate || new Date().toISOString().slice(0, 10),
        priority: taskPriority,
        category: taskCategory
      } : t);
    } else {
      const newTask: DashboardTask = {
        id: `task_${Date.now()}`,
        title: taskTitle,
        dueDate: taskDueDate || new Date().toISOString().slice(0, 10),
        priority: taskPriority,
        completed: false,
        category: taskCategory
      };
      nextTasks = [newTask, ...tasks];
    }

    setTasks(nextTasks);
    saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
      dashboard,
      notifications: meetingRequests,
      tasks: nextTasks
    });

    setTaskTitle("");
    setTaskDueDate("");
    setTaskPriority("medium");
    setTaskCategory("");
    setEditingTaskId(null);
    setIsTaskModalOpen(false);
  }

  function openTaskEditor(task: DashboardTask, event?: React.MouseEvent) {
    event?.stopPropagation();
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setTaskDueDate(task.dueDate);
    setTaskPriority(task.priority);
    setTaskCategory(task.category || "");
    setIsTaskModalOpen(true);
  }

  function deleteTask(taskId: string, event?: React.MouseEvent) {
    event?.stopPropagation();
    const nextTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(nextTasks);
    saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
      dashboard,
      notifications: meetingRequests,
      tasks: nextTasks
    });
  }

  function toggleTaskComplete(taskId: string) {
    const nextTasks = tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
    setTasks(nextTasks);
    saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
      dashboard,
      notifications: meetingRequests,
      tasks: nextTasks
    });
  }

  async function markReminderDone(reminderId: string) {
    if (!token) return;

    try {
      const updated = await apiPatch<DashboardReminder>(`/v1/dashboard/reminders/${reminderId}`, { status: "done" }, token);
      setDashboard((current) =>
        withDerivedSlices({
          ...current,
          manualReminders: current.manualReminders.map((reminder) => (reminder.id === reminderId ? updated : reminder)),
          calendarEvents: current.calendarEvents.map((event) =>
            event.sourceId === reminderId && event.type === "manual_reminder"
              ? reminderEvent(updated)
              : event
          )
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update reminder.");
    }
  }

  async function confirmMeetingRequest(meetingId: string) {
    if (!token) return;

    try {
      await apiPost<MeetingNotification>(`/v1/meetings/${meetingId}/confirm`, {}, token);
      setMeetingRequests((current) => current.filter((meeting) => meeting.id !== meetingId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm that meeting.");
    }
  }

  async function declineMeetingRequest(meetingId: string) {
    if (!token) return;

    try {
      await apiPost<MeetingNotification>(`/v1/meetings/${meetingId}/decline`, {}, token);
      setMeetingRequests((current) => current.filter((meeting) => meeting.id !== meetingId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decline that meeting.");
    }
  }

  function getEventBadgeColor(type: string) {
    switch (type) {
      case "invoice":
      case "invoice_due":
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "meeting":
        return "bg-pink-500/10 text-pink-500 border-pink-500/20";
      case "contract":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "project":
      case "milestone":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  }

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Quick Action Launcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6" data-tour="dashboard-header">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Zap className="h-3 w-3" /> Operational Dashboard
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Welcome back, {session?.user.name || session?.user.email?.split("@")[0] || "Partner"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Real-time control center for revenue risk, upcoming deliverables, tasks, and client meeting approvals.
          </p>
        </div>

        {/* Action Controls & Calendar Trigger */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap" data-tour="dashboard-actions">
          {/* Calendar Trigger Button */}
          <button
            onClick={() => setIsCalendarModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground shadow-xs hover:bg-muted transition-all duration-200"
            type="button"
          >
            <CalendarDays className="h-4 w-4 text-primary" />
            <span>Calendar</span>
            <span className="ml-1 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs">
              {dashboard.calendarEvents.length}
            </span>
          </button>

          {/* Add Task Button */}
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground shadow-xs hover:bg-muted transition-all duration-200"
            type="button"
          >
            <CheckSquare className="h-4 w-4 text-purple-600" />
            Add Task
          </button>

          {/* Add Reminder Button */}
          <button
            onClick={() => setIsReminderModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95"
            type="button"
          >
            <Plus className="h-4 w-4" />
            Add Reminder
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

      {/* 4 Navigation Shortcut Launchers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="dashboard-shortcuts">
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <motion.div key={action.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }}>
              <Link
                to={action.href}
                className="group flex flex-col h-full rounded-2xl border border-border/60 bg-card p-5 transition-all duration-300 hover:border-primary/30 hover:bg-muted/30"
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-xl border ${action.color} group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300" />
                </div>
                <h3 className="mt-4 font-bold text-sm text-foreground group-hover:text-primary transition-colors duration-300">{action.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{action.description}</p>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Executive Bento Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" data-tour="dashboard-metrics">
        {/* Large Pipeline Value spanning 2 columns */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="group rounded-2xl border border-border/60 bg-card p-5 sm:p-6 sm:col-span-2 relative overflow-hidden transition-all duration-300 hover:border-primary/40">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block relative z-10">Pipeline Value</span>
          <div className="mt-2 flex flex-col relative z-10">
            <span className="text-4xl font-extrabold text-foreground tabular-nums tracking-tight">{formatINR(dashboard.metrics.pipelineValue)}</span>
            <span className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-purple-500" /> Active sales volume this quarter</span>
          </div>
        </motion.div>

        {/* Regular Metric Cards */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Active Clients</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{dashboard.metrics.activeClients}</span>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Revenue accounts</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Open Invoices</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{dashboard.metrics.openInvoices}</span>
            <Receipt className="h-4 w-4 text-blue-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Pending payment</span>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="group flex flex-col justify-between rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 sm:p-5 transition-all hover:border-rose-500/40 hover:bg-rose-500/10 relative overflow-hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500 block relative z-10">Overdue Revenue</span>
          <div className="mt-3 flex items-baseline justify-between relative z-10">
            <span className="text-2xl font-extrabold text-rose-500 tabular-nums">{dashboard.metrics.overdueInvoices}</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <span className="text-[11px] text-rose-500/80 font-semibold mt-1 block relative z-10">Action required</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 sm:col-span-1 lg:col-span-2 xl:col-span-3 transition-all hover:border-border/80 relative overflow-hidden">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block relative z-10">Upcoming Meetings</span>
          <div className="mt-3 flex items-baseline justify-between relative z-10">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{dashboard.metrics.upcomingMeetings}</span>
            <Calendar className="h-4 w-4 text-pink-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block relative z-10">Client bookings scheduled</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }} className="group flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4 sm:p-5 sm:col-span-1 lg:col-span-1 xl:col-span-2 transition-all hover:border-border/80">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Due This Week</span>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground tabular-nums">{dashboard.metrics.dueThisWeek}</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Project deliverables</span>
        </motion.div>
      </div>

      {/* Pending Meeting Requests Banner */}
      {meetingRequests.length > 0 && (
        <div className="rounded-2xl border border-pink-500/20 bg-pink-500/5 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-pink-500/20 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-pink-500" />
              <h3 className="font-bold text-sm text-pink-500">
                Pending Client Meeting Requests ({meetingRequests.length})
              </h3>
            </div>
            <span className="text-xs text-pink-500 font-medium">Action required</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {meetingRequests.map((meeting) => (
              <div key={meeting.id} className="rounded-xl border border-pink-200/80 bg-card p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-foreground">{meeting.clientName}</div>
                    <div className="text-muted-foreground">{meeting.projectName} · {meeting.clientEmail}</div>
                  </div>
                  <span className="bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold">
                    Requested Slot
                  </span>
                </div>

                <div className="text-muted-foreground font-medium pt-1">
                  📅 {new Date(meeting.requestedStartAt).toLocaleString()} - {new Date(meeting.requestedEndAt).toLocaleTimeString()}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                  <button
                    onClick={() => confirmMeetingRequest(meeting.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 transition-colors shadow-xs"
                  >
                    <Check className="h-3.5 w-3.5" /> Confirm Slot
                  </button>
                  <button
                    onClick={() => declineMeetingRequest(meeting.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5 font-bold text-foreground hover:bg-muted transition-colors"
                  >
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Operational Radar Grid (Urgent Items vs Upcoming Agenda) */}
      <div className="grid gap-6 lg:gap-8 lg:grid-cols-2" data-tour="dashboard-feed">
        {/* Urgent Items Radar */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <h3 className="font-bold text-sm text-foreground">Urgent Attention Radar</h3>
            </div>
            <span className="text-xs text-muted-foreground font-semibold">{dashboard.urgentItems.length} items</span>
          </div>

          <div className="space-y-2.5">
            {dashboard.urgentItems.map((item) => (
              <a
                href={item.sourcePath}
                key={item.id}
                className="group flex items-center justify-between p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/60 transition-all"
              >
                <div>
                  <div className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">{item.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{item.sourceLabel}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      item.status === "overdue"
                        ? "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                        : "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                    }`}
                  >
                    {item.status.replace(/_/g, " ")}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </a>
            ))}

            {dashboard.urgentItems.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground flex flex-col items-center justify-center space-y-1.5">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <p className="font-semibold text-foreground">All operational radar items clear!</p>
                <p>No overdue invoices or high-priority risks pending.</p>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Agenda */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h3 className="font-bold text-sm text-foreground">Upcoming Chronological Agenda</h3>
            </div>
            <span className="text-xs text-muted-foreground font-semibold">{dashboard.upcomingEvents.length} upcoming</span>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {dashboard.upcomingEvents.map((event) => (
              <a
                href={event.sourcePath}
                key={event.id}
                className="group flex items-center justify-between p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/60 transition-all"
              >
                <div>
                  <div className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">{event.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{event.sourceLabel}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-0.5 rounded-md">
                    {formatLongDate(event.date)}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </a>
            ))}

            {dashboard.upcomingEvents.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No upcoming events scheduled. Work milestones & invoice due dates will appear here automatically.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DUAL MODULE: TASKS & REMINDERS (SIDE BY SIDE) */}
      <div className="grid gap-6 lg:gap-8 lg:grid-cols-2" data-tour="dashboard-workspace">
        {/* TASKS MODULE */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-purple-600" /> Workspace Task Checklist
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Manage action items & project tasks</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0">
              <div className="flex flex-wrap rounded-lg bg-muted/60 p-0.5 text-xs font-semibold">
                {(["all", "pending", "completed"] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setTaskFilter(filter)}
                    className={`px-2 py-1 rounded-md capitalize transition-all ${
                      taskFilter === filter ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setIsTaskModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 px-2.5 py-1 text-xs font-bold transition-all"
              >
                <Plus className="h-3.5 w-3.5" /> Task
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {filteredTasks.map((task) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                key={task.id}
                onClick={() => toggleTaskComplete(task.id)}
                className={`group flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  task.completed
                    ? "border-border/40 bg-muted/20 opacity-60 grayscale-[0.5]"
                    : "border-border/60 bg-card hover:bg-muted/40 hover:border-primary/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  {task.completed ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground group-hover:text-purple-600 shrink-0 transition-colors" />
                  )}
                  <div>
                    <div className={`font-bold text-xs transition-colors ${task.completed ? "line-through text-muted-foreground" : "text-foreground group-hover:text-primary"}`}>
                      {task.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-2">
                      <span>Due: {formatLongDate(task.dueDate)}</span>
                      {task.category && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground border border-border/40">
                          {task.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      task.priority === "high"
                        ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                        : task.priority === "medium"
                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                        : "bg-slate-500/10 text-slate-600 border border-slate-500/20"
                    }`}
                  >
                    {task.priority}
                  </span>
                  
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => openTaskEditor(task, e)}
                      className="p-1.5 text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 rounded-md transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setItemToDelete({ id: task.id, type: "task", title: task.title }); }}
                      className="p-1.5 text-rose-500/70 hover:text-rose-600 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}

            {filteredTasks.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No tasks in this view. Click 'Task' to create a new action item.
              </div>
            )}
          </div>
        </div>

        {/* REMINDERS MODULE */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" /> Workspace Reminders
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Lightweight reminders on calendar & agenda</p>
            </div>
            <button
              onClick={() => setIsReminderModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 px-2.5 py-1 text-xs font-bold transition-all"
            >
              <Plus className="h-3.5 w-3.5" /> Reminder
            </button>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {dashboard.manualReminders.map((reminder) => {
              const isDone = reminder.status === "done";
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  key={reminder.id}
                  className={`group flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isDone ? "border-border/40 bg-muted/20 opacity-60 grayscale-[0.5]" : "border-border/60 bg-card hover:bg-muted/40 hover:border-primary/30"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-xs transition-colors ${isDone ? "line-through text-muted-foreground" : "text-foreground group-hover:text-primary"}`}>
                        {reminder.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          reminder.priority === "high"
                            ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                            : reminder.priority === "medium"
                            ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                            : "bg-slate-500/10 text-slate-600 border border-slate-500/20"
                        }`}
                      >
                        {reminder.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Due: {formatLongDate(reminder.date)}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => { e.stopPropagation(); openReminderEditor(reminder); }}
                        className="p-1.5 text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 rounded-md transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setItemToDelete({ id: reminder.id, type: "reminder", title: reminder.title }); }}
                        className="p-1.5 text-rose-500/70 hover:text-rose-600 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 rounded-md transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {!isDone ? (
                      <button
                        onClick={(e) => { e.stopPropagation(); markReminderDone(reminder.id); }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Done
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold uppercase text-muted-foreground ml-2">Done</span>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {dashboard.manualReminders.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No manual reminders added yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* OPERATIONAL CALENDAR DIALOG MODAL */}
      <Dialog open={isCalendarModalOpen} onOpenChange={setIsCalendarModalOpen}>
        <DialogContent className="sm:max-w-4xl rounded-2xl border-border bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" /> Operational Calendar & Date Inspector
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Hover or select any date in the month to inspect commitments across invoices, contracts, meetings, and project milestones.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 lg:grid-cols-3 mt-4">
            {/* Calendar Month Grid (Span 2) */}
            <div className="lg:col-span-2 space-y-3 lg:border-r border-border/60 lg:pr-4">
              <div className="grid grid-cols-7 gap-1.5">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground py-1">
                    {d}
                  </div>
                ))}

                {calendarDays.map((day) => {
                  const items = eventsByDate[day.key] ?? [];
                  const isHovered = hoveredDate === day.key;

                  return (
                    <button
                      key={day.key}
                      type="button"
                      onMouseEnter={() => setHoveredDate(day.key)}
                      onClick={() => setHoveredDate(day.key)}
                      className={`min-h-12 sm:min-h-16 rounded-xl border p-1.5 text-left transition-all relative ${
                        isHovered
                          ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/30"
                          : "border-border/60 bg-background hover:bg-muted/40"
                      }`}
                    >
                      <div className="text-[11px] font-bold text-foreground">{day.day}</div>
                      <div className="mt-1 space-y-0.5">
                        {items.slice(0, 2).map((item) => (
                          <div
                            key={item.id}
                            className={`truncate rounded px-1 py-0.2 text-[9px] font-bold border ${getEventBadgeColor(item.type)}`}
                          >
                            {item.title}
                          </div>
                        ))}
                        {items.length > 2 && (
                          <div className="text-[9px] text-muted-foreground font-semibold">+ {items.length - 2} more</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Date Inspector (Span 1) */}
            <div className="space-y-4">
              <div className="border-b border-border/60 pb-2">
                <h4 className="font-bold text-xs text-foreground">
                  {hoveredDate ? `Events for ${formatLongDate(hoveredDate)}` : "Select a date"}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">Hover or click any calendar day</p>
              </div>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {hoveredEvents.map((event) => (
                  <div key={event.id} className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1 text-xs">
                    <div className="font-bold text-foreground">{event.title}</div>
                    <div className="text-muted-foreground text-[11px]">{event.description ?? event.sourceLabel}</div>
                    <div className="pt-1 flex items-center justify-between text-[10px]">
                      <span className="font-semibold uppercase tracking-wider text-primary">{event.priority}</span>
                      <span className="font-mono text-muted-foreground">{event.status.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                ))}

                {hoveredDate && hoveredEvents.length === 0 && (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No events scheduled for this date.
                  </div>
                )}

                {!hoveredDate && (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    Hover over any date to inspect scheduled items.
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* CREATE TASK MODAL DIALOG */}
      <Dialog open={isTaskModalOpen} onOpenChange={setIsTaskModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-purple-600" /> {editingTaskId ? "Edit Workspace Task" : "Create Workspace Task"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add an action item or project deliverable to your daily task checklist.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4 mt-3" onSubmit={handleCreateTask}>
            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Task Description *</label>
              <input
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Review final design tokens for mobile app"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Due Date</label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as any)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Category</label>
              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="Project">Project</option>
                <option value="Billing">Billing</option>
                <option value="Client">Client</option>
                <option value="Contract">Contract</option>
                <option value="General">General</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-purple-700"
              >
                {editingTaskId ? "Save Changes" : <><Plus className="h-4 w-4" /> Add Task</>}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE REMINDER MODAL DIALOG */}
      <Dialog open={isReminderModalOpen} onOpenChange={setIsReminderModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" /> {editingReminderId ? "Edit Workspace Reminder" : "Create Workspace Reminder"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Add a lightweight manual reminder that integrates directly into your agenda & calendar.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4 mt-3" onSubmit={createReminder}>
            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Reminder Title *</label>
              <input
                required
                value={reminderTitle}
                onChange={(e) => setReminderTitle(e.target.value)}
                placeholder="e.g. Follow up with client regarding project scope"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Target Date *</label>
                <input
                  type="date"
                  required
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Priority Level</label>
                <select
                  value={reminderPriority}
                  onChange={(e) => setReminderPriority(e.target.value as DashboardPriority)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground mb-1 block">Notes & Context</label>
              <textarea
                rows={3}
                value={reminderNotes}
                onChange={(e) => setReminderNotes(e.target.value)}
                placeholder="Optional notes or context..."
                className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsReminderModalOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingReminder}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                {!editingReminderId && <Plus className="h-4 w-4" />}
                {isCreatingReminder ? "Saving..." : editingReminderId ? "Save Changes" : "Save Reminder"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <DialogContent className="sm:max-w-sm rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-rose-500" /> Delete {itemToDelete?.type === "task" ? "Task" : "Reminder"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1.5">
              Are you sure you want to delete "{itemToDelete?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end gap-2 pt-4 border-t border-border/60 mt-4">
            <button
              type="button"
              onClick={() => setItemToDelete(null)}
              className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!itemToDelete) return;
                if (itemToDelete.type === "task") {
                  deleteTask(itemToDelete.id);
                } else {
                  deleteReminder(itemToDelete.id);
                }
                setItemToDelete(null);
              }}
              className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 transition-colors"
            >
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
