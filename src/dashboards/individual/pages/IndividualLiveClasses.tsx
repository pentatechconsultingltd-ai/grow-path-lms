import { LiveClassesPage } from "@/features/live-classes/LiveClassesPage";
import { useIndividual } from "../context";

export default function IndividualLiveClasses() {
  const { tenant } = useIndividual();
  if (!tenant) return null;
  return <LiveClassesPage scope={{ tenantId: tenant.id, basePath: "/individual", dashboardLabel: "Individual" }} />;
}
