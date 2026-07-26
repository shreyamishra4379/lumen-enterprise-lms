import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, normalizeUser, setUnauthorizedHandler, type User } from "@/lib/api";

type AuthState = {
  token: string | null;
  user: User | null;
};

type AuthContextValue = AuthState & {
  ready: boolean;
  isAuthenticated: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    organizationCode?: string;
  }) => Promise<{ message: string }>;
  logout: () => void;
};

type LoginResponse = {
  token: string;
  user: unknown;
};

type RegisterResponse = {
  message: string;
  user: unknown;
};

const storageKey = "lumen-auth";
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({ token: null, user: null });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthState;
        setAuth(parsed);
      } catch {
        window.localStorage.removeItem(storageKey);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuth({ token: null, user: null });
      window.localStorage.removeItem(storageKey);
    });
  }, []);

  const persist = (nextAuth: AuthState) => {
    setAuth(nextAuth);
    window.localStorage.setItem(storageKey, JSON.stringify(nextAuth));
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      ...auth,
      ready,
      isAuthenticated: Boolean(auth.token && auth.user),

      login: async (payload) => {
        const response = await apiRequest<LoginResponse>("/auth/login", {
          method: "POST",
          body: payload,
        });
        persist({ token: response.token, user: normalizeUser(response.user) });
      },

      // Registration no longer logs in — account is pending approval
      register: async (payload) => {
        const response = await apiRequest<RegisterResponse>("/auth/register", {
          method: "POST",
          body: payload,
        });
        return { message: response.message };
      },

      logout: () => {
        setAuth({ token: null, user: null });
        window.localStorage.removeItem(storageKey);
      },
    }),
    [auth, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
