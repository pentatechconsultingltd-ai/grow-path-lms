import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "student" | "instructor" | "admin";

interface Profile {
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  /** True ONLY on first app load while no cached session exists. */
  initialising: boolean;
  /** @deprecated kept for backwards compat; mirrors `initialising`. */
  loading: boolean;
  roleLoading: boolean;
  userRole: UserRole | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signUp: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const dashboardPathFor = (role: UserRole | null): string => {
  if (role === "instructor") return "/instructor/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/dashboard";
};

/**
 * Synchronously read the cached session from localStorage so the app can
 * render the authenticated UI on first paint (no spinner flash).
 * Supabase v2 stores the session under `sb-<projectRef>-auth-token`.
 */
const readCachedSession = (): Session | null => {
  try {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    if (!url) return null;
    const ref = url.match(/https?:\/\/([^.]+)\./)?.[1];
    if (!ref) return null;
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Newer SDKs wrap session under `currentSession`; older store it flat.
    const session: Session | null = parsed?.currentSession ?? parsed ?? null;
    if (!session?.access_token || !session?.user) return null;
    // If expired, ignore (background refresh will replace it).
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
  // Only "initialising" if we have NO cached session — otherwise render instantly.
  const [initialising, setInitialising] = useState<boolean>(!cached);
  const [roleLoading, setRoleLoading] = useState<boolean>(!!cached); // load role for cached user in bg
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const fetchUserRole = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    setUserRole((data?.role as UserRole) ?? null);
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
    // Listener set up ONCE; never torn down during navigation.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        setRoleLoading(true);
        // Defer to avoid deadlocks inside the auth callback.
        setTimeout(() => {
          fetchUserRole(newSession.user.id);
          fetchProfile(newSession.user.id);
        }, 0);
      } else {
        setUserRole(null);
        setProfile(null);
        setRoleLoading(false);
      }
      setInitialising(false);
    });

    // Background refresh — validates the cached session and updates state.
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

  // Cross-component profile updates (e.g. avatar upload).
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
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setUserRole(null);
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
