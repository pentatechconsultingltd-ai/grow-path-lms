import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useNgo } from "../context";

export default function NgoLiveClasses() {
  const { tenant } = useNgo();
  if (!tenant) return null;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/ngo", dashboardLabel: "NGO" }} />;
}
