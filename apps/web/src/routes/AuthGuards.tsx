import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { AuthSpinner } from "../components/AuthLayout";
import { BrandMark } from "../components/BrandMark";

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
