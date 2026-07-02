import type { DashboardEvent, DashboardReminder, DashboardSummary, MeetingNotification } from "@centralee/shared";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";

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
    title: "Open projects",
    description: "Jump into delivery work, deadlines, and task progress.",
    href: "/projects"
  },
  {
    title: "Draft invoice",
    description: "Move from delivered work to a billable invoice faster.",
    href: "/invoices"
  },
  {
    title: "Review pipeline",
    description: "Check follow-ups, value at risk, and stalled leads.",
    href: "/pipeline"
  },
  {
    title: "Update settings",
    description: "Control invoice defaults, payment methods, and business info.",
    href: "/settings"
  }
] as const;

function formatLongDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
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
  if (done) {
    return "done";
  }

  const today = new Date().toISOString().slice(0, 10);
  if (date < today) {
    return "overdue";
  }
  if (date === today) {
    return "due_today";
  }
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
    if (byDate !== 0) {
      return byDate;
    }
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

import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const DASHBOARD_PAGE_SNAPSHOT_NAME = "dashboard-page-v1";

export function DashboardPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  type DashboardPriority = DashboardEvent["priority"];
  const [dashboard, setDashboard] = useState<DashboardSummary>(emptyDashboard);
  const [meetingRequests, setMeetingRequests] = useState<MeetingNotification[]>([]);
  const [error, setError] = useState("");
  const [hoveredDate, setHoveredDate] = useState("");
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");
  const [reminderNotes, setReminderNotes] = useState("");
  const [reminderPriority, setReminderPriority] = useState<DashboardPriority>("medium");

  useEffect(() => {
    if (!token) {
      return;
    }

    // 1. Instant local render (0ms)
    const cached = loadWorkspaceSnapshot<{ dashboard: DashboardSummary; notifications: MeetingNotification[] }>(
      snapshotScope,
      DASHBOARD_PAGE_SNAPSHOT_NAME,
      { safeParse: (input: unknown) => (input && typeof input === "object" && "dashboard" in input ? { success: true, data: input as { dashboard: DashboardSummary; notifications: MeetingNotification[] } } : { success: false }) }
    );
    if (cached) {
      setDashboard(cached.dashboard);
      setMeetingRequests(cached.notifications ?? []);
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
          notifications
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

  async function createReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !reminderTitle || !reminderDate) {
      return;
    }

    setError("");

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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create reminder.");
    }
  }

  async function markReminderDone(reminderId: string) {
    if (!token) {
      return;
    }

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
    if (!token) {
      return;
    }

    try {
      await apiPost<MeetingNotification>(`/v1/meetings/${meetingId}/confirm`, {}, token);
      setMeetingRequests((current) => current.filter((meeting) => meeting.id !== meetingId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm that meeting.");
    }
  }

  async function declineMeetingRequest(meetingId: string) {
    if (!token) {
      return;
    }

    try {
      await apiPost<MeetingNotification>(`/v1/meetings/${meetingId}/decline`, {}, token);
      setMeetingRequests((current) => current.filter((meeting) => meeting.id !== meetingId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decline that meeting.");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">Dashboard</h2>
        <p className="mt-3 max-w-3xl text-neutral-600">
          One place to scan revenue risk, upcoming work, calendar activity, and lightweight reminders without leaving the operational flow.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((action) => (
          <a className="rounded-md border border-line bg-white p-4 transition-colors hover:border-ink" href={action.href} key={action.title}>
            <p className="text-sm font-semibold">{action.title}</p>
            <p className="mt-2 text-sm text-neutral-500">{action.description}</p>
          </a>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Active clients</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.activeClients}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Open invoices</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.openInvoices}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Overdue invoices</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.overdueInvoices}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Pipeline value</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.pipelineValue}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Upcoming meetings</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.upcomingMeetings}</p>
        </div>
        <div className="rounded-md border border-line bg-white p-4">
          <p className="text-sm text-neutral-500">Due this week</p>
          <p className="mt-3 text-2xl font-semibold">{dashboard.metrics.dueThisWeek}</p>
        </div>
      </div>

      <div className="rounded-md border border-line bg-white p-4">
        <div>
          <h3 className="text-lg font-semibold">Meeting requests</h3>
          <p className="mt-1 text-sm text-neutral-500">Clients can request a slot, but you stay in control until you confirm it.</p>
        </div>
        <div className="mt-4 space-y-3">
          {meetingRequests.map((meeting) => (
            <div className="rounded border border-line p-3" key={meeting.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-medium">{meeting.clientName}</div>
                  <div className="mt-1 text-sm text-neutral-500">{meeting.projectName} · {meeting.clientEmail}</div>
                  <div className="mt-2 text-xs uppercase tracking-[0.14em] text-neutral-500">
                    {meeting.requestedStartAt} to {meeting.requestedEndAt}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    aria-label={`Confirm ${meeting.clientName}`}
                    className="rounded bg-accent px-3 py-2 text-sm font-medium text-white"
                    onClick={() => confirmMeetingRequest(meeting.id)}
                    type="button"
                  >
                    Yes
                  </button>
                  <button
                    aria-label={`Decline ${meeting.clientName}`}
                    className="rounded border border-line px-3 py-2 text-sm"
                    onClick={() => declineMeetingRequest(meeting.id)}
                    type="button"
                  >
                    No
                  </button>
                </div>
              </div>
            </div>
          ))}
          {meetingRequests.length === 0 ? <p className="text-sm text-neutral-500">No pending meeting requests right now.</p> : null}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-md border border-line bg-white p-4">
          <div>
            <h3 className="text-lg font-semibold">Urgent items</h3>
            <p className="mt-1 text-sm text-neutral-500">Overdue and high-priority work that should be handled first.</p>
          </div>
          <div className="mt-4 space-y-3">
            {dashboard.urgentItems.map((item) => (
              <a className="block rounded border border-line p-3" href={item.sourcePath} key={item.id}>
                <div className="font-medium">{item.title}</div>
                <div className="mt-1 text-sm text-neutral-500">{item.sourceLabel}</div>
                <div className="mt-2 text-xs uppercase tracking-[0.14em] text-neutral-500">{item.status.replace(/_/g, " ")} · {item.date}</div>
              </a>
            ))}
            {dashboard.urgentItems.length === 0 ? <p className="text-sm text-neutral-500">No urgent items right now.</p> : null}
          </div>
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div>
            <h3 className="text-lg font-semibold">Upcoming agenda</h3>
            <p className="mt-1 text-sm text-neutral-500">Chronological view across deadlines, invoices, reminders, and meetings.</p>
          </div>
          <div className="mt-4 space-y-3">
            {dashboard.upcomingEvents.map((event) => (
              <a className="block rounded border border-line p-3" href={event.sourcePath} key={event.id}>
                <div className="font-medium">{event.title}</div>
                <div className="mt-1 text-sm text-neutral-500">{event.sourceLabel} · {event.date}</div>
              </a>
            ))}
            {dashboard.upcomingEvents.length === 0 ? <p className="text-sm text-neutral-500">No upcoming items yet.</p> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-md border border-line bg-white p-4">
          <div>
            <h3 className="text-lg font-semibold">Calendar</h3>
            <p className="mt-1 text-sm text-neutral-500">Hover a date to inspect everything happening that day.</p>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-2">
            {calendarDays.map((day) => {
              const items = eventsByDate[day.key] ?? [];
              return (
                <button
                  aria-label={day.label}
                  className="min-h-24 rounded border border-line p-2 text-left"
                  key={day.key}
                  onMouseEnter={() => setHoveredDate(day.key)}
                  type="button"
                >
                  <div className="text-sm font-medium">{day.day}</div>
                  <div className="mt-2 space-y-1">
                    {items.slice(0, 2).map((item) => (
                      <div className="rounded bg-neutral-100 px-2 py-1 text-xs" key={item.id}>
                        {item.sourceLabel}
                      </div>
                    ))}
                    {items.length > 2 ? <div className="text-xs text-neutral-500">+{items.length - 2} more</div> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-md border border-line bg-white p-4">
          <div>
            <h3 className="text-lg font-semibold">{hoveredDate ? `Events on ${formatLongDate(hoveredDate)}` : "Date details"}</h3>
            <p className="mt-1 text-sm text-neutral-500">This panel stays stable while you scan the month grid.</p>
          </div>
          <div className="mt-4 space-y-3">
            {hoveredEvents.map((event) => (
              <div className="rounded border border-line p-3" key={event.id}>
                <div className="font-medium">{event.title}</div>
                <div className="mt-1 text-sm text-neutral-500">{event.description ?? event.sourceLabel}</div>
                <div className="mt-2 text-xs uppercase tracking-[0.14em] text-neutral-500">{event.priority} · {event.status.replace(/_/g, " ")}</div>
              </div>
            ))}
            {hoveredDate && hoveredEvents.length === 0 ? <p className="text-sm text-neutral-500">Nothing scheduled for this date.</p> : null}
            {!hoveredDate ? <p className="text-sm text-neutral-500">Hover a calendar date to inspect its events.</p> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <form className="grid gap-3 rounded-md border border-line bg-white p-4" onSubmit={createReminder}>
          <div>
            <h3 className="text-lg font-semibold">Add reminder</h3>
            <p className="mt-1 text-sm text-neutral-500">Create a lightweight manual event that joins the same dashboard timeline.</p>
          </div>
          <label className="grid gap-2 text-sm">
            <span>Reminder title</span>
            <input aria-label="Reminder title" className="rounded border border-line px-3 py-2" onChange={(event) => setReminderTitle(event.target.value)} required value={reminderTitle} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Reminder date</span>
            <input aria-label="Reminder date" className="rounded border border-line px-3 py-2" onChange={(event) => setReminderDate(event.target.value)} required type="date" value={reminderDate} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Reminder notes</span>
            <textarea aria-label="Reminder notes" className="rounded border border-line px-3 py-2" onChange={(event) => setReminderNotes(event.target.value)} value={reminderNotes} />
          </label>
          <label className="grid gap-2 text-sm">
            <span>Reminder priority</span>
            <select aria-label="Reminder priority" className="rounded border border-line px-3 py-2" onChange={(event) => setReminderPriority(event.target.value as DashboardPriority)} value={reminderPriority}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <button className="rounded bg-accent px-4 py-2 text-sm font-medium text-white" type="submit">
            Add reminder
          </button>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </form>

        <div className="rounded-md border border-line bg-white p-4">
          <div>
            <h3 className="text-lg font-semibold">Manual reminders</h3>
            <p className="mt-1 text-sm text-neutral-500">Quick actions stay here; the calendar and agenda inherit the same reminder data.</p>
          </div>

          <div className="mt-4 space-y-3">
            {dashboard.manualReminders.map((reminder) => (
              <div className="rounded border border-line p-3" key={reminder.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{reminder.title}</div>
                    <div className="mt-1 text-sm text-neutral-500">{reminder.notes ?? reminder.date}</div>
                  </div>
                  {reminder.status !== "done" ? (
                    <button
                      aria-label={`Mark ${reminder.title} done`}
                      className="rounded border border-line px-3 py-2 text-sm"
                      onClick={() => markReminderDone(reminder.id)}
                      type="button"
                    >
                      Mark done
                    </button>
                  ) : (
                    <span className="text-xs uppercase tracking-[0.14em] text-neutral-500">Done</span>
                  )}
                </div>
              </div>
            ))}
            {dashboard.manualReminders.length === 0 ? <p className="text-sm text-neutral-500">No manual reminders yet.</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
