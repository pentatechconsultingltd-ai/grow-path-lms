import StudentSidebar from "@/components/student/StudentSidebar";
import HelpContent from "@/components/support/HelpContent";
import { useTenant } from "@/contexts/TenantContext";

const HelpSupport = () => {
  const { tenant } = useTenant();
  return (
    <div className="flex min-h-screen bg-muted/30">
      <StudentSidebar />
      <main className="flex-1 overflow-y-auto p-4 lg:p-8">
        <HelpContent
          tenantName={tenant?.name ?? null}
          supportEmail={tenant?.admin_email ?? null}
        />
      </main>
    </div>
  );
};

export default HelpSupport;
