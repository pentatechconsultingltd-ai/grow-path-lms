import { Navigate } from "react-router-dom";
import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useIndividual } from "../context";

export default function IndividualLiveClasses() {
  const { tenant, loading } = useIndividual();
  if (loading) return null;
  if (!tenant) return null;
  if (!tenant.feature_flags?.live_classes) return <Navigate to="/individual/overview" replace />;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/individual", dashboardLabel: "Individual" }} />;
}
