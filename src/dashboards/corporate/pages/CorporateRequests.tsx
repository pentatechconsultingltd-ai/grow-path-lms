import MembershipRequests from "@/components/tenant/MembershipRequests";
import { useCorporate as useTenant } from "../context";
import { PageLoading } from "@/components/ui/skeletons";

export default function CorporateRequests() {
  const { tenant } = useTenant();
  if (!tenant) return <PageLoading />;
  return <MembershipRequests tenant={tenant} />;
}
