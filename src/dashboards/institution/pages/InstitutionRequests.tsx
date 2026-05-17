import MembershipRequests from "@/components/tenant/MembershipRequests";
import { useInstitution as useTenant } from "../context";
import { PageLoading } from "@/components/ui/skeletons";

export default function InstitutionRequests() {
  const { tenant } = useTenant();
  if (!tenant) return <PageLoading />;
  return <MembershipRequests tenant={tenant} />;
}
