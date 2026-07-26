import { redirect } from "@tanstack/react-router";
import type { Role } from "@/lib/api";

type StoredAuth = {
  token?: string | null;
  user?: { role?: Role; status?: string } | null;
};

function getStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("lumen-auth");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

/** Require any authenticated, active user */
export function requireAuth() {
  const auth = getStoredAuth();
  if (!auth?.token) throw redirect({ to: "/login" });
  if (auth.user?.status === "pending" || auth.user?.role === "pending") {
    throw redirect({ to: "/login" });
  }
}

/** Require specific roles — redirects to / (their own dashboard) if wrong role */
export function requireRole(...roles: Role[]) {
  return () => {
    const auth = getStoredAuth();
    if (!auth?.token) throw redirect({ to: "/login" });
    const role = auth.user?.role;
    if (!role || !roles.includes(role)) throw redirect({ to: "/" });
  };
}
