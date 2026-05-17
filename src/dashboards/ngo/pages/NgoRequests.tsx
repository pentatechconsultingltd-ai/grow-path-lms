import MembershipRequests from "@/components/tenant/MembershipRequests";
import { useNgo as useTenant } from "../context";
import { PageLoading } from "@/components/ui/skeletons";

export default function NgoRequests() {
  const { tenant } = useTenant();
  if (!tenant) return <PageLoading />;
  return <MembershipRequests tenant={tenant} />;
}
