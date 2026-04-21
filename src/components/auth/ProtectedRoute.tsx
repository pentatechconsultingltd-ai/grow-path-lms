import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "student" | "instructor" | "admin";
  redirectInstructor?: boolean;
}

const ProtectedRoute = ({ children, requiredRole, redirectInstructor }: ProtectedRouteProps) => {
  const { user, loading, userRole } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const dashboardFor = (role: typeof userRole) =>
    role === "instructor" ? "/instructor/dashboard"
    : role === "admin" ? "/admin/dashboard"
    : "/dashboard";

  if (redirectInstructor && userRole === "instructor") return <Navigate to="/instructor/dashboard" replace />;
  if (redirectInstructor && userRole === "admin") return <Navigate to="/admin/dashboard" replace />;
  // Role mismatch: send user to THEIR own dashboard, not a generic one
  if (requiredRole && userRole && userRole !== requiredRole) {
    return <Navigate to={dashboardFor(userRole)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
