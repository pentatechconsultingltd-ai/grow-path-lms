import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { List, X, GraduationCap, CaretDown, Buildings, HandHeart, Briefcase, User } from "@phosphor-icons/react";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthDialog } from "@/contexts/AuthDialogContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const businessCategories = [
  { to: "/business/institutions", label: "Institutions", description: "Universities, TVETs & Colleges", icon: Buildings },
  { to: "/business/ngos", label: "NGOs", description: "Community & social impact orgs", icon: HandHeart },
  { to: "/business/corporates", label: "Corporates", description: "Seat-based team training", icon: Briefcase },
  { to: "/business/individuals", label: "Individual Learners", description: "Personal subscriptions", icon: User },
];

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/categories", label: "Categories" },
  { to: "/#contact", label: "Contact Us" },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userRole, signOut } = useAuth();
  const { openAuthDialog } = useAuthDialog();

  const isActive = (path: string) => path === location.pathname;

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, to: string) => {
    if (to === "/#contact" && location.pathname === "/") {
      e.preventDefault();
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const dashboardPath =
    userRole === "instructor"
      ? "/instructor/dashboard"
      : userRole === "super_admin"
        ? "/admin/dashboard"
        : userRole === "tenant_admin"
          ? "/tenant/dashboard"
          : "/dashboard";

  return (
    <header className="sticky top-0 z-50 bg-[#080D0B] border-b border-[#1E2E28]">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-6 lg:h-[72px]">
        <Link to="/" className="flex items-center gap-2.5 text-[#F9FAFB]">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#7C3AED]">
            <GraduationCap weight="bold" className="h-4 w-4 text-[#080D0B]" />
          </div>
          <span className="text-base font-semibold tracking-tight">LearnHub</span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={(e) => handleNavClick(e, link.to)}
              className={`text-sm transition-colors hover:text-[#F9FAFB] ${
                isActive(link.to) ? "text-[#F9FAFB] font-semibold" : "text-[#9CA3AF] font-medium"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 text-sm font-medium text-[#9CA3AF] transition-colors hover:text-[#F9FAFB] focus:outline-none">
              For Business <CaretDown weight="bold" className="h-3 w-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 border-[#1E2E28] bg-[#111C18]">
              {businessCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <DropdownMenuItem key={cat.to} asChild className="cursor-pointer focus:bg-[#1E2E28]">
                    <Link to={cat.to} className="flex items-start gap-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#7C3AED]/15">
                        <Icon weight="regular" className="h-4 w-4 text-[#7C3AED]" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-[#F9FAFB]">{cat.label}</span>
                        <span className="text-xs text-[#9CA3AF]">{cat.description}</span>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          {user ? (
            <>
              <Link to={dashboardPath} className="text-sm font-medium text-[#9CA3AF] hover:text-[#F9FAFB]">
                Dashboard
              </Link>
              <button
                onClick={handleSignOut}
                className="rounded-md bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-[#080D0B] transition-colors hover:bg-[#6D28D9]"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => openAuthDialog("login")}
                className="text-sm font-medium text-[#9CA3AF] hover:text-[#F9FAFB]"
              >
                Log in
              </button>
              <button
                onClick={() => openAuthDialog("signup")}
                className="rounded-md bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-[#080D0B] transition-colors hover:bg-[#6D28D9]"
              >
                Apply Now
              </button>
            </>
          )}
        </div>

        <button
          className="p-2 text-[#F9FAFB] lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X weight="bold" className="h-5 w-5" /> : <List weight="bold" className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1E2E28] bg-[#080D0B] lg:hidden">
          <nav className="mx-auto flex max-w-[1120px] flex-col gap-1 px-6 py-4">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={(e) => {
                  handleNavClick(e, link.to);
                  setMobileOpen(false);
                }}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-[#9CA3AF] hover:text-[#F9FAFB]"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-[#1E2E28] pt-2">
              <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                For Business
              </p>
              {businessCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.to}
                    to={cat.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-[#9CA3AF] hover:text-[#F9FAFB]"
                  >
                    <Icon className="h-4 w-4 text-[#7C3AED]" />
                    {cat.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-[#1E2E28] pt-3">
              {user ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-[#F9FAFB]"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={() => { handleSignOut(); setMobileOpen(false); }}
                    className="rounded-md bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-[#080D0B]"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { setMobileOpen(false); openAuthDialog("login"); }}
                    className="rounded-md border border-white/20 px-4 py-2.5 text-sm font-semibold text-[#F9FAFB]"
                  >
                    Log in
                  </button>
                  <button
                    onClick={() => { setMobileOpen(false); openAuthDialog("signup"); }}
                    className="rounded-md bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-[#080D0B]"
                  >
                    Apply Now
                  </button>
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
