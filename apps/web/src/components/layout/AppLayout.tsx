import { appRoutes } from "@centralee/config";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { LogOut, Settings } from "lucide-react";
import { Button } from "../ui/button";
import { motion } from "framer-motion";
import { PageTour } from "../tour/PageTour";

export function AppLayout() {
  const { isAuthenticated, isLoading, session, userName, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <main className="grid min-h-screen place-items-center bg-background text-foreground">Loading workspace...</main>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (session && session.nextRoute !== "/dashboard") {
    return <Navigate to={session.nextRoute} replace />;
  }

  return (
    <div className="min-h-screen bg-muted/20 text-foreground font-sans">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 py-6 lg:flex lg:flex-col shadow-sm z-30">
        <div className="mb-8 pl-2 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <span className="font-bold text-lg leading-none">C</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">Centralee</h1>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Sidebar">
          {appRoutes.map((route) => (
            <NavLink
              key={route.path}
              to={route.path}
              className={({ isActive }) =>
                `group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              {route.label}
            </NavLink>
          ))}
        </nav>

        {/* Logout — pinned to sidebar bottom */}
        <div className="mt-auto border-t border-border pt-4">
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            onClick={() => logout()}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>

      <main className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-0.5">Workspace</p>
            <p className="text-sm font-medium text-foreground">{userName}'s business</p>
          </div>
          <Button variant="outline" size="sm" asChild className="rounded-full shadow-sm">
            <a href="/settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </a>
          </Button>
        </header>
        <div className="flex-1 p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
      {session?.user.uid && appRoutes.some((route) => route.path === location.pathname) ? (
        <PageTour route={location.pathname as (typeof appRoutes)[number]["path"]} userId={session.user.uid} />
      ) : null}
    </div>
  );
}
