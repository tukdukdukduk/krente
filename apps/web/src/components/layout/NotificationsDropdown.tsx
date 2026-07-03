import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell, Calendar } from "lucide-react";
import type { MeetingNotification } from "@centralee/shared";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet } from "../../lib/apiClient";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export function NotificationsDropdown() {
  const { token, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<MeetingNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!token || !isAuthenticated) return;

    let mounted = true;

    async function fetchNotifications() {
      try {
        const data = await apiGet<MeetingNotification[]>("/v1/notifications", token!);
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

  const unreadCount = notifications.length;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted/50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40">
        <Bell className="h-5 w-5 text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background" />
        )}
      </PopoverTrigger>
      
      <PopoverContent align="end" className="w-80 p-0 shadow-xl overflow-hidden rounded-xl border-border/40 bg-background/95 backdrop-blur-md">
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
                const date = new Date(notification.requestedStartAt).toLocaleDateString(undefined, { 
                  month: 'short', 
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                });
                
                return (
                  <Link 
                    key={notification.id}
                    to="/dashboard"
                    onClick={() => setIsOpen(false)}
                    className="flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors border-b border-border/20 last:border-0"
                  >
                    <div className="mt-1 bg-primary/10 p-2 rounded-full text-primary shrink-0">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-snug">
                        Meeting request from <span className="text-foreground">{notification.clientName}</span>
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        For project: {notification.projectName}
                      </p>
                      <p className="text-[11px] font-medium text-primary/80 mt-1">
                        {date}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        
        {notifications.length > 0 && (
          <div className="p-2 border-t border-border/40 bg-muted/10">
            <Link 
              to="/dashboard"
              onClick={() => setIsOpen(false)} 
              className="block w-full text-center text-xs font-medium text-primary hover:text-primary/80 py-2 rounded-md hover:bg-muted/50 transition-colors"
            >
              Manage all requests
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
