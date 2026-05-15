import { Navigate } from "react-router-dom";
import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useCorporate } from "../context";

export default function CorporateLiveClasses() {
  const { tenant, loading } = useCorporate();
  if (loading) return null;
  if (!tenant) return null;
  if (!tenant.feature_flags?.live_classes) return <Navigate to="/corporate/overview" replace />;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/corporate", dashboardLabel: "Corporate" }} />;
}
