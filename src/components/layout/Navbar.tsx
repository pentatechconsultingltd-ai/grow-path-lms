import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, X, GraduationCap, LogOut, LayoutDashboard, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userRole, signOut, profile } = useAuth();
  const avatarUrl = profile?.avatar_url || null;
  const displayName = profile?.full_name || user?.email || "";
  const initials = displayName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "U";

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/courses", label: "Courses" },
    { to: "/categories", label: "Categories" },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const dashboardPath = userRole === "instructor" ? "/instructor/dashboard" : userRole === "admin" ? "/admin/dashboard" : "/dashboard";

  const [searchQuery, setSearchQuery] = useState("");
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : "/courses");
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 gradient-dark">
      <div className="container flex h-16 items-center justify-between md:h-[72px]">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-lg text-primary-foreground">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent">
            <GraduationCap className="h-5 w-5 text-accent-foreground" />
          </div>
          <span className="text-xl">LearnHub</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-medium transition-colors hover:text-accent ${
                isActive(link.to) ? "text-accent" : "text-primary-foreground/80"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={handleSearch} className="hidden lg:flex relative w-64 xl:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary-foreground/60 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses..."
            className="h-9 pl-9 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:ring-accent rounded-full"
          />
        </form>

        <div className="hidden items-center gap-3 md:flex">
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
              <Button variant="ghost" size="sm" className="text-primary-foreground/80 hover:text-accent hover:bg-primary-foreground/10" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full px-5 font-semibold" asChild>
                <Link to="/signup">Apply Now</Link>
              </Button>
            </>
          )}
        </div>

        <button className="md:hidden p-2 text-primary-foreground" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-primary-foreground/10 bg-foreground md:hidden animate-slide-in">
          <nav className="container flex flex-col gap-1 py-4">
            <form onSubmit={handleSearch} className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary-foreground/60 pointer-events-none" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses..."
                className="h-9 pl-9 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/60 rounded-full"
              />
            </form>
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive(link.to) ? "text-accent" : "text-primary-foreground/70 hover:text-primary-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-primary-foreground/10 pt-3">
              {user ? (
                <>
                  <Button variant="outline" size="sm" className="border-primary-foreground/20 text-primary-foreground" asChild>
                    <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>Dashboard</Link>
                  </Button>
                  <Button size="sm" className="bg-accent text-accent-foreground" onClick={() => { handleSignOut(); setMobileOpen(false); }}>
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" className="border-primary-foreground/20 text-primary-foreground" asChild>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>Log in</Link>
                  </Button>
                  <Button size="sm" className="bg-accent text-accent-foreground" asChild>
                    <Link to="/signup" onClick={() => setMobileOpen(false)}>Apply Now</Link>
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
