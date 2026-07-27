import type { PlatformNotification } from "@centralee/shared";
import { Bell, CalendarClock, CheckCheck, CircleCheckBig, FileCheck2, Handshake, LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost } from "../lib/apiClient";
import { loadWorkspaceSnapshot, saveWorkspaceSnapshot } from "../lib/workspaceSnapshots";

const SNAPSHOT_NAME = "notifications-page-v1";

function notificationPresentation(type: PlatformNotification["type"]) {
  if (type === "meeting_request") return { Icon: CalendarClock, label: "Meeting request", tone: "bg-amber-100 text-amber-800" };
  if (type === "proposal_accepted") return { Icon: Handshake, label: "Proposal accepted", tone: "bg-blue-100 text-blue-800" };
  if (type === "contract_signed") return { Icon: FileCheck2, label: "Contract signed", tone: "bg-emerald-100 text-emerald-800" };
  return { Icon: Bell, label: "Workspace update", tone: "bg-muted text-foreground" };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export function NotificationsPage() {
  const { token, session } = useAuth();
  const snapshotScope = session?.workspace?.id ?? session?.user.uid ?? null;
  const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "unread">("all");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    const cached = loadWorkspaceSnapshot<PlatformNotification[]>(snapshotScope, SNAPSHOT_NAME, {
      safeParse: (input: unknown) => Array.isArray(input)
        ? { success: true, data: input as PlatformNotification[] }
        : { success: false }
    });
    if (cached) {
      setNotifications(cached);
      setIsLoading(false);
    }

    apiGet<PlatformNotification[]>("/v1/notifications", token)
      .then((next) => {
        setNotifications(next);
        saveWorkspaceSnapshot(snapshotScope, SNAPSHOT_NAME, next);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Notifications could not be loaded."))
      .finally(() => setIsLoading(false));
  }, [snapshotScope, token]);

  const unreadCount = useMemo(() => notifications.filter((notification) => !notification.isRead).length, [notifications]);
  const visibleNotifications = activeFilter === "unread"
    ? notifications.filter((notification) => !notification.isRead)
    : notifications;

  async function markRead(notification: PlatformNotification) {
    if (!token || notification.isRead || notification.type === "meeting_request") return;
    const next = notifications.map((item) => item.id === notification.id ? { ...item, isRead: true } : item);
    setNotifications(next);
    saveWorkspaceSnapshot(snapshotScope, SNAPSHOT_NAME, next);
    try {
      await apiPost(`/v1/notifications/${notification.id}/read`, {}, token);
    } catch (reason) {
      setNotifications(notifications);
      setError(reason instanceof Error ? reason.message : "This notification could not be updated.");
    }
  }

  async function markAllRead() {
    if (!token || !unreadCount || isMarkingAll) return;
    setIsMarkingAll(true);
    setError("");
    try {
      await apiPost("/v1/notifications/read-all", {}, token);
      const next = notifications.map((notification) => notification.type === "meeting_request"
        ? notification
        : { ...notification, isRead: true });
      setNotifications(next);
      saveWorkspaceSnapshot(snapshotScope, SNAPSHOT_NAME, next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Notifications could not be updated.");
    } finally {
      setIsMarkingAll(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Activity centre</p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.045em] text-foreground">Notifications</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Requests, signatures, acceptances, and the next action each one needs.</p>
        </div>
        <button
          type="button"
          disabled={!unreadCount || isMarkingAll}
          onClick={markAllRead}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-primary/40 hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
        >
          {isMarkingAll ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
          Mark all read
        </button>
      </header>

      <div className="flex items-center gap-2 border-b border-border pb-3" role="tablist" aria-label="Notification filters">
        {(["all", "unread"] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            role="tab"
            aria-selected={activeFilter === filter}
            onClick={() => setActiveFilter(filter)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${activeFilter === filter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
          >
            {filter === "all" ? `All (${notifications.length})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      {isLoading ? (
        <div className="grid min-h-56 place-items-center rounded-xl border border-border bg-card" role="status">
          <LoaderCircle className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : visibleNotifications.length ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {visibleNotifications.map((notification) => {
            const { Icon, label, tone } = notificationPresentation(notification.type);
            const destination = notification.linkUrl || "/dashboard";
            return (
              <Link
                key={notification.id}
                to={destination}
                onClick={() => void markRead(notification)}
                className={`group flex min-h-24 items-start gap-4 border-b border-border px-4 py-4 transition-colors last:border-b-0 hover:bg-muted/45 sm:px-5 ${notification.isRead ? "" : "bg-primary/[0.035]"}`}
              >
                <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold text-foreground">{notification.title}</strong>
                    <small className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">{label}</small>
                    {!notification.isRead ? <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" /> : null}
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">{notification.message}</span>
                  <span className="mt-2 block text-xs font-medium text-muted-foreground">{formatDate(notification.createdAt)}</span>
                </span>
                <span className="mt-2 hidden text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5 sm:block">
                  {notification.type === "meeting_request" ? "Review request" : "Open"} →
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-border bg-card px-6 text-center">
          <div>
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><CircleCheckBig className="h-6 w-6" /></span>
            <h2 className="mt-4 text-lg font-semibold">{activeFilter === "unread" ? "Nothing unread" : "No notifications yet"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">New client requests and document activity will appear here.</p>
          </div>
        </div>
      )}
    </section>
  );
}
