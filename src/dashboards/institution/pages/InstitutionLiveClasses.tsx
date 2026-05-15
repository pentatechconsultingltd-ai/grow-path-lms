import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useInstitution } from "../context";

export default function InstitutionLiveClasses() {
  const { tenant } = useInstitution();
  if (!tenant) return null;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/institution", dashboardLabel: "Institution" }} />;
}
