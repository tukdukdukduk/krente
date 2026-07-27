import { useEffect, useMemo, useRef, useState } from "react";
import { agencyAppRoutes, type AgencyAppRoutePath, type AppRoutePath } from "@centralee/config";
import {
  BriefcaseBusiness,
  Bell,
  CheckCircle2,
  CloudOff,
  ChevronRight,
  ContactRound,
  FileSignature,
  FileText,
  FolderKanban,
  HardDrive,
  Gauge,
  Landmark,
  LayoutDashboard,
  LockKeyhole,
  MessageSquareQuote,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Target,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { Navigate, NavLink, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { useAuth } from "../../auth/AuthProvider";
import { BrandMark } from "../BrandMark";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";
import { PageTour } from "../tour/PageTour";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { queuedMutationCount } from "../../lib/mutationOutbox";
import { useBilling } from "../../billing/BillingProvider";
import { routeEntitlements } from "../../billing/routeEntitlements";
import { getHostMode } from "../../routes/hostMode";
import { AgencyPermissions, AgencyModuleKey } from "@centralee/shared";

const routeIcons: Record<AgencyAppRoutePath, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/crm": ContactRound,
  "/pipeline": Target,
  "/leads": BriefcaseBusiness,
  "/proposals": FileText,
  "/clients": UsersRound,
  "/feedback": MessageSquareQuote,
  "/projects": FolderKanban,
  "/storage": HardDrive,
  "/invoices": ReceiptText,
  "/contracts": FileSignature,
  "/payments": Landmark,
  "/notifications": Bell,
  "/settings": SlidersHorizontal,
  "/team": UsersRound,
};

const navigationGroups: Array<{ label: string; paths: AgencyAppRoutePath[] }> = [
  { label: "Today", paths: ["/dashboard"] },
  { label: "Find work", paths: ["/crm", "/pipeline", "/leads", "/clients", "/feedback"] },
  { label: "Win work", paths: ["/proposals", "/contracts"] },
  { label: "Do the work", paths: ["/projects", "/storage"] },
  { label: "Get paid", paths: ["/invoices", "/payments"] },
  { label: "System", paths: ["/team", "/notifications", "/settings"] },
];

const routeByPath = new Map(agencyAppRoutes.map((route) => [route.path, route]));

function WorkspaceNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const { state, can } = useBilling();
  const { session } = useAuth();
  const isAgencyMode = getHostMode(window.location.hostname) === "agency" || session?.workspace?.agencyMode === true;
  const permissions = session?.workspace?.permissions;

  const filteredGroups = useMemo(() => {
    return navigationGroups.map(group => {
      const filteredPaths = group.paths.filter(path => {
        if (path === "/team") return isAgencyMode;
        
        if (isAgencyMode && permissions && session.workspace?.role === "member") {
          if (path === "/leads" && !permissions.leads) return false;
          if (path === "/pipeline" && !permissions.pipeline) return false;
          if (path === "/projects" && !permissions.projects) return false;
          if (path === "/proposals" && !permissions.proposals) return false;
          if (path === "/contracts" && !permissions.contracts) return false;
          if (path === "/invoices" && !permissions.invoices) return false;
          if (path === "/payments" && !permissions.payments) return false;
          if (path === "/storage" && !permissions.storage) return false;
          if ((path === "/crm" || path === "/clients" || path === "/feedback") && !permissions.crm) return false;
        }
        return true;
      });
      return { ...group, paths: filteredPaths };
    }).filter(group => group.paths.length > 0);
  }, [isAgencyMode, permissions, session?.workspace?.role]);

  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1" aria-label="Workspace navigation">
      {filteredGroups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-2.5 text-[11px] font-semibold text-[#A8D9BF]/60">{group.label}</p>
          <div className="space-y-1">
            {group.paths.map((path) => {
              const route = routeByPath.get(path) || (path === "/team" ? { path: "/team", label: "Team", section: "system" } : undefined);
              const Icon = routeIcons[path];
              const feature = routeEntitlements[path as keyof typeof routeEntitlements];
              const locked = state.status === "ready" && feature ? !can(feature) : false;
              if (!route) return null;

              return (
                <NavLink
                  end
                  key={path}
                  to={path}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex min-h-10 items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-semibold transition-[background-color,color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#031713] ${
                      isActive
                        ? "bg-[#D8F06F] text-[#031713]"
                        : "text-[#D7E5DF] hover:translate-x-0.5 hover:bg-[#15513F]/70 hover:text-white"
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span className="min-w-0 flex-1 truncate">{route.label}</span>
                  {locked ? <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#A8D9BF]/70" aria-label="Upgrade required" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-60 group-aria-[current=page]:opacity-60" />}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function WorkspaceCommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { state, can } = useBilling();

  const visibleRoutes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return normalized
      ? agencyAppRoutes.filter((route) => `${route.label} ${route.section}`.toLowerCase().includes(normalized))
      : agencyAppRoutes;
  }, [query]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogHeader className="sr-only">
          <DialogTitle>Move through Centralee</DialogTitle>
          <DialogDescription>Search workspace destinations.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Where do you want to go?"
            className="h-14 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">esc</kbd>
        </div>
        <div className="max-h-[min(28rem,65dvh)] overflow-y-auto p-2">
          {visibleRoutes.length ? (
            visibleRoutes.map((route) => {
              const Icon = routeIcons[route.path];
              const feature = routeEntitlements[route.path as keyof typeof routeEntitlements];
              const locked = state.status === "ready" && feature ? !can(feature) : false;
              return (
                <button
                  key={route.path}
                  type="button"
                  onClick={() => {
                    navigate(route.path);
                    onOpenChange(false);
                  }}
                  className="group flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-sm font-semibold text-foreground">{route.label}</strong>
                    <small className="block text-xs text-muted-foreground">{route.section}</small>
                  </span>
                  {locked ? <LockKeyhole className="h-4 w-4 text-muted-foreground" aria-label="Upgrade required" /> : <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100" />}
                </button>
              );
            })
          ) : (
            <div className="grid min-h-32 place-items-center px-4 text-center">
              <div>
                <p className="text-sm font-semibold">No destination found</p>
                <p className="mt-1 text-xs text-muted-foreground">Try clients, invoices, or projects.</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>One workspace, every stage</span>
          <span>Enter to open</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WorkspaceSyncIndicator() {
  const [isOnline, setIsOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [savedLocally, setSavedLocally] = useState(false);
  const savedTimerRef = useRef<number>();

  useEffect(() => {
    const refreshCount = (event?: Event) => {
      const detail = (event as CustomEvent<{ pendingCount?: number; savedLocally?: boolean }> | undefined)?.detail;
      if (typeof detail?.pendingCount === "number") setPendingCount(detail.pendingCount);
      else void queuedMutationCount().then(setPendingCount);
      if (detail?.savedLocally) {
        setSavedLocally(true);
        window.clearTimeout(savedTimerRef.current);
        savedTimerRef.current = window.setTimeout(() => setSavedLocally(false), 2500);
      }
    };
    const online = () => { setIsOnline(true); refreshCount(); };
    const offline = () => setIsOnline(false);
    refreshCount();
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("centralee:sync-state", refreshCount);
    return () => {
      window.clearTimeout(savedTimerRef.current);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("centralee:sync-state", refreshCount);
    };
  }, []);

  if (isOnline && pendingCount === 0 && !savedLocally) return null;
  return (
    <div className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold ${isOnline ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-800"}`} role="status" aria-live="polite">
      {savedLocally ? <CheckCircle2 className="h-3.5 w-3.5" /> : isOnline ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CloudOff className="h-3.5 w-3.5" />}
      {savedLocally
        ? pendingCount ? `Saved · syncing ${pendingCount}` : "Saved in browser"
        : isOnline ? `Syncing ${pendingCount}` : pendingCount ? `${pendingCount} saved offline` : "Offline"}
    </div>
  );
}

export function AppLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const { isAuthenticated, isLoading, session, userName, logout } = useAuth();
  const { context: billingContext } = useBilling();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const currentRoute = agencyAppRoutes.find((route) => route.path === location.pathname);

  useEffect(() => {
    const openCommand = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", openCommand);
    return () => window.removeEventListener("keydown", openCommand);
  }, []);

  useEffect(() => {
    if (!isProfileOpen) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) setIsProfileOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsProfileOpen(false);
      profileTriggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isProfileOpen]);

  useEffect(() => {
    if (session?.workspace?.agencyMode && session.workspace.brandColor) {
      document.documentElement.style.setProperty('--brand-primary', session.workspace.brandColor);
    } else {
      document.documentElement.style.removeProperty('--brand-primary');
    }
    return () => { document.documentElement.style.removeProperty('--brand-primary'); };
  }, [session?.workspace?.brandColor, session?.workspace?.agencyMode]);


  if (isLoading) {
    return (
      <main className="workspace-loading grid min-h-[100dvh] place-items-center bg-background text-foreground">
        <div className="grid justify-items-center gap-4" role="status" aria-live="polite">
          <BrandMark className="h-11 w-11 text-primary" />
          <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
            <span className="block h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <span className="text-sm font-medium text-muted-foreground">Opening your workspace</span>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (session && session.nextRoute !== "/dashboard") return <Navigate to={session.nextRoute} replace />;

  const initial = userName?.trim().charAt(0).toUpperCase() || "C";

  const isAgencyMode = session?.workspace?.agencyMode === true;
  const brandName = isAgencyMode && session?.workspace?.brandName ? session.workspace.brandName : "Centralee";
  const logoUrl = isAgencyMode && session?.workspace?.logoUrl ? session.workspace.logoUrl : null;

  return (
    <div className="centralee-app min-h-[100dvh] overflow-x-clip bg-background font-sans text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col bg-[#031713] px-4 pb-4 pt-5 text-white lg:flex">
        <Link to="/dashboard" className="mb-6 flex items-center gap-3 rounded-lg px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F]">
          {logoUrl ? (
            <img src={logoUrl} alt={brandName} className="h-9 w-9 rounded-lg object-contain bg-white" />
          ) : (
            <BrandMark className="h-9 w-9 rounded-lg border border-white/15 bg-[#15513F] p-1.5 text-[#FFFEF8]" />
          )}
          <span>
            <strong className="block text-[17px] font-bold tracking-[-0.035em]">{brandName}</strong>
            {!isAgencyMode && <small className="block text-[10px] font-medium text-[#A8D9BF]/70">Independent work, connected</small>}
          </span>
        </Link>

        <WorkspaceNavigation />

        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="mb-3 flex items-center gap-2 px-2 text-[10px] font-semibold text-[#A8D9BF]/55" aria-hidden="true">
            <span>Find</span><ChevronRight className="h-3 w-3" /><span>Win</span><ChevronRight className="h-3 w-3" /><span>Do</span><ChevronRight className="h-3 w-3" /><span>Paid</span>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="flex min-h-10 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-semibold text-[#D7E5DF] transition-colors hover:bg-[#15513F]/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F]"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex min-h-[100dvh] min-w-0 flex-col lg:pl-[272px]">
        <header className="safe-area-x sticky top-0 z-20 flex h-[68px] items-center justify-between gap-3 border-b border-border/80 bg-background/95 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open workspace navigation" />}>
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(22rem,calc(100vw-1rem))] gap-0 border-0 bg-[#031713] p-4 text-white [&_[data-slot=sheet-close]]:text-white [&_[data-slot=sheet-close]:hover]:bg-white/10">
                <SheetHeader className="mb-5 p-0 text-left">
                  <div className="flex items-center gap-3">
                    {logoUrl ? (
                      <img src={logoUrl} alt={brandName} className="h-9 w-9 rounded-lg object-contain bg-white" />
                    ) : (
                      <BrandMark className="h-9 w-9 rounded-lg border border-white/15 bg-[#15513F] p-1.5 text-[#FFFEF8]" />
                    )}
                    <SheetTitle className="text-lg font-bold tracking-[-0.03em] text-white">{brandName}</SheetTitle>
                  </div>
                </SheetHeader>
                <WorkspaceNavigation onNavigate={() => setIsMobileNavOpen(false)} />
                <button
                  type="button"
                  onClick={() => { setIsMobileNavOpen(false); logout(); }}
                  className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-lg border-t border-white/10 px-2.5 pt-4 text-sm font-semibold text-[#D7E5DF]"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground">{userName}'s workspace</p>
              <p className="truncate text-sm font-semibold tracking-[-0.01em] text-foreground">{currentRoute?.label ?? "Workspace"}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="hidden h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-border bg-card px-3 text-left text-sm text-muted-foreground transition-[border-color,background-color] hover:border-primary/40 hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex"
          >
            <Search className="h-4 w-4" />
            <span className="flex-1">Move through your workspace</span>
            <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground">⌘ K</kbd>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsCommandOpen(true)} aria-label="Search workspace">
              <Search className="h-5 w-5" />
            </Button>
            <WorkspaceSyncIndicator />
            <NotificationsDropdown />
            <div className="relative" ref={profileMenuRef}>
              <button
                aria-expanded={isProfileOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
                className="grid h-10 w-10 place-items-center overflow-hidden rounded-lg bg-primary text-sm font-bold text-primary-foreground outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onClick={() => setIsProfileOpen((open) => !open)}
                ref={profileTriggerRef}
                type="button"
              >
                {session?.profile?.avatarUrl ? <img src={session.profile.avatarUrl} alt="Your profile" className="h-full w-full object-cover" /> : initial}
              </button>
              {isProfileOpen ? (
                <div
                  aria-label="Profile menu"
                  className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_16px_40px_rgba(3,23,19,0.18)]"
                  role="menu"
                >
                  <div className="px-2 py-1.5">
                  <span className="block truncate text-sm font-semibold text-foreground">{userName}</span>
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Workspace owner</span>
                  </div>
                  <div className="-mx-1 my-1 h-px bg-border" />
                  {[
                    { href: "/settings/account", label: "Account", icon: Gauge },
                    { href: "/settings", label: "Settings", icon: Settings },
                    { href: "/theme", label: "Appearance", icon: SlidersHorizontal },
                  ].map((item) => (
                    <Link
                      className="flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      key={item.href}
                      onClick={() => setIsProfileOpen(false)}
                      role="menuitem"
                      to={item.href}
                    >
                      <item.icon className="h-4 w-4" /> {item.label}
                    </Link>
                  ))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <button
                    className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => { setIsProfileOpen(false); logout(); }}
                    role="menuitem"
                    type="button"
                  >
                    <LogOut className="h-4 w-4" /> Log out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {billingContext?.status === "trialing" ? <div className="mx-4 mt-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-foreground sm:mx-6 lg:mx-8">7-day Agency trial · {billingContext.trialDaysRemaining ?? 0} days left · <Link className="underline" to="/pricing">Choose a plan</Link></div> : null}
        {billingContext?.status === "exploring" ? <div className="mx-4 mt-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-foreground sm:mx-6 lg:mx-8">Explore mode · Browse the workspace and start your 7-day Agency trial when you are ready · <Link className="underline" to="/pricing">Start trial</Link></div> : null}
        {billingContext?.status === "expired" ? <div className="mx-4 mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-semibold text-foreground sm:mx-6 lg:mx-8">Your trial or subscription has ended. Your data is preserved · <Link className="underline" to="/pricing">Choose a plan</Link></div> : null}
        <div className="workspace-content safe-area-bottom mx-auto w-full max-w-[1480px] min-w-0 flex-1 p-4 sm:p-6 lg:p-8 xl:p-10">
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {billingContext?.status === "expired" && location.pathname !== "/settings/account" ? (
              <section className="grid min-h-[65dvh] place-items-center px-4 py-12 text-center">
                <div className="max-w-xl"><LockKeyhole className="mx-auto h-10 w-10 text-primary" /><h1 className="mt-5 text-2xl font-bold">Your Agency trial has ended</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Your workspace data is preserved. Choose a plan to continue.</p><Link className="mt-6 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground" to="/pricing">Choose a plan</Link></div>
              </section>
            ) : <Outlet />}
          </motion.div>
        </div>
      </main>

      <WorkspaceCommandMenu open={isCommandOpen} onOpenChange={setIsCommandOpen} />
      {session?.user.uid && location.pathname !== "/team" && agencyAppRoutes.some((route) => route.path === location.pathname) ? (
        <PageTour route={location.pathname as AppRoutePath} userId={session.user.uid} />
      ) : null}
    </div>
  );
}
