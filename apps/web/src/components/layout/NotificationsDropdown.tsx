import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell, Calendar, FileCheck, Handshake } from "lucide-react";
import type { PlatformNotification } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet, apiPost } from "../../lib/apiClient";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export function NotificationsDropdown() {
  const { token, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<PlatformNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!token || !isAuthenticated) return;

    let mounted = true;

    async function fetchNotifications() {
      try {
        const data = await apiGet<PlatformNotification[]>("/v1/notifications", token!);
        if (mounted) {
          setNotifications(data);
        }
      } catch (error) {
        // Silent fail for background polling
      }
    }

    // Initial fetch
    fetchNotifications();

    // Poll every 60 seconds
    const intervalId = setInterval(fetchNotifications, 60000);

    return () => {
      mounted = false;
      clearInterval(intervalId);
    };
  }, [token, isAuthenticated]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  async function handleNotificationClick(notification: PlatformNotification) {
    setIsOpen(false);
    if (!notification.isRead && notification.type !== "meeting_request") {
      try {
        await apiPost(`/v1/notifications/${notification.id}/read`, {}, token!);
        setNotifications(current => current.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
      } catch (err) {
        console.error("Failed to mark notification as read", err);
      }
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label="Open notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        <Bell className="h-5 w-5 text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background" />
        )}
      </PopoverTrigger>
      
      <PopoverContent
        align="end"
        className="w-[min(20rem,calc(100vw-1rem))] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border-border/40 bg-background/95 p-0 shadow-xl backdrop-blur-md"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 bg-muted/20">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>
        
        <div className="max-h-[360px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted/50 mb-3">
                <Bell className="h-5 w-5 opacity-50" />
              </div>
              <p>You're all caught up!</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map((notification) => {
                const date = new Date(notification.createdAt).toLocaleDateString(undefined, { 
                  month: 'short', 
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                });
                
                const isMeeting = notification.type === "meeting_request";
                const isContract = notification.type === "contract_signed";
                const isProposal = notification.type === "proposal_accepted";

                let Icon = Calendar;
                let bgColor = "bg-primary/10";
                let iconColor = "text-primary";

                if (isContract) {
                  Icon = FileCheck;
                  bgColor = "bg-emerald-500/10";
                  iconColor = "text-emerald-600";
                } else if (isProposal) {
                  Icon = Handshake;
                  bgColor = "bg-blue-500/10";
                  iconColor = "text-blue-600";
                }

                return (
                  <Link 
                    key={notification.id}
                    to={notification.linkUrl || "/dashboard"}
                    onClick={(e) => {
                      if (!notification.linkUrl) e.preventDefault();
                      handleNotificationClick(notification);
                    }}
                    className={`flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors border-b border-border/20 last:border-0 ${notification.isRead ? 'opacity-70' : 'bg-muted/20'}`}
                  >
                    <div className={`mt-1 ${bgColor} p-2 rounded-full ${iconColor} shrink-0`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-snug">
                        {isMeeting ? (
                          <>Meeting request from <span className="text-foreground">{notification.title.replace("Meeting request from ", "")}</span></>
                        ) : (
                          <span className="text-foreground">{notification.title}</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-[11px] font-medium text-primary/80 mt-1">
                        {date}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <div className="shrink-0 mt-2">
                        <span className="block h-2 w-2 rounded-full bg-primary" />
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        
        {notifications.length > 0 && (
          <div className="p-2 border-t border-border/40 bg-muted/10">
            <Link 
              to="/notifications"
              onClick={() => setIsOpen(false)} 
              className="block w-full text-center text-xs font-medium text-primary hover:text-primary/80 py-2 rounded-md hover:bg-muted/50 transition-colors"
            >
              View all notifications
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
