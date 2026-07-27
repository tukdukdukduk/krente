import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { AuthSpinner } from "../components/AuthLayout";
import { BrandMark } from "../components/BrandMark";
import { AgencyModuleKey } from "@centralee/shared";

function AuthLoadingScreen() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 text-foreground">
      <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
        <span className="grid size-12 place-items-center rounded-xl bg-foreground text-background">
          <BrandMark className="size-7" />
        </span>
        <AuthSpinner className="mt-6 h-5 w-5 text-primary" />
        <p className="mt-3 text-sm font-semibold">Opening your workspace…</p>
        <p className="mt-1 text-xs text-muted-foreground">Checking your secure session</p>
      </div>
    </main>
  );
}

/**
 * Shown at `/` — waits for Firebase auth state to resolve, then:
 * - authenticated → nextRoute from session (or /dashboard)
 * - unauthenticated → /login
 */
export function RootRedirect() {
  const { isLoading, isAuthenticated, session } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={session?.nextRoute ?? "/dashboard"} replace />;
  }

  return <Navigate to="/login" replace />;
}

/**
 * Wraps guest-only pages (login, signup).
 * If the user is already authenticated, redirect them away.
 */
export function GuestGuard({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, session } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={session?.nextRoute ?? "/dashboard"} replace />;
  }

  return <>{children}</>;
}

export function AgencyPermissionGuard({ children, module }: { children: React.ReactNode; module: AgencyModuleKey }) {
  const { session } = useAuth();
  
  if (session?.workspace?.agencyMode && session.workspace.role === 'member') {
    if (session.workspace.permissions && session.workspace.permissions[module] === false) {
      return (
        <div className="flex h-full min-h-[50vh] flex-col items-center justify-center text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-500 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </div>
          <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="mt-2 text-muted-foreground">You do not have permission to view the {module} module.</p>
        </div>
      );
    }
  }

  return <>{children}</>;
}
