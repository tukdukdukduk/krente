import { createContext, ReactNode, useContext } from "react";

type AuthContextValue = {
  isAuthenticated: boolean;
  userName: string;
};

const AuthContext = createContext<AuthContextValue>({
  isAuthenticated: true,
  userName: "Apoorv"
});

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{ isAuthenticated: true, userName: "Apoorv" }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
