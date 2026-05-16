/**
 * Human-readable labels for role enum values shown to end users.
 * Never display raw database enum strings (e.g. "tenant_admin", "student") in UI.
 */
export const roleLabel = (role?: string | null): string => {
  switch (role) {
    case "tenant_admin": return "Admin";
    case "super_admin":
    case "admin": return "Super admin";
    case "instructor":
    case "trainer": return "Trainer";
    case "student":
    case "trainee": return "Trainee";
    default: return role ? role.replace(/_/g, " ") : "—";
  }
};
