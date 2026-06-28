import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

/**
 * Shown at `/` — waits for Firebase auth state to resolve, then:
 * - authenticated → nextRoute from session (or /dashboard)
 * - unauthenticated → /login
 */
export function RootRedirect() {
  const { isLoading, isAuthenticated, session } = useAuth();

  if (isLoading) {
    return (
      <main
        style={{
          display: "flex",
          minHeight: "100svh",
          alignItems: "center",
          justifyContent: "center",
          background: "#f7f5ef"
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            border: "3px solid #ded9cd",
            borderTopColor: "#165c4a",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite"
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    );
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
    return (
      <main
        style={{
          display: "flex",
          minHeight: "100svh",
          alignItems: "center",
          justifyContent: "center",
          background: "#f7f5ef"
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            border: "3px solid #ded9cd",
            borderTopColor: "#165c4a",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite"
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={session?.nextRoute ?? "/dashboard"} replace />;
  }

  return <>{children}</>;
}
