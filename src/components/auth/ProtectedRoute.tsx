import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "student" | "instructor" | "admin";
  redirectInstructor?: boolean;
}

/**
 * Tiny top progress bar shown while we're still resolving the very first session
 * (only when there was no cached session in localStorage). Avoids a full-page
 * spinner so navigation always feels instant.
 */
const TopBar = () => (
  <div aria-hidden className="pointer-events-none fixed left-0 right-0 top-0 z-[9999] h-0.5">
    <div className="h-full w-1/3 animate-[routebar_1s_ease-in-out_infinite] bg-primary" />
    <style>{`@keyframes routebar { 0% { margin-left: -33%; } 100% { margin-left: 100%; } }`}</style>
  </div>
);

const ProtectedRoute = ({ children, requiredRole, redirectInstructor }: ProtectedRouteProps) => {
  const { user, initialising, roleLoading, userRole } = useAuth();

  // Block ONLY during the very first session resolution (no cache existed).
  // After that, render immediately even if a background refresh is still in flight.
  if (initialising) return <TopBar />;

  if (!user) return <Navigate to="/login" replace />;

  // If we have a user but the role hasn't loaded yet, render the page; the role
  // gate below applies once we know it. This keeps cached-session navigations instant.
  const dashboardFor = (role: typeof userRole) =>
    role === "instructor" ? "/instructor/dashboard"
    : role === "admin" ? "/admin/dashboard"
    : "/dashboard";

  if (roleLoading && !userRole) {
    // Render children immediately for student-facing routes; only show top bar
    // for role-gated routes where rendering the wrong page would flash.
    if (requiredRole) return <TopBar />;
  }

  if (redirectInstructor && userRole === "instructor") return <Navigate to="/instructor/dashboard" replace />;
  if (redirectInstructor && userRole === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (requiredRole && userRole && userRole !== requiredRole) {
    return <Navigate to={dashboardFor(userRole)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
