import HelpContent from "@/components/support/HelpContent";
import { useInstitution as useTenant } from "../context";

export default function InstitutionHelp() {
  const { tenant } = useTenant();
  return (
    <div className="p-4 lg:p-8">
      <HelpContent tenantName={tenant?.name ?? null} supportEmail={tenant?.admin_email ?? null} />
    </div>
  );
}
