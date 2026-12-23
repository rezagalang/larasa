import { useEffect, useState, type ReactNode } from "react";
import { api, refreshSession, setAccessToken, setSessionEndHandler, type User } from "../lib/api";
import { AuthContext, type AuthContextValue } from "./context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // pulihkan sesi saat halaman di-reload
  useEffect(() => {
    setSessionEndHandler(() => setUser(null));
    refreshSession()
      .then(async (ok) => {
        if (ok) setUser((await api<{ user: User }>("/auth/me")).user);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function authenticate(path: string, body: object) {
    const data = await api<{ user: User; accessToken: string }>(path, body, "POST");
    setAccessToken(data.accessToken);
    setUser(data.user);
  }

  const value: AuthContextValue = {
    user,
    loading,
    login: (email, password) => authenticate("/auth/login", { email, password }),
    register: (name, email, password) =>
      authenticate("/auth/register", { name, email, password }),
    logout: async () => {
      await api("/auth/logout", undefined, "POST");
      setAccessToken(null);
      setUser(null);
    },
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}