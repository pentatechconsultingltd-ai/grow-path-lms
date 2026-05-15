import { Navigate } from "react-router-dom";
import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useNgo } from "../context";

export default function NgoLiveClasses() {
  const { tenant, loading } = useNgo();
  if (loading) return null;
  if (!tenant) return null;
  if (!tenant.feature_flags?.live_classes) return <Navigate to="/ngo/overview" replace />;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/ngo", dashboardLabel: "NGO" }} />;
}
