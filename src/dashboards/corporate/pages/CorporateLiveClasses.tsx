import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useCorporate } from "../context";

export default function CorporateLiveClasses() {
  const { tenant } = useCorporate();
  if (!tenant) return null;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/corporate", dashboardLabel: "Corporate" }} />;
}
