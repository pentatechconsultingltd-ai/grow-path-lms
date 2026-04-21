import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "student" | "instructor" | "admin";
  redirectInstructor?: boolean;
}

const Spinner = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const ProtectedRoute = ({ children, requiredRole, redirectInstructor }: ProtectedRouteProps) => {
  const { user, loading, roleLoading, userRole } = useAuth();

  // Wait for BOTH session and role before deciding — prevents instructors
  // from briefly landing on the student dashboard while role is still loading.
  if (loading || (user && roleLoading)) return <Spinner />;

  if (!user) return <Navigate to="/login" replace />;

  const dashboardFor = (role: typeof userRole) =>
    role === "instructor" ? "/instructor/dashboard"
    : role === "admin" ? "/admin/dashboard"
    : "/dashboard";

  if (redirectInstructor && userRole === "instructor") return <Navigate to="/instructor/dashboard" replace />;
  if (redirectInstructor && userRole === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (requiredRole && userRole && userRole !== requiredRole) {
    return <Navigate to={dashboardFor(userRole)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
