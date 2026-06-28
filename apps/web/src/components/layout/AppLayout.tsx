import { appRoutes } from "@centralee/config";
import { Navigate, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";

export function AppLayout() {
  const { isAuthenticated, isLoading, session, userName } = useAuth();

  if (isLoading) {
    return <main className="grid min-h-screen place-items-center bg-paper text-ink">Loading workspace...</main>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (session && session.nextRoute !== "/dashboard") {
    return <Navigate to={session.nextRoute} replace />;
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-white px-4 py-6 lg:block">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
          <h1 className="mt-2 text-xl font-semibold">Freelancer OS</h1>
        </div>
        <nav className="space-y-1">
          {appRoutes.map((route) => (
            <NavLink
              className={({ isActive }) =>
                [
                  "block rounded-md px-3 py-2 text-sm font-medium",
                  isActive ? "bg-ink text-white" : "text-ink hover:bg-paper"
                ].join(" ")
              }
              key={route.path}
              to={route.path}
            >
              {route.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="lg:pl-64">
        <header className="flex items-center justify-between border-b border-line bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Workspace</p>
            <p className="text-sm text-neutral-600">{userName}'s business</p>
          </div>
          <a className="rounded-md border border-line px-3 py-2 text-sm" href="/settings">
            Settings
          </a>
        </header>
        <div className="px-5 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
