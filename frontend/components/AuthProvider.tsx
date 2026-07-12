"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { request } from "@/services/api";

interface AuthContextType {
  token: string | null;
  role: string | null;
  name: string | null;
  userId: string | null;
  loading: boolean;
  login: (token: string, role: string, name: string, userId: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedRole = localStorage.getItem("role");
    const storedName = localStorage.getItem("name");
    const storedUserId = localStorage.getItem("userId");

    if (storedToken) {
      setToken(storedToken);
      setRole(storedRole);
      setName(storedName);
      setUserId(storedUserId);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // Route guard
    if (!loading) {
      const publicPaths = ["/login", "/signup"];
      const isPublicPath = publicPaths.includes(pathname);

      if (!token && !isPublicPath) {
        router.push("/login");
      } else if (token && isPublicPath) {
        router.push("/dashboard");
      }
    }
  }, [token, loading, pathname, router]);

  const login = (jwtToken: string, userRole: string, userName: string, id: string) => {
    localStorage.setItem("token", jwtToken);
    localStorage.setItem("role", userRole);
    localStorage.setItem("name", userName);
    localStorage.setItem("userId", id);
    setToken(jwtToken);
    setRole(userRole);
    setName(userName);
    setUserId(id);
    router.push("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    localStorage.removeItem("userId");
    setToken(null);
    setRole(null);
    setName(null);
    setUserId(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ token, role, name, userId, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
