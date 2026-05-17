import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCorporate, CorporateProvider } from "./context";
import { supabase } from "@/integrations/supabase/client";
import CorporateFirstLoginPasswordChange from "./pages/CorporateFirstLoginPasswordChange";
import { Home, BookOpen, Users, BarChart3, Settings, LogOut, Menu, X, ChevronDown, Building2, HelpCircle, UsersRound, GraduationCap, Video, FileText, UserPlus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import NotificationBell from "@/components/student/NotificationBell";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const baseNav = [
  { label: "Overview",     icon: Home,           href: "/corporate/overview" },
  { label: "Cohorts",      icon: UsersRound,     href: "/corporate/cohorts" },
  { label: "Trainees",     icon: GraduationCap,  href: "/corporate/trainees" },
  { label: "Users",        icon: Users,          href: "/corporate/users" },
  { label: "Requests",     icon: UserPlus,       href: "/corporate/requests" },
  { label: "Courses",      icon: BookOpen,       href: "/corporate/courses" },
  { label: "Live Classes", icon: Video,          href: "/corporate/live-classes", flag: "live_classes" as const },
  { label: "Reports",      icon: BarChart3,      href: "/corporate/reports" },
  { label: "Billing",      icon: FileText,       href: "/corporate/billing" },
  { label: "Settings",     icon: Settings,       href: "/corporate/settings" },
];

const CorporateLayoutInner = () => {
  const { user, userRole, userTenantId, signOut } = useAuth();
  const { tenant, loading } = useCorporate();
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
  if (userRole === "super_admin") {
    if (typeof window !== "undefined") {
      window.location.href = "https://cloudproject.click/admin/dashboard";
      return null;
    }
  }
  if (userRole === "tenant_admin" && userTenantId && userTenantId !== tenant.id) {
    return <Navigate to="/" replace />;
  }
  if (passwordChanged === false) return <CorporateFirstLoginPasswordChange />;
  if (passwordChanged === null) return null;

  const initials = user?.email?.slice(0, 2).toUpperCase() || "U";
  const handleSignOut = async () => { await signOut(); navigate("/login"); };

  // Fixed neutral sidebar — brand color is only used for active item, logo bg, badges, buttons.
  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"} bg-[#1F2937] dark:bg-[#111827] text-white`}
      >
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4">
          {tenant.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={tenant.name}
              className="h-8 w-8 rounded-lg object-cover"
              style={{ backgroundColor: tenant.brand_color || undefined }}
            />
          ) : (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: tenant.brand_color || "hsl(var(--primary))" }}
            >
              {tenant.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold text-white">{tenant.name}</span>
            <span className="text-[10px] uppercase tracking-wider text-white/60">Corporate Admin</span>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)}>
            <X className="h-5 w-5 text-white/80" />
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-white/60">Workspace</p>
          {baseNav.filter((i) => !i.flag || tenant.feature_flags?.[i.flag]).map((item) => {
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-white shadow-inner"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
                style={active ? { backgroundColor: tenant.brand_color || "hsl(var(--primary))" } : undefined}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-white/10 p-3 space-y-1">
          <Link to="/corporate/help" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/85 hover:bg-white/10 hover:text-white">
            <HelpCircle className="h-4 w-4" /> Help
          </Link>
          <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white hover:bg-white/15">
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
            <span className="text-muted-foreground">corporate</span>
          </Badge>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">{initials}</AvatarFallback>
                  </Avatar>
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">Sign Out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  );
};

const CorporateLayout = () => (
  <CorporateProvider><CorporateLayoutInner /></CorporateProvider>
);

export default CorporateLayout;
