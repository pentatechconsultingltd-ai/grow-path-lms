import MembershipRequests from "@/components/tenant/MembershipRequests";
import { useIndividual as useTenant } from "../context";
import { PageLoading } from "@/components/ui/skeletons";

export default function IndividualRequests() {
  const { tenant } = useTenant();
  if (!tenant) return <PageLoading />;
  return <MembershipRequests tenant={tenant} />;
}
