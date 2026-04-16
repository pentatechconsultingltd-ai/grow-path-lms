import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  Home, BookOpen, Newspaper, Users, CalendarDays, HelpCircle, Info, LogOut, Menu, X, Layers, Award
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { label: "Dashboard", icon: Home, href: "/dashboard" },
  { label: "Courses", icon: BookOpen, href: "/student/courses" },
  { label: "News", icon: Newspaper, href: "/dashboard?tab=news" },
  { label: "My Community", icon: Users, href: "/dashboard?tab=community" },
  { label: "Certificates", icon: Award, href: "/dashboard?tab=certificates" },
  { label: "Study Organization", icon: CalendarDays, href: "/dashboard?tab=organization" },
  { label: "Info Center", icon: Info, href: "/dashboard?tab=info" },
  { label: "Help & Contact", icon: HelpCircle, href: "/dashboard?tab=help" },
];

const StudentSidebar = () => {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") return location.pathname === "/dashboard" && !location.search;
    if (href === "/student/courses") return location.pathname === "/student/courses";
    if (href.startsWith("/dashboard?")) return location.pathname + location.search === href;
    return location.pathname === href;
  };

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden rounded-lg bg-card p-2 shadow-md border border-border"
        onClick={() => setOpen(!open)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-56 flex flex-col bg-card border-r border-border transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 px-5 py-5 border-b border-border">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-hero">
            <Layers className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-sm font-bold text-foreground">GrowPath</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-0.5 px-3 py-4">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer links */}
        <div className="border-t border-border px-3 py-3 space-y-1">
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default StudentSidebar;
