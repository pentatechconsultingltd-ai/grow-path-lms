import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { recordSession } from "@/lib/sessionTracking";

// Canonical roles. Legacy 'admin' is normalised to 'super_admin' on read.
export type UserRole = "student" | "instructor" | "tenant_admin" | "super_admin";

interface Profile {
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  initialising: boolean;
  loading: boolean;
  roleLoading: boolean;
  userRole: UserRole | null;
  /** tenant_id from the user_roles row (null for super_admin / global students). */
  userTenantId: string | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signUp: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normaliseRole = (raw: string | null | undefined): UserRole | null => {
  if (!raw) return null;
  if (raw === "admin") return "super_admin"; // legacy alias
  if (raw === "super_admin" || raw === "tenant_admin" || raw === "instructor" || raw === "student") {
    return raw;
  }
  return null;
};

export const dashboardPathFor = (role: UserRole | null): string => {
  if (role === "super_admin") return "/admin/dashboard";
  if (role === "tenant_admin") return "/tenant/dashboard";
  if (role === "instructor") return "/instructor/dashboard";
  return "/dashboard";
};

const readCachedSession = (): Session | null => {
  try {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    if (!url) return null;
    const ref = url.match(/https?:\/\/([^.]+)\./)?.[1];
    if (!ref) return null;
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const session: Session | null = parsed?.currentSession ?? parsed ?? null;
    if (!session?.access_token || !session?.user) return null;
    if (session.expires_at && session.expires_at * 1000 < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const cached = readCachedSession();
  const [session, setSession] = useState<Session | null>(cached);
  const [user, setUser] = useState<User | null>(cached?.user ?? null);
  const [initialising, setInitialising] = useState<boolean>(!cached);
  const [roleLoading, setRoleLoading] = useState<boolean>(!!cached);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [userTenantId, setUserTenantId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const fetchUserRole = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role, tenant_id")
      .eq("user_id", userId)
      .maybeSingle();
    setUserRole(normaliseRole(data?.role));
    setUserTenantId((data?.tenant_id as string | null) ?? null);
    setRoleLoading(false);
  };

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, avatar_url, bio")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) setProfile(data as Profile);
  };

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id);
  }, [user]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        setRoleLoading(true);
        setTimeout(() => {
          fetchUserRole(newSession.user.id);
          fetchProfile(newSession.user.id);
          recordSession(newSession.user.id).catch(() => {});
        }, 0);
      } else {
        setUserRole(null);
        setUserTenantId(null);
        setProfile(null);
        setRoleLoading(false);
      }
      setInitialising(false);
    });

    supabase.auth.getSession().then(({ data: { session: fresh } }) => {
      setSession(fresh);
      setUser(fresh?.user ?? null);
      if (fresh?.user) {
        fetchUserRole(fresh.user.id);
        fetchProfile(fresh.user.id);
      } else {
        setRoleLoading(false);
      }
      setInitialising(false);
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handler = () => { if (user) fetchProfile(user.id); };
    window.addEventListener("profile:updated", handler);
    return () => window.removeEventListener("profile:updated", handler);
  }, [user]);

  const signUp = async (email: string, password: string, fullName: string, role: UserRole) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data?.user && data?.session) {
      // Proactively hydrate so navigation after sign-in doesn't race the
      // async onAuthStateChange listener (which would otherwise leave
      // role/profile null and force a manual reload).
      setSession(data.session);
      setUser(data.user);
      setInitialising(false);
      setRoleLoading(true);
      await Promise.all([
        fetchUserRole(data.user.id),
        fetchProfile(data.user.id),
      ]);
      recordSession(data.user.id).catch(() => {});
    }
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setUserRole(null);
    setUserTenantId(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: error as Error | null };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error as Error | null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        initialising,
        loading: initialising,
        roleLoading,
        userRole,
        userTenantId,
        profile,
        refreshProfile,
        signUp,
        signIn,
        signOut,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
