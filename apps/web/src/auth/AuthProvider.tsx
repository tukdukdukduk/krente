import type { AuthSession } from "@centralee/shared";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";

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

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setToken(null);
        setSession(null);
        setIsLoading(false);
        return;
      }

      try {
        await refreshSession();
      } finally {
        setIsLoading(false);
      }
    });
  }, [refreshSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      isAuthenticated: Boolean(firebaseUser),
      firebaseUser,
      session,
      token,
      userName: session?.user.name ?? firebaseUser?.displayName ?? firebaseUser?.email ?? "Freelancer",
      refreshSession,
      logout: () => signOut(firebaseAuth)
    }),
    [firebaseUser, isLoading, refreshSession, session, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
