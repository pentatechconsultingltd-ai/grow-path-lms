import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, GraduationCap, LogOut, LayoutDashboard, ChevronDown, Building2, HeartHandshake, Briefcase, User } from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthDialog } from "@/contexts/AuthDialogContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import SearchBar from "@/components/search/SearchBar";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const businessCategories = [
  { to: "/business/institutions", label: "Institutions", description: "Universities, TVETs & Colleges", icon: Building2 },
  { to: "/business/ngos", label: "NGOs", description: "Community & social impact orgs", icon: HeartHandshake },
  { to: "/business/corporates", label: "Corporates", description: "Seat-based team training", icon: Briefcase },
  { to: "/business/individuals", label: "Individual Learners", description: "Personal subscriptions", icon: User },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userRole, signOut, profile } = useAuth();
  const { openAuthDialog } = useAuthDialog();
  const avatarUrl = profile?.avatar_url || null;
  const displayName = profile?.full_name || user?.email || "";
  const initials = displayName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "U";

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/courses", label: "Courses" },
    { to: "/categories", label: "Categories" },
    { to: "/#contact", label: "Contact Us" },
  ];

  const isActive = (path: string) => {
    if (path.includes("#")) return false;
    return location.pathname === path;
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, to: string) => {
    if (to === "/#contact") {
      if (location.pathname === "/") {
        e.preventDefault();
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const dashboardPath = userRole === "instructor" ? "/instructor/dashboard" : userRole === "super_admin" ? "/admin/dashboard" : userRole === "tenant_admin" ? "/tenant/dashboard" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 bg-[hsl(var(--teal))] text-[hsl(var(--teal-foreground))]">
      <div className="container flex h-16 items-center justify-between lg:h-[72px]">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-lg text-primary-foreground">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent">
            <GraduationCap className="h-5 w-5 text-accent-foreground" />
          </div>
          <span className="text-xl">LearnHub</span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={(e) => handleNavClick(e, link.to)}
              className={`text-sm font-medium transition-colors hover:text-accent ${
                isActive(link.to) ? "text-accent" : "text-primary-foreground/80"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 text-sm font-medium text-primary-foreground/80 transition-colors hover:text-accent focus:outline-none">
              For Business <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 bg-popover">
              {businessCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <DropdownMenuItem key={cat.to} asChild className="cursor-pointer">
                    <Link to={cat.to} className="flex items-start gap-3 py-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent/10">
                        <Icon className="h-4 w-4 text-accent" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">{cat.label}</span>
                        <span className="text-xs text-muted-foreground">{cat.description}</span>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <SearchBar variant="dark" className="hidden lg:block w-64 xl:w-80" />

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle className="text-primary-foreground hover:bg-primary-foreground/10" />
          {user ? (
            <>
              <Button variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-accent hover:bg-primary-foreground/10" asChild>
                <Link to={dashboardPath}>
                  <LayoutDashboard className="h-4 w-4 mr-1" /> Dashboard
                </Link>
              </Button>
              <Link to={dashboardPath} aria-label="Profile" className="rounded-full focus:outline-none focus:ring-2 focus:ring-accent">
                <Avatar className="h-9 w-9 border border-primary-foreground/20">
                  <AvatarImage src={avatarUrl || undefined} alt={displayName} />
                  <AvatarFallback className="bg-accent/20 text-primary-foreground text-xs font-semibold">{initials}</AvatarFallback>
                </Avatar>
              </Link>
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full px-5" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-1" /> Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-accent hover:bg-primary-foreground/10" onClick={() => openAuthDialog("login")}>
                Log in
              </Button>
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full px-5 font-semibold" onClick={() => openAuthDialog("signup")}>
                Apply Now
              </Button>
            </>
          )}
        </div>

        <button className="lg:hidden p-2 text-primary-foreground" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-primary-foreground/10 bg-foreground lg:hidden animate-slide-in">
          <nav className="container flex flex-col gap-1 py-4">
            <div className="mb-2">
              <SearchBar variant="dark" />
            </div>
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={(e) => {
                  handleNavClick(e, link.to);
                  setMobileOpen(false);
                }}
                className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive(link.to) ? "text-accent" : "text-primary-foreground/70 hover:text-primary-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-primary-foreground/10 pt-2">
              <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground/50">For Business</p>
              {businessCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-primary-foreground/70 transition-colors hover:text-primary-foreground"
                  >
                    <Icon className="h-4 w-4 text-accent" />
                    {cat.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-primary-foreground/10 pt-3">
              {user ? (
                <>
                  <Button variant="outline" size="sm" className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" asChild>
                    <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>Dashboard</Link>
                  </Button>
                  <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => { handleSignOut(); setMobileOpen(false); }}>
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => { setMobileOpen(false); openAuthDialog("login"); }}>
                    Log in
                  </Button>
                  <Button size="sm" className="bg-accent text-accent-foreground" onClick={() => { setMobileOpen(false); openAuthDialog("signup"); }}>
                    Apply Now
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
