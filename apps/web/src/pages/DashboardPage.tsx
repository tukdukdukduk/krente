import type { DashboardEvent, DashboardReminder, DashboardSummary, MeetingNotification } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";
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
  Sparkles,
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
  Eye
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

const defaultTasks: DashboardTask[] = [
  {
    id: "task_1",
    title: "Review MSA contract terms with Client",
    dueDate: new Date().toISOString().slice(0, 10),
    priority: "high",
    completed: false,
    category: "Contract"
  },
  {
    id: "task_2",
    title: "Send milestone invoice for Project Alpha",
    dueDate: new Date().toISOString().slice(0, 10),
    priority: "medium",
    completed: false,
    category: "Billing"
  },
  {
    id: "task_3",
    title: "Schedule weekly sync meeting with Lead Lead",
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    priority: "low",
    completed: true,
    category: "Client"
  }
];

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
    color: "bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-950/40"
  },
  {
    title: "Draft & Issue Invoice",
    description: "Convert completed milestones into billable client invoices.",
    href: "/invoices",
    icon: Receipt,
    color: "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40"
  },
  {
    title: "Review Deal Pipeline",
    description: "Track sales stages, revenue at risk, and lead follow-ups.",
    href: "/pipeline",
    icon: TrendingUp,
    color: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40"
  },
  {
    title: "Contracts & E-Sign",
    description: "Send legal agreements & track digital audit certificates.",
    href: "/contracts",
    icon: ShieldCheck,
    color: "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/40"
  }
] as const;

const dashboardIntroSteps = [
  {
    eyebrow: "Command center",
    title: "Welcome to your dashboard",
    description: "This page is your daily operating surface. It brings together urgent business signals, upcoming work, and the fastest paths into the rest of the workspace.",
    bullets: ["Start here each day to see what needs attention first.", "Use the top actions to jump straight into calendar, task, or reminder workflows."]
  },
  {
    eyebrow: "Navigation",
    title: "Quick actions move you into the right workflow",
    description: "The shortcut cards under the header are the fastest route into projects, invoices, pipeline, and contracts. Treat them as your high-frequency launchers.",
    bullets: ["Projects for delivery work and deadlines.", "Invoices for billing follow-up and collections.", "Pipeline and contracts for active sales and approvals."]
  },
  {
    eyebrow: "Revenue snapshot",
    title: "Metrics tell you what changed",
    description: "The stats row is for fast scanning, not deep analysis. It shows client load, invoice pressure, pipeline value, meeting volume, and what is due this week.",
    bullets: ["Check overdue revenue first when you need to protect cash flow.", "Use due-this-week and upcoming meetings to plan your day."]
  },
  {
    eyebrow: "Priority feed",
    title: "Urgent and upcoming panels show what happens next",
    description: "The middle section splits immediate action from chronological planning. Urgent items surface risks, while the agenda keeps upcoming commitments in order.",
    bullets: ["Urgent Attention Radar highlights overdue and high-priority items.", "Upcoming Chronological Agenda shows the next events across projects, invoices, reminders, and meetings."]
  },
  {
    eyebrow: "Task and reminder desk",
    title: "Tasks, reminders, and calendar keep work moving",
    description: "The lower modules are for lightweight execution. Tasks help you track work, reminders feed the dashboard timeline, and the calendar gives date-level inspection.",
    bullets: ["Use reminders when something should appear on the dashboard timeline.", "Use tasks for personal execution checklists inside the workspace."]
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
  const { token, session, refreshSession } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  type DashboardPriority = DashboardEvent["priority"];

  const [dashboard, setDashboard] = useState<DashboardSummary>(emptyDashboard);
  const [meetingRequests, setMeetingRequests] = useState<MeetingNotification[]>([]);
  const [tasks, setTasks] = useState<DashboardTask[]>(defaultTasks);
  const [taskFilter, setTaskFilter] = useState<"all" | "pending" | "completed">("all");
  const [error, setError] = useState("");
  const [hoveredDate, setHoveredDate] = useState("");
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [introStepIndex, setIntroStepIndex] = useState(0);
  const [isCompletingIntro, setIsCompletingIntro] = useState(false);
  const [introDismissedLocally, setIntroDismissedLocally] = useState(false);
  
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

  // New Task Form State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState<"high" | "medium" | "low">("medium");
  const [taskCategory, setTaskCategory] = useState("Project");

  useEffect(() => {
    setIntroDismissedLocally(false);
  }, [session?.user.uid]);

  useEffect(() => {
    if (session?.profile?.dashboardIntroSeen === false && !introDismissedLocally) {
      setIsIntroOpen(true);
      setIntroStepIndex(0);
      return;
    }

    setIsIntroOpen(false);
  }, [introDismissedLocally, session?.profile?.dashboardIntroSeen]);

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
      apiGet<MeetingNotification[]>("/v1/notifications", token)
    ])
      .then(([data, notifications]) => {
        const nextDashboard = withDerivedSlices(data);
        setDashboard(nextDashboard);
        setMeetingRequests(notifications);
        saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
          dashboard: nextDashboard,
          notifications,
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
      const created = await apiPost<DashboardReminder>(
        "/v1/dashboard/reminders",
        {
          title: reminderTitle,
          date: reminderDate,
          notes: reminderNotes || undefined,
          priority: reminderPriority
        },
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
      setReminderTitle("");
      setReminderDate("");
      setReminderNotes("");
      setReminderPriority("medium");
      setIsReminderModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create reminder.");
    } finally {
      setIsCreatingReminder(false);
    }
  }

  function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle) return;

    const newTask: DashboardTask = {
      id: `task_${Date.now()}`,
      title: taskTitle,
      dueDate: taskDueDate || new Date().toISOString().slice(0, 10),
      priority: taskPriority,
      completed: false,
      category: taskCategory
    };

    const nextTasks = [newTask, ...tasks];
    setTasks(nextTasks);
    saveWorkspaceSnapshot(snapshotScope, DASHBOARD_PAGE_SNAPSHOT_NAME, {
      dashboard,
      notifications: meetingRequests,
      tasks: nextTasks
    });

    setTaskTitle("");
    setTaskDueDate("");
    setTaskPriority("medium");
    setIsTaskModalOpen(false);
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

  async function completeDashboardIntro() {
    if (!token) return;

    setError("");
    setIsCompletingIntro(true);

    try {
      setIntroDismissedLocally(true);
      setIsIntroOpen(false);
      await apiPost("/v1/auth/dashboard-intro/complete", {}, token);
      await refreshSession();
    } catch (err) {
      setIntroDismissedLocally(false);
      setIsIntroOpen(true);
      setError(err instanceof Error ? err.message : "Could not save dashboard intro progress.");
    } finally {
      setIsCompletingIntro(false);
    }
  }

  function getEventBadgeColor(type: string) {
    switch (type) {
      case "invoice":
      case "invoice_due":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40";
      case "meeting":
        return "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40";
      case "contract":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40";
      case "project":
      case "milestone":
        return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800";
    }
  }

  const introStep = dashboardIntroSteps[introStepIndex];
  const isLastIntroStep = introStepIndex === dashboardIntroSteps.length - 1;

  return (
    <section className="space-y-8 pb-12">
      {/* Header & Quick Action Launcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Zap className="h-3 w-3" /> Operational Dashboard
            </span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
            Welcome back, {session?.user.name || session?.user.email?.split("@")[0] || "Partner"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Real-time control center for revenue risk, upcoming deliverables, tasks, and client meeting approvals.
          </p>
        </div>

        {/* Action Controls & Calendar Trigger */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              to={action.href}
              key={action.title}
              className="group rounded-2xl border border-border/80 bg-card p-5 shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${action.color} group-hover:scale-110 transition-transform`}>
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <h3 className="mt-4 font-bold text-sm text-foreground group-hover:text-primary transition-colors">{action.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{action.description}</p>
            </Link>
          );
        })}
      </div>

      {/* 6 Executive Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Active Clients</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{dashboard.metrics.activeClients}</span>
            <UserCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Revenue accounts</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Open Invoices</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{dashboard.metrics.openInvoices}</span>
            <Receipt className="h-4 w-4 text-blue-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Pending payment</span>
        </div>

        <div className="group rounded-2xl border border-rose-200/80 bg-rose-50/40 dark:bg-rose-950/20 p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block">Overdue Revenue</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-rose-700">{dashboard.metrics.overdueInvoices}</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <span className="text-[11px] text-rose-600/80 font-semibold mt-1 block">Immediate action required</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Pipeline Value</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-foreground">{formatINR(dashboard.metrics.pipelineValue)}</span>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Active sales volume</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Upcoming Meetings</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{dashboard.metrics.upcomingMeetings}</span>
            <Calendar className="h-4 w-4 text-pink-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Client bookings</span>
        </div>

        <div className="group rounded-2xl border border-border/80 bg-card p-4 shadow-sm hover:shadow-md transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">Due This Week</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{dashboard.metrics.dueThisWeek}</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">Project deliverables</span>
        </div>
      </div>

      {/* Pending Meeting Requests Banner */}
      {meetingRequests.length > 0 && (
        <div className="rounded-2xl border border-pink-200 bg-pink-50/50 dark:bg-pink-950/20 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-pink-200/60 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-pink-600" />
              <h3 className="font-bold text-sm text-pink-950 dark:text-pink-200">
                Pending Client Meeting Requests ({meetingRequests.length})
              </h3>
            </div>
            <span className="text-xs text-pink-700 dark:text-pink-300 font-medium">Action required</span>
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
      <div className="grid gap-8 lg:grid-cols-2">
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
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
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
      <div className="grid gap-8 lg:grid-cols-2">
        {/* TASKS MODULE */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-purple-600" /> Workspace Task Checklist
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Manage action items & project tasks</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-muted/60 p-0.5 text-xs font-semibold">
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
              <div
                key={task.id}
                onClick={() => toggleTaskComplete(task.id)}
                className={`group flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  task.completed
                    ? "border-border/40 bg-muted/20 opacity-60"
                    : "border-border/80 bg-background hover:bg-muted/40 shadow-xs"
                }`}
              >
                <div className="flex items-center gap-3">
                  {task.completed ? (
                    <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground group-hover:text-purple-600 shrink-0" />
                  )}
                  <div>
                    <div className={`font-bold text-xs ${task.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {task.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-2">
                      <span>Due: {formatLongDate(task.dueDate)}</span>
                      {task.category && (
                        <span className="rounded bg-muted px-1.5 py-0.2 text-[9px] font-semibold text-muted-foreground">
                          {task.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                    task.priority === "high"
                      ? "bg-rose-100 text-rose-700"
                      : task.priority === "medium"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {task.priority}
                </span>
              </div>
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
                <div
                  key={reminder.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between transition-all ${
                    isDone ? "border-border/40 bg-muted/20 opacity-60" : "border-border/80 bg-background shadow-xs"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-xs ${isDone ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {reminder.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.2 text-[9px] font-bold uppercase tracking-wider ${
                          reminder.priority === "high"
                            ? "bg-rose-100 text-rose-700"
                            : reminder.priority === "medium"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {reminder.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Due: {formatLongDate(reminder.date)}</p>
                  </div>

                  {!isDone ? (
                    <button
                      onClick={() => markReminderDone(reminder.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 shrink-0"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">Done</span>
                  )}
                </div>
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
      <Dialog open={isIntroOpen}>
        <DialogContent className="sm:max-w-2xl rounded-3xl border-border bg-card p-0 shadow-2xl" showCloseButton={false}>
          <div className="border-b border-border/60 bg-gradient-to-br from-primary/10 via-background to-amber-50/80 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary">{introStep.eyebrow}</span>
                <DialogTitle className="mt-2 text-2xl font-extrabold text-foreground">{introStep.title}</DialogTitle>
                <DialogDescription className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                  {introStep.description}
                </DialogDescription>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-background/80 px-3 py-2 text-right shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-muted-foreground">Step</div>
                <div className="mt-1 text-lg font-extrabold text-foreground">
                  {introStepIndex + 1}
                  <span className="text-sm text-muted-foreground">/{dashboardIntroSteps.length}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              {introStep.bullets.map((bullet) => (
                <div key={bullet} className="rounded-2xl border border-border/70 bg-muted/30 p-4 text-sm text-foreground">
                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p className="leading-6">{bullet}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {dashboardIntroSteps.map((step, index) => (
                <span
                  key={step.title}
                  className={`h-2.5 rounded-full transition-all ${index === introStepIndex ? "w-8 bg-primary" : "w-2.5 bg-border"}`}
                />
              ))}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => void completeDashboardIntro()}
                disabled={isCompletingIntro}
                className="text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
              >
                Skip tour
              </button>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setIntroStepIndex((current) => Math.max(current - 1, 0))}
                  disabled={introStepIndex === 0 || isCompletingIntro}
                  className="inline-flex items-center justify-center rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Back
                </button>

                {isLastIntroStep ? (
                  <button
                    type="button"
                    onClick={() => void completeDashboardIntro()}
                    disabled={isCompletingIntro}
                    className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCompletingIntro ? "Saving..." : "Start exploring"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIntroStepIndex((current) => Math.min(current + 1, dashboardIntroSteps.length - 1))}
                    disabled={isCompletingIntro}
                    className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Next
                  </button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
            <div className="lg:col-span-2 space-y-3 border-r border-border/60 pr-4">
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
                      className={`min-h-16 rounded-xl border p-1.5 text-left transition-all relative ${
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
              <CheckSquare className="h-5 w-5 text-purple-600" /> Create Workspace Task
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
                <Plus className="h-4 w-4" />
                Add Task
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
              <Bell className="h-5 w-5 text-primary" /> Create Workspace Reminder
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
                <Plus className="h-4 w-4" />
                {isCreatingReminder ? "Saving..." : "Save Reminder"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
