import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Home, BookOpen, Users, DollarSign, BarChart3, Settings, LogOut,
  Bell, Search, Menu, X, ChevronDown, GraduationCap, FileText,
  ShieldCheck, MessageSquare, HelpCircle, Layers, Building2, ClipboardList, Mail, Send, Tag, Video, Megaphone
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useTenant } from "@/contexts/TenantContext";
import NotificationBell from "@/components/student/NotificationBell";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface NavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  children?: { label: string; href: string }[];
}

const instructorNav: NavItem[] = [
  { label: "Dashboard", icon: Home, href: "/instructor/dashboard" },
  { label: "My Courses", icon: BookOpen, href: "/instructor/courses" },
  { label: "Students", icon: Users, href: "/instructor/students" },
  { label: "Revenue", icon: DollarSign, href: "/instructor/revenue" },
  { label: "Analytics", icon: BarChart3, href: "/instructor/analytics" },
  { label: "Messages", icon: MessageSquare, href: "/instructor/messages" },
  { label: "Invitations", icon: Mail, href: "/instructor/invitations" },
  { label: "Institutions", icon: Building2, href: "/instructor/institutions" },
  { label: "Settings", icon: Settings, href: "/instructor/settings" },
];

const adminNav: NavItem[] = [
  { label: "Dashboard", icon: Home, href: "/admin/dashboard" },
  { label: "Tenants", icon: Building2, href: "/admin/tenants" },
  { label: "Users", icon: Users, href: "/admin/users" },
  { label: "Courses", icon: BookOpen, href: "/admin/courses" },
  { label: "Instructors", icon: GraduationCap, href: "/admin/instructors" },
  { label: "Applications", icon: GraduationCap, href: "/admin/instructor-applications" },
  { label: "Institutions", icon: Building2, href: "/admin/institutions" },
  { label: "Demo Requests", icon: Send, href: "/admin/demo-requests" },
  { label: "Payments", icon: DollarSign, href: "/admin/payments" },
  { label: "Plans", icon: Tag, href: "/admin/plans" },
  { label: "Homepage", icon: Video, href: "/admin/homepage" },
  { label: "News", icon: FileText, href: "/admin/news" },
  { label: "Announcements", icon: Megaphone, href: "/admin/announcements" },
  { label: "Resources", icon: Layers, href: "/admin/resources" },
  { label: "Reports", icon: BarChart3, href: "/admin/reports" },
  { label: "Audit Log", icon: ShieldCheck, href: "/admin/audit-log" },
  { label: "Settings", icon: Settings, href: "/admin/settings" },
];

interface DashboardLayoutProps {
  role: "instructor" | "admin";
}

const DashboardLayout = ({ role }: DashboardLayoutProps) => {
  const { user, signOut } = useAuth();
  const { tenant } = useTenant();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = role === "admin" ? adminNav : instructorNav;
  const brandLabel = role === "admin" ? "Admin Panel" : "Instructor Hub";

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const initials = user?.email?.slice(0, 2).toUpperCase() || "U";

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 transform flex-col border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-hero">
            <Layers className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-sm font-bold text-foreground">{brandLabel}</span>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Main
          </p>
          {navItems.map((item) => {
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          <div className="my-3 border-t border-border" />
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Support
          </p>
          <Link
            to="#"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <HelpCircle className="h-4 w-4" />
            Help Center
          </Link>
        </nav>

        <div className="shrink-0 border-t border-border p-3">
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-14 items-center gap-4 border-b border-border bg-card px-4 lg:px-6">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5 text-muted-foreground" />
          </button>

          <div className="relative hidden w-72 md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="h-9 pl-9 text-sm bg-muted/50 border-0 focus-visible:ring-1"
            />
          </div>

          <div className="ml-auto flex items-center gap-3">
            {tenant && (
              <Badge variant="outline" className="hidden sm:inline-flex items-center gap-1.5">
                <Building2 className="h-3 w-3" />
                <span className="font-mono text-[11px]">{tenant.slug}</span>
                <span className="text-muted-foreground">scope</span>
              </Badge>
            )}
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
                <DropdownMenuItem asChild>
                  <Link to="/">Back to Site</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
