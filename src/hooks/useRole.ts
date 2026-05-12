import { useAuth } from "@/contexts/AuthContext";

export type AppRole = "super_admin" | "tenant_admin" | "instructor" | "student";

export function useRole() {
  const { userRole } = useAuth();
  const role = (userRole ?? "student") as AppRole;
  const isSuperAdmin = role === "super_admin";
  const isTenantAdmin = role === "tenant_admin";
  // Back-compat: legacy callers asking "isAdmin" usually mean platform power
  // (publish, delete, etc.). Only super_admin gets that; tenant_admin is
  // gated by separate UI.
  const isAdmin = isSuperAdmin;
  const isInstructor = role === "instructor";
  return {
    role,
    isAdmin,
    isSuperAdmin,
    isTenantAdmin,
    isInstructor,
    canPublish: isSuperAdmin,
    canDeleteCourse: isSuperAdmin,
    canAssignInstructor: isSuperAdmin,
    canSetPrice: isSuperAdmin,
    builderBasePath: isSuperAdmin ? "/admin" : "/instructor",
    builderRouteFor: (courseId: string) =>
      `${isSuperAdmin ? "/admin" : "/instructor"}/course/${courseId}/curriculum`,
  };
}
