import type { AuthSession } from "@centralee/shared";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";
import {
  clearActivity,
  isSessionExpired,
  startActivityTracking,
  touchActivity
} from "./sessionActivity";

type AuthContextValue = {
  isLoading: boolean;
  isAuthenticated: boolean;
  firebaseUser: User | null;
  session: AuthSession | null;
  token: string | null;
  userName: string;
  refreshSession: () => Promise<AuthSession | null>;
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
  const [isLoading, setIsLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);

  const logout = useCallback(async () => {
    clearActivity();
    await signOut(firebaseAuth);
  }, []);

  const refreshSession = useCallback(async () => {
    const currentUser = firebaseAuth.currentUser;

    if (!currentUser) {
      setToken(null);
      setSession(null);
      return null;
    }

    const idToken = await currentUser.getIdToken();
    setToken(idToken);

    const nextSession = await apiGet<AuthSession>("/v1/auth/session", idToken);
    setSession(nextSession);

    return nextSession;
  }, []);

  // Auth state listener + inactivity check
  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setToken(null);
        setSession(null);
        setIsLoading(false);
        return;
      }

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
  }, [refreshSession]);

  // Start passive activity tracking (click, keydown, scroll…)
  // so the timestamp stays fresh as long as they're using the app
  useEffect(() => {
    return startActivityTracking();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      isAuthenticated: Boolean(firebaseUser),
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
