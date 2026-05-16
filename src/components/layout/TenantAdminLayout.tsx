import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { supabase } from "@/integrations/supabase/client";
import FirstLoginPasswordChange from "@/pages/tenant/FirstLoginPasswordChange";
import {
  Home, BookOpen, Users, BarChart3, Settings, LogOut, Menu, X, ChevronDown,
  Building2, HelpCircle, UsersRound, GraduationCap,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import NotificationBell from "@/components/student/NotificationBell";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const nav = [
  { label: "Overview",  icon: Home,           href: "/tenant/dashboard" },
  { label: "Cohorts",   icon: UsersRound,     href: "/tenant/cohorts" },
  { label: "Trainees",  icon: GraduationCap,  href: "/tenant/trainees" },
  { label: "Users",     icon: Users,          href: "/tenant/users" },
  { label: "Courses",   icon: BookOpen,       href: "/tenant/courses" },
  { label: "Reports",   icon: BarChart3,      href: "/tenant/reports" },
  { label: "Settings",  icon: Settings,       href: "/tenant/settings" },
];

/**
 * Tenant-admin chrome. Shows tenant logo + name, NEVER super-admin items.
 * Hard-redirects super_admin away (they belong on the root domain).
 */
const TenantAdminLayout = () => {
  const { user, userRole, userTenantId, signOut } = useAuth();
  const { tenant, loading } = useTenant();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) { setPasswordChanged(null); return; }
    supabase.from("profiles").select("password_changed").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setPasswordChanged(data?.password_changed ?? false));
    const handler = () => setPasswordChanged(true);
    window.addEventListener("password:changed", handler);
    return () => window.removeEventListener("password:changed", handler);
  }, [user?.id]);

  if (loading) return null;
  if (!tenant) return <Navigate to="/" replace />;
  // A super_admin landing on a subdomain → bounce to root
  if (userRole === "super_admin") {
    if (typeof window !== "undefined" && tenant) {
      window.location.href = "https://cloudproject.click/admin/dashboard";
      return null;
    }
  }
  // Tenant admin must belong to THIS tenant
  if (userRole === "tenant_admin" && userTenantId && userTenantId !== tenant.id) {
    return <Navigate to="/" replace />;
  }

  // First-login intercept: force password change before showing dashboard.
  if (passwordChanged === false) return <FirstLoginPasswordChange />;
  if (passwordChanged === null) return null;

  const initials = user?.email?.slice(0, 2).toUpperCase() || "U";
  const handleSignOut = async () => { await signOut(); navigate("/login"); };

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col transform border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          {tenant.logo_url ? (
            <img src={tenant.logo_url} alt={tenant.name} className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ background: tenant.brand_color }}
            >
              {tenant.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold text-foreground">{tenant.name}</span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Admin</span>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Workspace
          </p>
          {nav.map((item) => {
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active ? "bg-primary/10 font-medium text-primary"
                         : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          <div className="my-3 border-t border-border" />
          <Link to="#" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            <HelpCircle className="h-4 w-4" /> Help
          </Link>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-border p-3">
          <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center gap-4 border-b border-border bg-card px-4 lg:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5 text-muted-foreground" />
          </button>
          <Badge variant="outline" className="hidden sm:inline-flex items-center gap-1.5">
            <Building2 className="h-3 w-3" />
            <span className="font-mono text-[11px]">{tenant.slug}</span>
            <span className="text-muted-foreground">workspace</span>
          </Badge>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default TenantAdminLayout;
