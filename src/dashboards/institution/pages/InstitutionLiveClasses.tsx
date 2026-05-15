import { Navigate } from "react-router-dom";
import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useInstitution } from "../context";

export default function InstitutionLiveClasses() {
  const { tenant, loading } = useInstitution();
  if (loading) return null;
  if (!tenant) return null;
  if (!tenant.feature_flags?.live_classes) return <Navigate to="/institution/overview" replace />;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/institution", dashboardLabel: "Institution" }} />;
}
