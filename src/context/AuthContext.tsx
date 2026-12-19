"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { createClient } from "@/utils/supabase/client";
import { isAdminRoleName, resolveAllowedViews } from "@/lib/rbac";

export type UserRole = "admin" | "member" | null;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  rawRole: string;
  roleLabel: string;
  allowedViews: string[];
  churchId?: string | null;
  churchName?: string;
  department: string;
  birthday?: string;
  address?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole;
  loading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  updateCurrentUser: (data: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function clearReddoxLocalStorage() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith("reddox_") || key === "rccg_portal_user")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
}

function mapRoleCategory(rawRole?: string | null): UserRole {
  const lower = String(rawRole || "").trim().toLowerCase();
  if (!lower) return null;
  if (isAdminRoleName(lower) || lower === "pastor") {
    return "admin";
  }
  return "member";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const syncFromSupabase = useCallback(async () => {
    const supabase = createClient();
    try {
      const { data, error } = await supabase.auth.getUser();
      const sbUser = data?.user;

      if (error || !sbUser) {
        setUser(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("rccg_portal_user");
        }
        return;
      }

      let profile: any = null;
      const profileRes = await supabase
        .from("profiles")
        .select("full_name,phone,role,role_label,allowed_views,church_id")
        .eq("id", sbUser.id)
        .maybeSingle();

      if (profileRes.error && /role_label|allowed_views/i.test(profileRes.error.message)) {
        const fallback = await supabase
          .from("profiles")
          .select("full_name,phone,role,church_id")
          .eq("id", sbUser.id)
          .maybeSingle();
        profile = fallback.data;
      } else {
        profile = profileRes.data;
      }

      const rawRole = String(
        profile?.role ||
          (sbUser.user_metadata?.role as string) ||
          "usher"
      );
      const roleLabel = String(
        profile?.role_label ||
          profile?.role ||
          (sbUser.user_metadata?.role as string) ||
          rawRole
      );
      const allowedViews = resolveAllowedViews(
        rawRole,
        roleLabel,
        Array.isArray(profile?.allowed_views) ? profile.allowed_views : null
      );

      const metaName =
        profile?.full_name ||
        (sbUser.user_metadata?.full_name as string) ||
        sbUser.email?.split("@")[0] ||
        "Church User";

      let churchName = (sbUser.user_metadata?.church_name as string) || "";
      if (profile?.church_id) {
        const { data: churchRow } = await supabase
          .from("churches")
          .select("name")
          .eq("id", profile.church_id)
          .maybeSingle();
        if (churchRow?.name) churchName = churchRow.name;
      }

      const syncedUser: AuthUser = {
        id: sbUser.id,
        name: metaName,
        email: sbUser.email || "",
        phone: profile?.phone || (sbUser.user_metadata?.phone as string) || "",
        role: mapRoleCategory(rawRole),
        rawRole,
        roleLabel,
        allowedViews,
        churchId: profile?.church_id || null,
        churchName: churchName || undefined,
        department: "Pastoral",
      };

      setUser(syncedUser);

      if (typeof window !== "undefined") {
        localStorage.setItem("rccg_portal_user", JSON.stringify(syncedUser));
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void syncFromSupabase();

    const supabase = createClient();
    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setUser(null);
        setLoading(false);
        if (typeof window !== "undefined") {
          localStorage.removeItem("rccg_portal_user");
        }
      } else {
        void syncFromSupabase();
      }
    });

    return () => {
      authSub?.subscription?.unsubscribe();
    };
  }, [syncFromSupabase]);

  const logout = async () => {
    const supabase = createClient();
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore network errors during signOut
    }
    setUser(null);
    clearReddoxLocalStorage();
  };

  const updateCurrentUser = (data: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...data };
      if (typeof window !== "undefined") {
        localStorage.setItem("rccg_portal_user", JSON.stringify(updated));
      }
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        loading,
        isAuthenticated: !!user,
        refreshUser: syncFromSupabase,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
