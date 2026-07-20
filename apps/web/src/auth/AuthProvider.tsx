import type { AuthSession } from "@centralee/shared";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet, replayMutationOutbox } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";
import { clearWorkspaceSnapshots } from "../lib/workspaceSnapshots";
import { triggerBackgroundSync } from "../lib/syncWorkspaceData";
import {
  clearStoredSessionSnapshot,
  loadStoredSessionSnapshot,
  saveStoredSessionSnapshot
} from "./sessionSnapshot";
import {
  clearActivity,
  isSessionExpired,
  startActivityTracking,
  touchActivity
} from "./sessionActivity";
import { completeGoogleRedirect } from "./authActions";

type AuthContextValue = {
  isLoading: boolean;
  isAuthenticated: boolean;
  firebaseUser: User | null;
  session: AuthSession | null;
  token: string | null;
  userName: string;
  refreshSession: (forceRefresh?: boolean) => Promise<AuthSession | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  isLoading: true,
  isAuthenticated: false,
  firebaseUser: null,
  session: null,
  token: null,
  userName: "Freelancer",
  refreshSession: async () => null,
  logout: async () => undefined
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [bootstrapSnapshot] = useState(() => loadStoredSessionSnapshot());
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(bootstrapSnapshot?.token ?? null);
  const [session, setSession] = useState<AuthSession | null>(bootstrapSnapshot?.session ?? null);

  const logout = useCallback(async () => {
    clearStoredSessionSnapshot();
    clearWorkspaceSnapshots();
    clearActivity();
    await signOut(firebaseAuth);
  }, []);

  const refreshSession = useCallback(async (forceRefresh?: boolean) => {
    const currentUser = firebaseAuth.currentUser;

    if (!currentUser) {
      setToken(null);
      setSession(null);
      clearStoredSessionSnapshot();
      clearWorkspaceSnapshots();
      return null;
    }

    const idToken = await currentUser.getIdToken(forceRefresh);
    const nextSession = await apiGet<AuthSession>("/v1/auth/session", idToken);
    setToken(idToken);
    setSession(nextSession);
    saveStoredSessionSnapshot({
      token: idToken,
      session: nextSession,
      cachedAt: Date.now()
    });
    if (nextSession.profile?.onboardingStatus === "complete") {
      const workspaceScope = nextSession.workspace?.id ?? nextSession.user.uid;
      triggerBackgroundSync(idToken, workspaceScope);
      void replayMutationOutbox(idToken);
    }

    return nextSession;
  }, []);

  // Auth state listener + inactivity check
  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    void completeGoogleRedirect().catch((error) => {
      console.error("Google sign-in could not be completed:", error);
    }).finally(() => {
      if (!cancelled) unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setToken(null);
        setSession(null);
        clearStoredSessionSnapshot();
        clearWorkspaceSnapshots();
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      // Enforce 10-day inactivity rule
      if (isSessionExpired()) {
        console.info("[auth] Session expired due to 10 days of inactivity — signing out.");
        clearActivity();
        await signOut(firebaseAuth);
        // onAuthStateChanged will fire again with user=null
        return;
      }

      try {
        await refreshSession();
        touchActivity(); // valid login — stamp activity
      } finally {
        setIsLoading(false);
      }
      });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [refreshSession]);

  // Start passive activity tracking (click, keydown, scroll…)
  // so the timestamp stays fresh as long as they're using the app
  useEffect(() => {
    return startActivityTracking();
  }, []);

  // Handle unauthorized event (401 token expiry)
  useEffect(() => {
    function handleUnauthorized() {
      logout();
    }
    window.addEventListener("centralee:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("centralee:unauthorized", handleUnauthorized);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      isAuthenticated: Boolean(firebaseUser || (session && token)),
      firebaseUser,
      session,
      token,
      userName: session?.user.name ?? firebaseUser?.displayName ?? firebaseUser?.email ?? "Freelancer",
      refreshSession,
      logout
    }),
    [firebaseUser, isLoading, logout, refreshSession, session, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
