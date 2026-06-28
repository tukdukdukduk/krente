import { appRoutes } from "@centralee/config";
import { Navigate, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";

export function AppLayout() {
  const { isAuthenticated, isLoading, session, userName, logout } = useAuth();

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
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-white px-4 py-6 lg:flex lg:flex-col">
        <div className="mb-8">
          <img src="/logo.png" alt="Centralee" className="h-6 w-auto object-contain mb-3" />
          <h1 className="mt-2 text-xl font-semibold">Freelancer OS</h1>
        </div>

        <nav className="flex-1 space-y-1">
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

        {/* Logout — pinned to sidebar bottom */}
        <div className="mt-4 border-t border-line pt-4">
          <button
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
            onClick={() => logout()}
            type="button"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log out
          </button>
        </div>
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

