import { Navigate, useLocation } from "react-router-dom";
import { useAuth, dashboardPathFor, UserRole } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Role gate. "admin" is treated as super_admin (legacy callers). */
  requiredRole?: "student" | "instructor" | "admin" | "super_admin" | "tenant_admin";
  redirectInstructor?: boolean;
}

const TopBar = () => (
  <div aria-hidden className="pointer-events-none fixed left-0 right-0 top-0 z-[9999] h-0.5">
    <div className="h-full w-1/3 animate-[routebar_1s_ease-in-out_infinite] bg-primary" />
    <style>{`@keyframes routebar { 0% { margin-left: -33%; } 100% { margin-left: 100%; } }`}</style>
  </div>
);

const matches = (required: ProtectedRouteProps["requiredRole"], actual: UserRole | null): boolean => {
  if (!required || !actual) return !required;
  if (required === "admin" || required === "super_admin") return actual === "super_admin";
  return actual === required;
};

const ProtectedRoute = ({ children, requiredRole, redirectInstructor }: ProtectedRouteProps) => {
  const { user, initialising, roleLoading, userRole } = useAuth();
  const location = useLocation();

  if (initialising) return <TopBar />;
  if (!user) return <Navigate to="/login" replace />;

  if (roleLoading && !userRole) {
    if (requiredRole) return <TopBar />;
  }

  if (redirectInstructor && userRole === "instructor") return <Navigate to="/instructor/dashboard" replace />;
  if (redirectInstructor && userRole === "super_admin") return <Navigate to="/admin/dashboard" replace />;
  if (redirectInstructor && userRole === "tenant_admin") return <Navigate to="/tenant/dashboard" replace />;

  // Superadmins may access the admin area (requiredRole "admin"/"super_admin");
  // any other gated area bounces them to /qa.
  if (userRole === "super_admin" && requiredRole !== "super_admin" && requiredRole !== "admin") {
    return <Navigate to="/qa" replace />;
  }

  if (requiredRole && userRole && !matches(requiredRole, userRole)) {
    return <Navigate to={dashboardPathFor(userRole)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
