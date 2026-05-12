import { useAuth } from "@/contexts/AuthContext";

export type AppRole = "admin" | "instructor" | "student";

export function useRole() {
  const { userRole } = useAuth();
  const role = (userRole ?? "student") as AppRole;
  const isAdmin = role === "admin";
  const isInstructor = role === "instructor";
  return {
    role,
    isAdmin,
    isInstructor,
    canPublish: isAdmin,
    canDeleteCourse: isAdmin,
    canAssignInstructor: isAdmin,
    canSetPrice: isAdmin,
    builderBasePath: isAdmin ? "/admin" : "/instructor",
    builderRouteFor: (courseId: string) =>
      `${isAdmin ? "/admin" : "/instructor"}/course/${courseId}/curriculum`,
  };
}
