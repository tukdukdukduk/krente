import { useState, useRef } from "react";
import { appRoutes } from "@centralee/config";
import { Navigate, NavLink, Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { LogOut, Menu } from "lucide-react";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { PageTour } from "../tour/PageTour";

const SidebarNav = ({ logout, onNavClick }: { logout: () => void; onNavClick?: () => void }) => (
  <>
    <nav className="flex-1 space-y-1" aria-label="Sidebar">
      {appRoutes.map((route) => (
        <NavLink
          key={route.path}
          to={route.path}
          onClick={onNavClick}
          className={({ isActive }) =>
            `group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              isActive 
                ? "bg-card text-foreground shadow-sm border border-border/50" 
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border border-transparent"
            }`
          }
        >
          {route.label}
        </NavLink>
      ))}
    </nav>
    <div className="mt-auto border-t border-border/40 pt-6">
      <Button
        variant="ghost"
        className="w-full justify-start text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors rounded-xl"
        onClick={() => logout()}
      >
        <LogOut className="mr-3 h-4 w-4" />
        Log out
      </Button>
    </div>
  </>
);

/** Animated skeleton pulse bars shown while auth is loading */
function ContentSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-3">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="h-4 w-96 max-w-full rounded bg-muted" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl border border-border/40 bg-card" />
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-border/40 bg-card" />
    </div>
  );
}

/** The content area: handles auth redirects, shows skeleton while loading, or renders the child route */
function AppContent() {
  const { isLoading, isFirebaseReady, isAuthenticated, session } = useAuth();

  // Show skeleton while Firebase is initializing (shell is visible for LCP)
  if (isLoading || !isFirebaseReady) {
    return <ContentSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (session && session.nextRoute !== "/dashboard") {
    return <Navigate to={session.nextRoute} replace />;
  }

  return <Outlet />;
}

export function AppLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const menuTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { session, userName, logout } = useAuth();
  const location = useLocation();

  const handleMenuEnter = () => {
    if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    setIsProfileMenuOpen(true);
  };

  const handleMenuLeave = () => {
    menuTimeoutRef.current = setTimeout(() => {
      setIsProfileMenuOpen(false);
    }, 150);
  };

  return (
    <div className="min-h-screen bg-muted/30 text-foreground font-sans">
      <aside className="fixed inset-y-0 left-0 hidden w-[260px] border-r border-border/40 bg-background/80 backdrop-blur-xl px-5 py-8 lg:flex lg:flex-col z-30">
        <div className="mb-10 pl-2 flex items-center gap-3">
          <img fetchPriority="high" src="/logo.png" alt="Centralee Logo" className="h-8 w-8 object-contain rounded-lg" />
          <h1 className="text-xl font-display font-semibold tracking-tight text-foreground">Centralee</h1>
        </div>

        <SidebarNav logout={() => logout()} />
      </aside>

      <main className="lg:pl-[260px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/40 bg-background/80 px-4 sm:px-6 lg:px-8 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" />}>
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:w-[340px] flex flex-col p-5">
                <SheetHeader className="text-left mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <img src="/logo.png" alt="Centralee Logo" className="h-8 w-8 object-contain rounded-lg" />
                    <SheetTitle className="text-xl font-display font-semibold tracking-tight">Centralee</SheetTitle>
                  </div>
                </SheetHeader>
                <SidebarNav 
                  logout={() => { setIsMobileNavOpen(false); logout(); }} 
                  onNavClick={() => setIsMobileNavOpen(false)} 
                />
              </SheetContent>
            </Sheet>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary/80 mb-0.5 hidden sm:block">Workspace</p>
              <p className="text-sm font-medium text-foreground">{userName}'s business</p>
            </div>
          </div>
          <DropdownMenu open={isProfileMenuOpen} onOpenChange={setIsProfileMenuOpen}>
            <DropdownMenuTrigger 
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border/50 bg-card transition-colors hover:border-accent outline-none cursor-pointer"
              onMouseEnter={handleMenuEnter}
              onMouseLeave={handleMenuLeave}
            >
              {session?.profile?.avatarUrl ? (
                <img src={session.profile.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground text-sm font-medium">
                  {userName?.charAt(0).toUpperCase() || "U"}
                </div>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              align="end" 
              className="w-48"
              onMouseEnter={handleMenuEnter}
              onMouseLeave={handleMenuLeave}
            >
              <DropdownMenuItem render={<Link to="/settings/account" />}>
                Account
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link to="/settings" />}>
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem>
                Theme
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout()} variant="destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <div className="flex-1 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full">
          <AppContent />
        </div>
      </main>
      {session?.user.uid && appRoutes.some((route) => route.path === location.pathname) ? (
        <PageTour route={location.pathname as (typeof appRoutes)[number]["path"]} userId={session.user.uid} />
      ) : null}
    </div>
  );
}
