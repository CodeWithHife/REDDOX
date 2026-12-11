"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Member, getStoredData, saveToStorage } from "@/lib/churchData";
import { createClient } from "@/utils/supabase/client";

export type UserRole = "admin" | "member" | null;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  department: string;
  birthday?: string;
  address?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole;
  isAuthenticated: boolean;
  loginAs: (role: "admin" | "member", memberId?: string) => void;
  logout: () => void;
  updateCurrentUser: (data: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const demoAccounts = {
  admin: {
    id: "mem-1",
    name: "Pastor Tosin Adewale",
    email: "tosin.adewale@rccgrehoboth.org",
    phone: "2349112521558",
    role: "admin" as UserRole,
    department: "Pastoral",
    birthday: "1985-05-14",
    address: "Leme, Abeokuta, Ogun State",
  },
  member: {
    id: "mem-2",
    name: "Sister Blessing Adeyemi",
    email: "blessing.adeyemi@gmail.com",
    phone: "2348031234567",
    role: "member" as UserRole,
    department: "Choir",
    birthday: "1996-09-22",
    address: "Kuto, Abeokuta, Ogun State",
  },
  member2: {
    id: "mem-3",
    name: "Brother Samuel Okon",
    email: "samuel.okon@yahoo.com",
    phone: "2348029876543",
    role: "member" as UserRole,
    department: "Ushering",
    birthday: "1994-11-05",
    address: "Ibara, Abeokuta, Ogun State",
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const supabase = createClient();

    // Check saved local session + sync active Supabase session on client mount
    if (typeof window !== "undefined") {
      const savedUser = localStorage.getItem("rccg_portal_user");
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          setUser(demoAccounts.member);
        }
      } else {
        setUser(demoAccounts.member);
      }
    }

    supabase.auth
      .getUser()
      .then(({ data }) => {
        const sbUser = data?.user;
        if (!sbUser) return;
        const metaName =
          (sbUser.user_metadata?.full_name as string) ||
          (sbUser.user_metadata?.church_name ? `Pastor ${String(sbUser.user_metadata.church_name).split(" ")[0]}` : "") ||
          sbUser.email?.split("@")[0] ||
          "Church Admin";
        const syncedUser: AuthUser = {
          id: sbUser.id,
          name: metaName,
          email: sbUser.email || "",
          phone: (sbUser.user_metadata?.phone as string) || "",
          role: "admin",
          department: "Pastoral",
        };
        setUser(syncedUser);
        if (typeof window !== "undefined") {
          localStorage.setItem("rccg_portal_user", JSON.stringify(syncedUser));
          const churchNameMeta = sbUser.user_metadata?.church_name as string | undefined;
          if (churchNameMeta && !localStorage.getItem("reddox_church_profile")) {
            localStorage.setItem(
              "reddox_church_profile",
              JSON.stringify({
                churchName: churchNameMeta,
                pastorName: metaName,
                contactEmail: sbUser.email || "",
              })
            );
          }
        }
      })
      .catch(() => { });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("rccg_portal_user");
        }
      } else if (session?.user) {
        const sbUser = session.user;
        const metaName =
          (sbUser.user_metadata?.full_name as string) ||
          sbUser.email?.split("@")[0] ||
          "Church Admin";
        const syncedUser: AuthUser = {
          id: sbUser.id,
          name: metaName,
          email: sbUser.email || "",
          phone: (sbUser.user_metadata?.phone as string) || "",
          role: "admin",
          department: "Pastoral",
        };
        setUser(syncedUser);
        if (typeof window !== "undefined") {
          localStorage.setItem("rccg_portal_user", JSON.stringify(syncedUser));
        }
      }
    });

    return () => {
      authSub?.subscription?.unsubscribe();
    };
  }, []);

  const loginAs = (role: "admin" | "member", memberId?: string) => {
    let targetUser: AuthUser = demoAccounts.member;

    if (role === "admin") {
      targetUser = demoAccounts.admin;
    } else if (memberId === "mem-3") {
      targetUser = demoAccounts.member2;
    } else if (memberId) {
      const { members } = getStoredData();
      const found = members.find((m: Member) => m.id === memberId);
      if (found) {
        targetUser = {
          id: found.id,
          name: found.name,
          email: found.email,
          phone: found.phone,
          role: "member",
          department: found.department,
          birthday: found.birthday,
          address: found.address,
        };
      }
    }

    setUser(targetUser);
    if (typeof window !== "undefined") {
      localStorage.setItem("rccg_portal_user", JSON.stringify(targetUser));
    }
  };

  const logout = () => {
    const supabase = createClient();
    void supabase.auth.signOut().catch(() => { });
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("rccg_portal_user");
      localStorage.removeItem("reddox_scoped_staff_session");
    }
  };

  const updateCurrentUser = (data: Partial<AuthUser>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("rccg_portal_user", JSON.stringify(updated));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        loginAs,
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
