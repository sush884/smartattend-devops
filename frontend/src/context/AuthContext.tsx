import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import { AuthUser } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  unreadNotifications: number;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("smartattend_token")
  );
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem("smartattend_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  });
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState<boolean>(Boolean(token));

  const refreshMe = useCallback(async () => {
    const currentToken = localStorage.getItem("smartattend_token");
    if (!currentToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get("/auth/me");
      const fetchedUser = res.data.data.user as AuthUser;
      setUser(fetchedUser);
      setUnreadNotifications(res.data.data.unreadNotifications ?? 0);
      localStorage.setItem("smartattend_user", JSON.stringify(fetchedUser));
    } catch {
      localStorage.removeItem("smartattend_token");
      localStorage.removeItem("smartattend_user");
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void refreshMe();
    } else {
      setLoading(false);
    }
  }, [token, refreshMe]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post("/auth/login", { email, password });
    const { token: newToken, user: loggedUser } = res.data.data as {
      token: string;
      user: AuthUser;
    };
    localStorage.setItem("smartattend_token", newToken);
    localStorage.setItem("smartattend_user", JSON.stringify(loggedUser));
    setToken(newToken);
    setUser(loggedUser);
    return loggedUser;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem("smartattend_token")) {
        await api.post("/auth/logout");
      }
    } catch {
      // ignore network error on logout
    } finally {
      localStorage.removeItem("smartattend_token");
      localStorage.removeItem("smartattend_user");
      setToken(null);
      setUser(null);
      setUnreadNotifications(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, token, unreadNotifications, loading, login, logout, refreshMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
